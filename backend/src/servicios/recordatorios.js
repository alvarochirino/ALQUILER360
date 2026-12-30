// Avisos que dependen del calendario. Se revisan al encender y cada hora; la clave evita repetirlos.
import { avisoFinDePlazo, cobrosDeContrato, etapaMora } from '@alquiler360/compartido/cobros.js';
import { difDias, sumaDias } from '@alquiler360/compartido/fechas.js';
import { bs, fecha, mes } from '@alquiler360/compartido/formato.js';
import { bd } from '../base-datos/conexion.js';
import { leerRegistros } from '../repositorios/cobros.js';
import { leerContratos } from '../repositorios/contratos.js';
import { actualizarEstadia, leerEstadias, leerPreparaciones } from '../repositorios/estadias.js';
import { leerInmuebles } from '../repositorios/inmuebles.js';
import { marcarCambio } from '../repositorios/varios.js';
import { avisar } from './avisos.js';
import { crearContexto } from './contexto.js';
import { despachar, revisarRecibos } from './push.js';

const DIAS_ANTES_DE_VENCER = 3;
const AVISOS_FIN = [30, 60]; // días antes de terminar el plazo
const UNA_HORA = 3_600_000;

/** Un cobro se recuerda antes de vencer, el día que vence y al entrar en cada etapa de mora. */
function avisoDeCobro(x, c, titulo) {
  if (x.estado !== 'pendiente' || x.saldo <= 0) return null;
  const faltan = difDias(x.hoy, x.vence);
  const base = { ruta: 'contrato-' + c.id };
  if (x.atraso > 0) {
    const etapa = etapaMora(x.atraso);
    return { ...base, clave: `mora-${x.id}-${x.vence}-${etapa.n}`, titulo: `Alquiler con ${x.atraso} ${x.atraso === 1 ? 'día' : 'días'} de atraso`, texto: `${titulo}, ${mes(x.ini)}: ${bs(x.aPagar)}. ${etapa.a}.`, dueno: etapa.n > 1 };
  }
  if (faltan === 0) return { ...base, clave: `vence-${x.id}-${x.vence}`, titulo: 'Tu alquiler vence hoy', texto: `${titulo}: ${bs(x.aPagar)}.` };
  if (faltan <= DIAS_ANTES_DE_VENCER) return { ...base, clave: `pronto-${x.id}-${x.vence}`, titulo: 'Se acerca tu pago', texto: `${titulo}: ${bs(x.aPagar)} hasta el ${fecha(x.vence)}.` };
  return null;
}

export async function recordar(t) {
  const { hoy, tarifas } = await crearContexto(t);
  const contratos = Object.values(await leerContratos(t)).filter((c) => ['activo', 'salida'].includes(c.estado));
  const registros = await leerRegistros(t, contratos.map((c) => c.id));
  const inmuebles = await leerInmuebles(t);
  const nombre = (id) => inmuebles[id].titulo;
  let n = 0;

  for (const c of contratos) {
    for (const x of cobrosDeContrato(c, registros, tarifas, hoy)) {
      const aviso = avisoDeCobro({ ...x, hoy }, c, nombre(c.inm));
      if (!aviso) continue;
      const { dueno, ...resto } = aviso;
      n += await avisar(t, [c.inq, dueno && c.dueno, dueno && c.gestor], resto);
    }
    const faltan = avisoFinDePlazo(c, hoy);
    const corte = faltan > 0 && !c.renovacion && AVISOS_FIN.find((d) => faltan <= d);
    if (corte) n += await avisar(t, [c.inq, c.dueno, c.gestor], { clave: `fin-${c.id}-${c.meses}-${corte}`, ruta: 'contrato-' + c.id, titulo: `El contrato termina en ${faltan} ${faltan === 1 ? 'día' : 'días'}`, texto: `${nombre(c.inm)}: decidan si renuevan o preparan la salida.` });
    if (c.estado === 'salida' && c.fin === hoy) n += await avisar(t, [c.inq, c.dueno, c.gestor], { clave: `salida-${c.id}-${c.fin}`, ruta: 'acta-' + c.id, titulo: 'Hoy es la salida', texto: `${nombre(c.inm)}: revisen el acta para liquidar la garantía.` });
  }

  for (const e of Object.values(await leerEstadias(t))) {
    const p = inmuebles[e.inm];
    const quienes = [p.gestor || p.dueno];
    const base = { ruta: 'estadia-' + e.id };
    if (e.estado === 'aceptada' && e.vence < hoy) {
      await actualizarEstadia(t, e.id, { estado: 'cancelada' }, hoy, 'No se pagó a tiempo: las fechas quedaron libres');
      n += await avisar(t, [e.inq, ...quienes], { ...base, clave: `expira-${e.id}-${e.vence}`, titulo: 'Reserva sin pago', texto: `${p.titulo}: las fechas quedaron libres.` });
    }
    if (e.estado === 'pedida' && e.entrada < hoy) {
      await actualizarEstadia(t, e.id, { estado: 'cancelada' }, hoy, 'Nadie respondió antes de la fecha de entrada');
      n += await avisar(t, [e.inq], { ...base, clave: `sinrespuesta-${e.id}`, titulo: 'Reserva sin respuesta', texto: `${p.titulo}: la fecha pasó sin respuesta. Busca otra opción.` });
    }
    if (e.estado === 'pagada' && e.entrada === sumaDias(hoy, 1)) n += await avisar(t, [e.inq, ...quienes], { ...base, clave: `manana-${e.id}`, titulo: 'Entrada mañana', texto: `${p.titulo}, desde las ${p.horaEntrada}.` });
    if (e.estado === 'encurso' && e.salida === hoy) n += await avisar(t, [e.inq, ...quienes], { ...base, clave: `hoysale-${e.id}`, titulo: 'Salida hoy', texto: `${p.titulo}, hasta las ${p.horaSalida}.` });
    if (e.estado === 'encurso' && e.salida < hoy) n += await avisar(t, quienes, { ...base, clave: `tarde-${e.id}-${hoy}`, titulo: 'Salida sin registrar', texto: `${p.titulo}: la estadía terminó el ${fecha(e.salida)}.` });
  }

  for (const l of Object.values(await leerPreparaciones(t)))
    if (l.estado !== 'lista' && l.fecha < hoy) n += await avisar(t, [l.responsable], { clave: `preparar-${l.id}-${hoy}`, ruta: 'preparacion-' + l.id, titulo: 'Preparación pendiente', texto: `${nombre(l.inm)} todavía no está listo.` });
  return n;
}

export async function revisarCalendario() {
  try {
    if (await bd.transaccion(recordar)) await marcarCambio(bd);
    await despachar();
    await revisarRecibos();
  } catch (error) {
    console.error('Recordatorios:', error.message);
  }
}
export function programarRecordatorios() {
  revisarCalendario();
  setInterval(revisarCalendario, UNA_HORA).unref();
}
