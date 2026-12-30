// Vida de un contrato: firma -> entrega -> activo -> salida -> cerrado
// Antes de entregar llaves también puede quedar cancelado; un contrato activo se puede renovar.
import { objetosDelActa } from '@alquiler360/compartido/actas.js';
import { CANAL_GARANTIA } from '@alquiler360/compartido/catalogos.js';
import { cobrosDeContrato, liquidarContrato } from '@alquiler360/compartido/cobros.js';
import { bs, fecha as dia, mes } from '@alquiler360/compartido/formato.js';
import { DIAS_DEVOLUCION, DIAS_MAXIMO_SALIDA, cobroHasta, primeraSalida } from '@alquiler360/compartido/salida.js';
import { sumaDias } from '@alquiler360/compartido/fechas.js';
import { configuracion } from '../configuracion.js';
import { guardarCobro, leerRegistros } from '../repositorios/cobros.js';
import * as repo from '../repositorios/contratos.js';
import { actualizarInmueble, tomarInmueble } from '../repositorios/inmuebles.js';
import { cerrarAbiertas } from '../repositorios/solicitudes.js';
import { existenFotos } from '../repositorios/varios.js';
import { exigir, exigirExiste, exigirPermiso } from '../utiles/errores.js';
import { avisar, avisarAdministracion, crearMensaje } from './avisos.js';
import { marcarPagado } from './cobros.js';
import { revertirComision } from './comisiones.js';
import * as preparaciones from './preparaciones.js';

const tomar = async (bd, id) => exigirExiste(await repo.tomarContrato(bd, id), 'Ese contrato ya no existe.');

/** Contrato bloqueado, solo si quien actúa es el inquilino o el propietario. */
async function tomarComoParte({ bd, usuario }, id) {
  const c = await tomar(bd, id);
  exigirPermiso([c.inq, c.dueno].includes(usuario.id), 'Este contrato es de otras personas.');
  return { c, soyInquilino: c.inq === usuario.id };
}

/** Avisa a las otras personas del contrato. */
const avisarPartes = ({ bd, usuario }, c, titulo, texto, ruta = 'contrato-' + c.id) => avisar(bd, [c.inq, c.dueno, c.gestor].filter((x) => x !== usuario.id), { titulo, texto, ruta });

/** El inmueble vuelve a ofrecerse; si cambió algo que el equipo no revisó, pasa antes por revisión. */
async function liberarInmueble(bd, id, hoy) {
  const { verificado } = await tomarInmueble(bd, id);
  await actualizarInmueble(bd, id, { estado: verificado ? 'publicado' : 'revision', disponible: hoy });
}

/** Cuando firman las dos partes se abre la entrega. No importa quién firme primero. */
export async function firmar(ctx, { id, nombre }) {
  const { bd, usuario, hoy } = ctx;
  const { c, soyInquilino } = await tomarComoParte(ctx, id);
  exigir(c.estado === 'firma', 'Este contrato ya no está por firmar.');
  exigir(!(soyInquilino ? c.firmaInq : c.firmaDue), 'Ya firmaste este contrato.');
  exigir(nombre.toLowerCase() === usuario.nombre.toLowerCase(), `Escribe "${usuario.nombre}" para firmar.`, 400);

  const completo = !!(soyInquilino ? c.firmaDue : c.firmaInq);
  await repo.actualizarContrato(bd, id, { [soyInquilino ? 'firma_inquilino' : 'firma_dueno']: hoy, ...(completo && { estado: 'entrega' }) });
  await repo.anotarContrato(bd, id, hoy, `${usuario.nombre} firmó el contrato (simulado)`);
  if (completo) await repo.crearActa(bd, id, 'ingreso');
  await avisarPartes(ctx, c, completo ? 'Contrato firmado' : 'Falta tu firma', completo ? 'Sigue la garantía y la revisión del inventario.' : `${usuario.nombre} ya firmó el contrato.`);
  return { estado: completo ? 'entrega' : 'firma' };
}

/** En la demo la paga el inquilino (simulado). Con dinero real, Administración confirma que la recibió. */
export async function registrarGarantia(ctx, { id }) {
  const { bd, usuario, hoy } = ctx;
  const c = await tomar(bd, id);
  if (configuracion.pagosSimulados) exigirPermiso(c.inq === usuario.id, 'La garantía la paga el inquilino.');
  else exigirPermiso(usuario.rol === 'admin', 'Administración confirma la garantía cuando la recibe.');
  exigir(c.estado === 'entrega' && !c.garantiaPagada, 'La garantía ya está registrada.');
  await repo.actualizarContrato(bd, id, { garantia_pagada: true });
  await repo.anotarContrato(bd, id, hoy, `Garantía de ${bs(c.garantia)} ${configuracion.pagosSimulados ? 'pagada (simulada)' : 'recibida y confirmada'}`);
  await avisarPartes(ctx, c, 'Garantía registrada', 'Revisen el acta de ingreso para entregar las llaves.', 'acta-' + id);
}

/** Antes de entregar llaves cualquiera de las partes puede desistir. Si se pagó la garantía, se devuelve completa. */
export async function cancelar(ctx, { id, motivo }) {
  const { bd, usuario, hoy } = ctx;
  const c = usuario.rol === 'admin' ? await tomar(bd, id) : (await tomarComoParte(ctx, id)).c;
  exigir(['firma', 'entrega'].includes(c.estado), 'Las llaves ya se entregaron: para terminar, inicia la salida.');
  const devuelto = c.garantiaPagada ? c.garantia : 0;
  await repo.actualizarContrato(bd, id, { estado: 'cancelado', fin: hoy, devuelto });
  await repo.anotarContrato(bd, id, hoy, `Contrato cancelado por ${usuario.nombre}: ${motivo}`);
  if (devuelto) await repo.anotarContrato(bd, id, hoy, `Garantía de ${bs(devuelto)} por devolver completa al inquilino`);
  if (devuelto) await avisarAdministracion(bd, { titulo: 'Garantía por devolver', texto: `${bs(devuelto)} de un contrato cancelado.`, ruta: 'pagos' });
  await crearMensaje(bd, { contrato: id }, usuario.id, hoy, `Cancelé el contrato: ${motivo}`);
  await liberarInmueble(bd, c.inm, hoy);
}

// ---------- Renovación: una parte propone meses y la otra responde. El precio no cambia.
export async function proponerRenovacion(ctx, { id, meses }) {
  const { bd, usuario, hoy } = ctx;
  const { c } = await tomarComoParte(ctx, id);
  exigir(c.estado === 'activo', 'Solo se renueva un contrato activo.');
  exigir(!c.renovacion, 'Ya hay una renovación propuesta.');
  await repo.actualizarContrato(bd, id, { renovacion_meses: meses, renovacion_por: usuario.id });
  await crearMensaje(bd, { contrato: id }, usuario.id, hoy, `Propongo renovar el contrato por ${meses} meses más, con el mismo alquiler.`);
}
/** Quien la propuso también puede retirarla (acepta = false). */
export async function responderRenovacion(ctx, { id, acepta }) {
  const { bd, usuario, hoy } = ctx;
  const { c } = await tomarComoParte(ctx, id);
  exigir(c.estado === 'activo' && c.renovacion, 'Esta renovación ya fue respondida.');
  exigirPermiso(!acepta || c.renovacion.por !== usuario.id, 'Debe aceptarla la otra parte.');
  const { meses } = c.renovacion;
  await repo.actualizarContrato(bd, id, { renovacion_meses: null, renovacion_por: null, ...(acepta && { meses: c.meses + meses }) });
  if (acepta) await repo.anotarContrato(bd, id, hoy, `Contrato renovado por ${meses} meses más`);
  const texto = acepta ? `Renovación aceptada: ${meses} meses más.` : c.renovacion.por === usuario.id ? 'Retiré la propuesta de renovación.' : 'No acepto la renovación. Conversemos.';
  await crearMensaje(bd, { contrato: id }, usuario.id, hoy, texto);
}

/**
 * Avisa la salida y abre el acta. El inquilino elige la fecha, pero paga hasta completar 30 días de preaviso;
 * el propietario debe respetar esos 30 días o el fin del plazo. El último mes se cobra por días.
 */
export async function iniciarSalida(ctx, { id, fecha }) {
  const { bd, usuario, hoy } = ctx;
  const { c, soyInquilino } = await tomarComoParte(ctx, id);
  exigir(c.estado === 'activo', 'Solo un contrato activo puede iniciar la salida.');
  await exigirSinPagosEnCamino(ctx, c);
  const primera = primeraSalida(c, hoy, soyInquilino);
  const fin = fecha || primera;
  exigir(fin >= primera, soyInquilino ? 'La fecha de salida ya pasó.' : `El inquilino necesita aviso previo: la salida puede ser desde el ${dia(primera)}.`, 400);
  exigir(fin <= sumaDias(hoy, DIAS_MAXIMO_SALIDA), `Programa la salida dentro de los próximos ${DIAS_MAXIMO_SALIDA} días.`, 400);
  const hasta = cobroHasta(c, { fecha: fin, aviso: hoy, porInquilino: soyInquilino });
  await repo.actualizarContrato(bd, id, { estado: 'salida', fin, salida_aviso: hoy, cobro_hasta: hasta, salida_por: usuario.id, renovacion_meses: null, renovacion_por: null });
  await repo.crearActa(bd, id, 'salida');
  await repo.anotarContrato(bd, id, hoy, `Salida avisada por ${usuario.nombre} para el ${dia(fin)}`);
  await avisarPartes(ctx, c, 'Aviso de salida', `${usuario.nombre} programó la salida para el ${dia(fin)}.`, 'acta-' + id);
}

/** Se inició por error o cambiaron de idea: vuelve a activo si nadie aceptó todavía el acta. */
export async function anularSalida(ctx, { id }) {
  const { bd, usuario, hoy } = ctx;
  const { c } = await tomarComoParte(ctx, id);
  exigir(c.estado === 'salida', 'Este contrato no está en salida.');
  exigirPermiso(!c.salidaPor || c.salidaPor === usuario.id, 'Solo puede anularla quien inició la salida.');
  exigir(!c.actaOut?.inq && !c.actaOut?.due, 'El acta de salida ya tiene una conformidad.');
  await repo.borrarActa(bd, id, 'salida');
  await repo.actualizarContrato(bd, id, { estado: 'activo', fin: null, salida_por: null, salida_aviso: null, cobro_hasta: null });
  await repo.anotarContrato(bd, id, hoy, 'Salida anulada por ' + usuario.nombre);
  await avisarPartes(ctx, c, 'Salida anulada', 'El contrato sigue activo.');
}

/** Acta abierta según la etapa del contrato. */
function actaAbierta(c) {
  exigir(['entrega', 'salida'].includes(c.estado), 'El acta de este contrato ya está cerrada.');
  return c.estado === 'salida' ? { tipo: 'salida', acta: c.actaOut } : { tipo: 'ingreso', acta: c.actaIn };
}

/** Guarda el estado de uno o varios objetos. Si alguien cambia un objeto, las conformidades previas se anulan. */
export async function revisarObjetos(ctx, { id, objetos }) {
  const { bd, usuario } = ctx;
  // El gestor revisa en nombre del propietario; la conformidad la da el propietario
  const c = await tomar(bd, id);
  exigirPermiso([c.inq, c.dueno, c.gestor].includes(usuario.id), 'Este contrato es de otras personas.');
  const soyInquilino = c.inq === usuario.id;
  const { tipo, acta } = actaAbierta(c);
  exigir(!(soyInquilino ? acta.inq : acta.due), 'Ya aceptaste esta acta.');

  const validos = new Set(objetosDelActa(await tomarInmueble(bd, c.inm)).map((o) => o.id));
  exigir(Object.keys(objetos).every((o) => validos.has(o)), 'Ese objeto no está en el inventario.', 400);
  const fotos = Object.values(objetos).flatMap((o) => (o.foto ? [o.foto.replace('/api/fotos/', '')] : []));
  exigir(await existenFotos(bd, fotos), 'La foto ya no existe. Vuelve a subirla.', 400);

  const nuevos = Object.fromEntries(Object.entries(objetos).map(([o, cambio]) => [o, { nota: '', ...acta.items[o], ...cambio }]));
  await repo.guardarObjetosActa(bd, id, tipo, nuevos);
  await repo.guardarConformidad(bd, id, tipo, { inq: false, due: false });
}

/** Con las dos conformidades se entregan las llaves (ingreso) o se liquida la garantía (salida). */
export async function aceptarActa(ctx, { id }) {
  const { bd, usuario, hoy } = ctx;
  const { c, soyInquilino } = await tomarComoParte(ctx, id);
  const { tipo, acta } = actaAbierta(c);
  exigir(!(soyInquilino ? acta.inq : acta.due), 'Ya aceptaste esta acta.');
  const inmueble = await tomarInmueble(bd, c.inm);
  const objetos = objetosDelActa(inmueble);
  const faltan = objetos.filter((o) => !acta.items[o.id]).length;
  exigir(!faltan, `Faltan ${faltan} objetos por revisar.`);
  exigir(tipo === 'salida' || c.garantiaPagada, 'Primero debe registrarse el pago de la garantía.');

  if (tipo === 'salida') await exigirSinPagosEnCamino(ctx, c);

  const conforme = { inq: acta.inq || soyInquilino, due: acta.due || !soyInquilino };
  await repo.guardarConformidad(bd, id, tipo, { ...conforme, fecha: hoy });
  await repo.anotarContrato(bd, id, hoy, `${usuario.nombre} aceptó el acta de ${tipo}`);
  if (!(conforme.inq && conforme.due)) {
    await avisarPartes(ctx, c, `Acta de ${tipo} por aceptar`, `${usuario.nombre} ya dio su conformidad.`, 'acta-' + id);
    return { estado: c.estado };
  }

  if (tipo === 'ingreso') {
    // Si las llaves se entregan después de la fecha pactada, el alquiler corre desde la entrega
    await repo.actualizarContrato(bd, id, { estado: 'activo', ...(hoy > c.inicio && { inicio: hoy }) });
    await repo.anotarContrato(bd, id, hoy, 'Llaves entregadas, contrato activo');
    await actualizarInmueble(bd, c.inm, { estado: 'alquilado' });
    for (const solicitud of await cerrarAbiertas(bd, c.inm)) await crearMensaje(bd, { solicitud }, c.dueno, hoy, 'Gracias por tu interés. El inmueble ya se alquiló a otra persona.');
    await avisarPartes(ctx, c, 'Llaves entregadas', 'El contrato está activo.');
    return { estado: 'activo' };
  }
  await cerrar(ctx, c, objetos);
  return { estado: 'cerrado' };
}

const leerCobros = async ({ bd, tarifas, hoy }, c) => cobrosDeContrato(c, await leerRegistros(bd, [c.id]), tarifas, hoy);
async function exigirSinPagosEnCamino(ctx, c) {
  const enCamino = (await leerCobros(ctx, c)).some((x) => x.estado === 'confirmar');
  exigir(!enCamino, 'Hay un pago por confirmar. Administración debe confirmarlo o rechazarlo antes de cerrar.');
}

/** Liquida la garantía contra daños y deudas, devuelve los meses adelantados y libera el inmueble. */
async function cerrar(ctx, previo, objetos) {
  const { bd, hoy } = ctx;
  const c = { ...previo };
  // Si todos aceptan antes de la fecha programada, se cobra hasta hoy o hasta completar el preaviso
  if (c.cobroHasta && hoy < c.fin) {
    c.fin = hoy;
    c.cobroHasta = cobroHasta(c, { fecha: hoy, aviso: c.salidaAviso, porInquilino: c.salidaPor === c.inq });
  }
  const { aplicados, adelantados, excedentes, ...totales } = liquidarContrato(c, objetos, await leerCobros(ctx, c));
  for (const { cobro, monto, completo } of aplicados) {
    if (completo) await marcarPagado(ctx, cobro, CANAL_GARANTIA, hoy);
    else await guardarCobro(bd, cobro, { abonado: (cobro.abonado || 0) + monto });
    await repo.anotarContrato(bd, c.id, hoy, `Garantía aplicada a ${mes(cobro.ini)}: ${bs(monto)}`);
  }
  for (const x of adelantados) {
    await guardarCobro(bd, x, { estado: 'pendiente', canal: '', pagado: null, abonado: 0, recargo_abonado: 0, tarifas: null, factura_servicio: false, liquidado: false });
    await revertirComision(ctx, 'cobro', x.id, 1, `Se devolvió ${mes(x.ini)}`);
    await repo.anotarContrato(bd, c.id, hoy, `Se devuelve ${mes(x.ini)}, pagado por adelantado: ${bs(x.total)}`);
  }
  for (const x of excedentes) {
    await guardarCobro(bd, x, { abonado: x.total });
    await revertirComision(ctx, 'cobro', x.id, 1 - x.parte, `Días no usados de ${mes(x.ini)}`);
    await repo.anotarContrato(bd, c.id, hoy, `Se devuelven los días no usados de ${mes(x.ini)}: ${bs(x.excedente)}`);
  }
  await repo.actualizarContrato(bd, c.id, { estado: 'cerrado', fin: c.fin, cobro_hasta: c.cobroHasta || null, devuelto: totales.devuelto, liquidacion: JSON.stringify(totales) });
  await repo.anotarContrato(bd, c.id, hoy, 'Contrato cerrado y garantía liquidada');
  await avisar(bd, [c.inq, c.dueno, c.gestor], { titulo: 'Contrato cerrado', texto: totales.total > 0 ? `Se devolverán ${bs(totales.total)} al inquilino en un máximo de ${DIAS_DEVOLUCION} días.` : 'La garantía cubrió los daños y deudas.', ruta: 'contrato-' + c.id });
  if (totales.total > 0) await avisarAdministracion(bd, { titulo: 'Garantía por devolver', texto: `${bs(totales.total)} de un contrato cerrado.`, ruta: 'pagos' });

  // Con gestor, o si también se alquila por días, primero se prepara; al terminar vuelve a ofrecerse
  const p = await tomarInmueble(bd, c.inm);
  if (!p.gestor && !p.mods.includes('dia')) return liberarInmueble(bd, c.inm, hoy);
  await actualizarInmueble(bd, c.inm, { estado: 'mantenimiento', disponible: hoy });
  await preparaciones.abrir(ctx, p, { contrato: c.id, base: c.canon });
}

/** Si una parte no responde o no hay acuerdo, Administración cierra el acta de salida ya completa. */
export async function mediarSalida(ctx, { id, motivo }) {
  const { bd, usuario, hoy } = ctx;
  exigirPermiso(usuario.rol === 'admin');
  const c = await tomar(bd, id);
  exigir(c.estado === 'salida', 'Solo se media un contrato en salida.');
  const objetos = objetosDelActa(await tomarInmueble(bd, c.inm));
  exigir(objetos.every((o) => c.actaOut.items[o.id]), 'Falta completar el acta de salida.');
  exigir(c.actaOut.inq || c.actaOut.due, 'Al menos una de las partes debe aceptar el acta antes de mediar.');
  await exigirSinPagosEnCamino(ctx, c);
  await repo.guardarConformidad(bd, id, 'salida', { inq: c.actaOut.inq, due: c.actaOut.due, fecha: hoy });
  await repo.anotarContrato(bd, id, hoy, `Salida cerrada por mediación de ${usuario.nombre}: ${motivo}`);
  await crearMensaje(bd, { contrato: id }, usuario.id, hoy, `Cerramos la salida por mediación: ${motivo}`);
  await cerrar(ctx, c, objetos);
}

/** Administración transfirió al inquilino la garantía y los meses adelantados. */
export async function registrarDevolucion({ bd, usuario, hoy }, { id }) {
  exigirPermiso(usuario.rol === 'admin');
  const c = await tomar(bd, id);
  const monto = c.liquidacion?.total ?? c.devuelto;
  exigir(['cerrado', 'cancelado'].includes(c.estado) && monto > 0 && !c.devueltoEn, 'No hay nada por devolver.');
  await repo.actualizarContrato(bd, id, { devuelto_en: hoy });
  await repo.anotarContrato(bd, id, hoy, `Devolución de ${bs(monto)} realizada`);
  await avisar(bd, [c.inq], { titulo: 'Devolución realizada', texto: `Te transferimos ${bs(monto)}.`, ruta: 'contrato-' + id });
}
