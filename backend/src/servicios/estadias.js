// Estadías por día o semana: pedida -> aceptada -> pagada -> en curso -> terminada, y luego la preparación.
import { CANALES_INMEDIATOS, INSUMOS_BASE } from '@alquiler360/compartido/catalogos.js';
import * as reglas from '@alquiler360/compartido/estadias.js';
import { difDias, sumaDias } from '@alquiler360/compartido/fechas.js';
import { bs, fecha } from '@alquiler360/compartido/formato.js';
import { configuracion } from '../configuracion.js';
import * as repo from '../repositorios/estadias.js';
import { tomarInmueble } from '../repositorios/inmuebles.js';
import { nuevoId } from '../utiles/claves.js';
import { exigir, exigirExiste, exigirPermiso } from '../utiles/errores.js';
import { avisar, avisarAdministracion, crearMensaje } from './avisos.js';
import { comisionPorAlquiler } from './comisiones.js';
import * as preparaciones from './preparaciones.js';

const NO_DISPONIBLE = 'Este inmueble no recibe reservas por ahora.';
const FECHA_TOMADA = 'Esas fechas ya están ocupadas. Elige otras.';
const total = (e) => Math.round((e.alquiler + e.servicio + e.deposito) * 100) / 100;

async function exigirLibre({ bd, hoy }, inmuebleId, { entrada, salida, id }) {
  const otras = ((await repo.estadiasAbiertas(bd, [inmuebleId]))[inmuebleId] || []).filter((e) => e.id !== id && reglas.ocupa(e, hoy));
  exigir(!otras.some((e) => reglas.seCruzan(e, { entrada, salida })), FECHA_TOMADA);
}

export async function reservar(ctx, { inmueble, entrada, salida, personas, mensaje }) {
  const { bd, usuario, hoy, tarifas } = ctx;
  exigirPermiso(usuario.rol === 'inquilino', 'Para reservar, entra con un perfil de inquilino.');
  const p = await tomarInmueble(bd, inmueble); // bloquea el inmueble: dos reservas no se cruzan
  exigir(p?.estado === 'publicado' && reglas.porDias(p), NO_DISPONIBLE);
  exigir(entrada >= hoy && entrada >= p.disponible, 'Elige una fecha de entrada disponible.', 400);
  exigir(entrada <= sumaDias(hoy, reglas.DIAS_MAXIMO_RESERVA), 'Se reserva con un año de anticipación como máximo.', 400);
  exigir(salida > entrada, 'La salida debe ser después de la entrada.', 400);
  exigir(difDias(entrada, salida) <= reglas.NOCHES_MAXIMO, `Hasta ${reglas.NOCHES_MAXIMO} noches. Para más tiempo solicita un alquiler por meses.`, 400);
  exigir(personas <= p.capacidad, `Este inmueble recibe hasta ${p.capacidad} personas.`, 400);
  await exigirLibre(ctx, p.id, { entrada, salida });

  const { alquiler } = reglas.precioEstadia(p, entrada, salida);
  const { servicio } = reglas.costosEstadia(alquiler, p.deposito, tarifas);
  const { dias: cancelDias, noches: cancelNoches } = reglas.cancelacionDe(p, tarifas); // queda congelada en la reserva
  const id = nuevoId('r');
  await repo.crearEstadia(bd, { id, inm: p.id, inq: usuario.id, entrada, salida, personas, mensaje, alquiler, servicio, deposito: p.deposito, t: { ...tarifas, cancelDias, cancelNoches }, estado: 'pedida', fecha: hoy, hist: [[hoy, 'Reserva pedida']] });
  const texto = `Quiero reservar del ${fecha(entrada)} al ${fecha(salida)} para ${personas} ${personas === 1 ? 'persona' : 'personas'}. ${mensaje}`;
  await crearMensaje(bd, { estadia: id }, usuario.id, hoy, texto.trim());
  return { id };
}

/** Bloquea primero el inmueble y luego la estadía, siempre en el mismo orden. */
async function tomar({ bd, usuario }, id) {
  const previa = exigirExiste(await repo.tomarEstadia(bd, id), 'Esa reserva ya no existe.');
  const p = await tomarInmueble(bd, previa.inm);
  const administra = [p.dueno, p.gestor].includes(usuario.id);
  exigirPermiso(administra || previa.inq === usuario.id || usuario.rol === 'admin', 'Esta reserva es de otras personas.');
  return { e: previa, p, administra };
}
async function tomarParaAdministrar(ctx, id, estados) {
  const x = await tomar(ctx, id);
  exigirPermiso(x.administra, 'Lo hace el propietario o su gestor.');
  exigir(estados.includes(x.e.estado), 'La reserva cambió de estado. Actualiza la pantalla.');
  return x;
}

/** Aceptar guarda las fechas hasta el día siguiente; si no se paga, quedan libres. */
export async function aceptar(ctx, { id }) {
  const { bd, hoy, usuario } = ctx;
  const { e, p } = await tomarParaAdministrar(ctx, id, ['pedida']);
  exigir(e.entrada >= hoy, 'La fecha de entrada ya pasó.');
  exigir(p.estado === 'publicado', NO_DISPONIBLE);
  await exigirLibre(ctx, p.id, e);
  const vence = sumaDias(hoy, reglas.DIAS_PARA_PAGAR_ESTADIA);
  await repo.actualizarEstadia(bd, id, { estado: 'aceptada', vence }, hoy, `Aceptada por ${usuario.nombre}`);
  await avisar(bd, [e.inq], { titulo: 'Reserva aceptada', texto: `${p.titulo}: paga ${bs(total(e))} hasta el ${fecha(vence)} para confirmarla.`, ruta: 'estadia-' + id });
}
export async function rechazar(ctx, { id, motivo }) {
  const { bd, hoy, usuario } = ctx;
  await tomarParaAdministrar(ctx, id, ['pedida']);
  await repo.actualizarEstadia(bd, id, { estado: 'rechazada' }, hoy, `No aceptada: ${motivo}`);
  await crearMensaje(bd, { estadia: id }, usuario.id, hoy, `No puedo aceptar la reserva: ${motivo}`);
}

export async function pagar(ctx, { id, canal }) {
  const { bd, hoy, usuario } = ctx;
  const { e, p } = await tomar(ctx, id);
  exigirPermiso(e.inq === usuario.id, 'La paga quien hizo la reserva.');
  exigir(e.estado === 'aceptada', 'Esta reserva no está por pagar.');
  exigir(e.vence >= hoy, 'El plazo para pagar terminó y las fechas quedaron libres. Haz una reserva nueva.');
  const inmediato = CANALES_INMEDIATOS.includes(canal);
  exigir(!inmediato || configuracion.pagosSimulados, 'El pago con QR o tarjeta todavía no está conectado con un banco.');
  if (inmediato) {
    await registrarPago(ctx, e, p, canal);
    return { estado: 'pagada' };
  }
  await repo.actualizarEstadia(bd, id, { estado: 'confirmar', canal }, hoy, 'El huésped avisó que pagó');
  await avisarAdministracion(bd, { titulo: 'Pago por confirmar', texto: `${bs(total(e))} por la estadía en ${p.titulo}.`, ruta: 'pagos' });
  return { estado: 'confirmar' };
}
async function registrarPago({ bd, hoy }, e, p, canal) {
  await repo.actualizarEstadia(bd, e.id, { estado: 'pagada', canal, pagado: hoy, vence: null }, hoy, `Pago de ${bs(total(e))} recibido`);
  await avisar(bd, [e.inq], { titulo: 'Reserva confirmada', texto: `Te esperamos en ${p.titulo} el ${fecha(e.entrada)} desde las ${p.horaEntrada}.`, ruta: 'estadia-' + e.id });
  await avisar(bd, [p.dueno, p.gestor], { titulo: 'Reserva pagada', texto: `${p.titulo}, del ${fecha(e.entrada)} al ${fecha(e.salida)}.`, ruta: 'estadia-' + e.id });
}
async function tomarPorConfirmar(ctx, id) {
  exigirPermiso(ctx.usuario.rol === 'admin');
  const x = await tomar(ctx, id);
  exigir(x.e.estado === 'confirmar', 'Este pago ya no está por confirmar.');
  return x;
}
export async function confirmarPago(ctx, { id }) {
  const { e, p } = await tomarPorConfirmar(ctx, id);
  await registrarPago(ctx, e, p, e.canal);
}
/** El dinero no llegó: se da un día más para pagar. */
export async function rechazarPago(ctx, { id, motivo }) {
  const { bd, hoy, usuario } = ctx;
  await tomarPorConfirmar(ctx, id);
  await repo.actualizarEstadia(bd, id, { estado: 'aceptada', canal: '', vence: sumaDias(hoy, reglas.DIAS_PARA_PAGAR_ESTADIA) }, hoy, 'Pago no recibido');
  await crearMensaje(bd, { estadia: id }, usuario.id, hoy, `No pudimos confirmar tu pago: ${motivo}`);
}

/** Antes de entrar. Si ya estaba pagada, la devolución depende de quién cancela y con cuánta anticipación. */
export async function cancelar(ctx, { id, motivo }) {
  const { bd, hoy, usuario } = ctx;
  const { e, p } = await tomar(ctx, id);
  exigir(e.estado !== 'confirmar', 'El pago está por confirmar. Espera a que Administración lo revise.');
  exigir(['pedida', 'aceptada', 'pagada'].includes(e.estado), 'Esta reserva ya no se puede cancelar.');
  const devolucion = e.estado === 'pagada' ? reglas.devolucionPorCancelar(e, hoy, e.inq === usuario.id) : null;
  await anular(ctx, e, p, devolucion, `Cancelada por ${usuario.nombre}: ${motivo}`);
  await crearMensaje(bd, { estadia: id }, usuario.id, hoy, `Cancelé la reserva: ${motivo}`);
}
/** Pasó el día de entrada y nadie llegó: se aplica la política acordada y se liberan las fechas. */
export async function noLlego(ctx, { id }) {
  const { bd, hoy, usuario } = ctx;
  const { e, p } = await tomarParaAdministrar(ctx, id, ['pagada']);
  exigir(hoy > e.entrada, 'Espera a que termine el día de entrada.');
  const devolucion = reglas.devolucionPorCancelar(e, hoy, true);
  await anular(ctx, e, p, devolucion, 'El huésped no llegó');
  await crearMensaje(bd, { estadia: id }, usuario.id, hoy, `La reserva se cerró porque no llegaste. ${devolucion < total(e) ? `Se retuvieron ${bs(total(e) - devolucion)} según la política de cancelación.` : 'Se te devuelve todo.'}`);
}
async function anular({ bd, hoy }, e, p, devolucion, texto) {
  await repo.actualizarEstadia(bd, e.id, { estado: 'cancelada', devolucion }, hoy, texto);
  if (devolucion) await avisarAdministracion(bd, { titulo: 'Devolución pendiente', texto: `${bs(devolucion)} por la reserva cancelada en ${p.titulo}.`, ruta: 'pagos' });
}

/** Entrega de llaves: el inmueble debe estar listo y sin nadie dentro. */
export async function ingresar(ctx, { id }) {
  const { bd, hoy } = ctx;
  const { e, p } = await tomarParaAdministrar(ctx, id, ['pagada']);
  exigir(hoy >= e.entrada, `La entrada es el ${fecha(e.entrada)}.`);
  exigir(hoy < e.salida, 'La estadía ya terminó. Márcala como "No llegó".');
  const abiertas = (await repo.estadiasAbiertas(bd, [p.id]))[p.id];
  exigir(!abiertas.some((x) => x.estado === 'encurso'), 'Todavía hay un huésped dentro. Registra primero su salida.');
  exigir(!(await repo.preparacionAbierta(bd, p.id)), 'El inmueble todavía no está listo. Termina la preparación.');
  await repo.actualizarEstadia(bd, id, { estado: 'encurso' }, hoy, 'Entrada registrada');
  const noches = difDias(e.entrada, e.salida);
  await comisionPorAlquiler(ctx, { inm: p.id, origen: 'estadia', origenId: id, base: e.alquiler, concepto: `Estadía de ${noches} ${noches === 1 ? 'noche' : 'noches'}` });
  await avisar(bd, [e.inq, p.dueno].filter((x) => x !== ctx.usuario.id), { titulo: 'Entrada registrada', texto: `${p.titulo}. Salida el ${fecha(e.salida)} hasta las ${p.horaSalida}.`, ruta: 'estadia-' + id });
}
/** Salida del huésped: abre la preparación para el siguiente. */
export async function salir(ctx, { id }) {
  const { bd, hoy } = ctx;
  const { e, p } = await tomarParaAdministrar(ctx, id, ['encurso']);
  await repo.actualizarEstadia(bd, id, { estado: 'terminada' }, hoy, 'Salida registrada');
  if (!(await repo.leerInsumos(bd, [p.id]))[p.id]) await repo.guardarInsumos(bd, p.id, INSUMOS_BASE.map(([nombre, minimo]) => ({ id: nuevoId('i'), nombre, minimo, stock: 0 })));
  await avisar(bd, [e.inq], { titulo: 'Gracias por tu estadía', texto: e.deposito ? 'Revisamos el inmueble y te avisamos sobre tu depósito.' : `Te esperamos de nuevo en ${p.titulo}.`, ruta: 'estadia-' + id });
  return { preparacion: await preparaciones.abrir(ctx, p, { estadia: id, base: e.alquiler }) };
}

/** Administración devolvió el depósito o el pago cancelado. */
export async function devolver({ bd, usuario, hoy }, { id }) {
  exigirPermiso(usuario.rol === 'admin');
  const e = exigirExiste(await repo.tomarEstadia(bd, id), 'Esa reserva ya no existe.');
  exigir(e.devolucion > 0 && !e.devueltoEn, 'No hay nada por devolver.');
  await repo.actualizarEstadia(bd, id, { devuelto_en: hoy }, hoy, `Devolución de ${bs(e.devolucion)} realizada`);
  await avisar(bd, [e.inq], { titulo: 'Devolución realizada', texto: `Te transferimos ${bs(e.devolucion)}.`, ruta: 'estadia-' + id });
}
