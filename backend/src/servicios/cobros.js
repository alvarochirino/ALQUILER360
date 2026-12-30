import { CANALES_INMEDIATOS } from '@alquiler360/compartido/catalogos.js';
import { DIAS_ENTRE_CUOTAS, cobrosDeContrato } from '@alquiler360/compartido/cobros.js';
import { sumaDias } from '@alquiler360/compartido/fechas.js';
import { bs, fecha as fechaCorta, mes } from '@alquiler360/compartido/formato.js';
import { configuracion } from '../configuracion.js';
import * as repo from '../repositorios/cobros.js';
import { tomarContrato } from '../repositorios/contratos.js';
import { exigir, exigirExiste, exigirPermiso } from '../utiles/errores.js';
import { avisar, avisarAdministracion, crearMensaje } from './avisos.js';
import { comisionPorAlquiler } from './comisiones.js';

const DIAS_MAXIMO_ACUERDO = 45;

/** Cobro completo (calculado + registrado). Bloquea el contrato mientras dura la acción. */
async function tomarCobro({ bd, tarifas, hoy }, id) {
  const contrato = exigirExiste(await tomarContrato(bd, id.slice(0, id.lastIndexOf('-'))), 'Ese cobro ya no existe.');
  const cobros = cobrosDeContrato(contrato, await repo.leerRegistros(bd, [contrato.id]), tarifas, hoy);
  return exigirExiste(cobros.find((x) => x.id === id), 'Ese cobro ya no existe.');
}
const exigirQuienCobra = (x, usuario) => exigirPermiso(usuario.rol === 'admin' || [x.contrato.dueno, x.contrato.gestor].includes(usuario.id));
const exigirDuenoOAdmin = (x, usuario) => exigirPermiso(usuario.rol === 'admin' || x.contrato.dueno === usuario.id);
const exigirEnMora = (x) => exigir(x.estado === 'pendiente' && x.atraso > 0, 'Este cobro ya no está en mora.');

/**
 * Al quedar pagado se congela la tarifa, se factura el servicio y se liquida el neto.
 * @param fecha día en que la persona pagó: una confirmación tardía de Administración no le genera atraso
 */
export async function marcarPagado(ctx, x, canal, fecha) {
  const { bd, tarifas } = ctx;
  await repo.guardarCobro(bd, x, { estado: 'pagado', canal, pagado: fecha, aviso: null, abonado: x.total, tarifas: JSON.stringify(x.t || tarifas), factura_servicio: true, liquidado: true });
  await comisionPorAlquiler(ctx, { inm: x.contrato.inm, origen: 'cobro', origenId: x.id, base: x.k.canon, concepto: `Alquiler de ${mes(x.ini)}` });
}

/** Ingreso recibido: paga una cuota del acuerdo o el cobro completo. */
async function recibirPago(ctx, x, canal, fecha) {
  if (x.cuotas <= 1) {
    await marcarPagado(ctx, x, canal, fecha);
    await avisar(ctx.bd, [x.contrato.inq, x.contrato.dueno].filter((id) => id !== ctx.usuario.id), { titulo: 'Pago recibido', texto: `Alquiler de ${mes(x.ini)}: ${bs(x.aPagar)}.`, ruta: 'contrato-' + x.con });
    return 'pagado';
  }
  const pagadas = (x.acuerdo.pagadas || 0) + 1;
  await repo.guardarAcuerdo(ctx.bd, x.id, { ...x.acuerdo, pagadas });
  await repo.guardarCobro(ctx.bd, x, {
    estado: 'pendiente',
    canal: '',
    aviso: null,
    abonado: (x.abonado || 0) + x.aPagar,
    recargo_abonado: (x.recargoAbonado || 0) + x.recargo,
    nueva_fecha: sumaDias(x.acuerdo.fecha, DIAS_ENTRE_CUOTAS * pagadas),
  });
  await repo.anotarGestion(ctx.bd, x.id, fecha, `Cuota ${pagadas} de ${x.acuerdo.cuotas} pagada: ${bs(x.aPagar)}`);
  return 'cuota';
}

/** QR y tarjeta quedan pagados al instante; transferencia y efectivo esperan a Administración. */
export async function pagar(ctx, { id, canal }) {
  const { bd, usuario, tarifas, hoy } = ctx;
  const x = await tomarCobro(ctx, id);
  exigirPermiso(x.contrato.inq === usuario.id, 'Este cobro es de otra persona.');
  exigir(x.estado === 'pendiente', 'Este cobro ya tiene un pago registrado.');
  const inmediato = CANALES_INMEDIATOS.includes(canal);
  exigir(!inmediato || configuracion.pagosSimulados, 'El pago con QR o tarjeta todavía no está conectado con un banco.');
  const aTiempo = x.atraso <= 0 && !x.acuerdo;
  if (inmediato) return { estado: await recibirPago(ctx, x, canal, hoy), aTiempo };
  await repo.guardarCobro(bd, x, { estado: 'confirmar', canal, pagado: null, aviso: hoy, tarifas: JSON.stringify(x.t || tarifas), factura_servicio: false, liquidado: false });
  await avisarAdministracion(bd, { titulo: 'Pago por confirmar', texto: `${usuario.nombre} avisó ${bs(x.aPagar)} de ${mes(x.ini)}.`, ruta: 'cobranza' });
  return { estado: 'confirmar', aTiempo };
}
export async function confirmarIngreso(ctx, { id }) {
  exigirPermiso(ctx.usuario.rol === 'admin');
  const x = await tomarCobro(ctx, id);
  exigir(x.estado === 'confirmar', 'Este pago ya no está por confirmar.');
  return { estado: await recibirPago(ctx, x, x.canal, x.aviso || ctx.hoy) };
}
/** El dinero no llegó: el cobro vuelve a quedar pendiente y el inquilino recibe el motivo. */
export async function rechazarIngreso(ctx, { id, motivo }) {
  const { bd, usuario, hoy } = ctx;
  exigirPermiso(usuario.rol === 'admin');
  const x = await tomarCobro(ctx, id);
  exigir(x.estado === 'confirmar', 'Este pago ya no está por confirmar.');
  const cambios = { estado: 'pendiente', canal: '', aviso: null };
  if (x.acuerdo?.estado !== 'aceptado') cambios.tarifas = null; // un acuerdo aceptado conserva su tarifa
  await repo.guardarCobro(bd, x, cambios);
  await repo.anotarGestion(bd, id, hoy, `Pago no recibido, por ${usuario.nombre}`);
  await crearMensaje(bd, { contrato: x.con }, usuario.id, hoy, `No pudimos confirmar tu pago de ${mes(x.ini)}: ${motivo}`);
}

export async function proponerAcuerdo(ctx, { id, cuotas, fecha, mensaje }) {
  const { bd, usuario, hoy } = ctx;
  const x = await tomarCobro(ctx, id);
  exigirPermiso(x.contrato.inq === usuario.id, 'Este cobro es de otra persona.');
  exigirEnMora(x);
  exigir(x.puedeAcuerdo, 'Ya hay un acuerdo para este cobro.');
  exigir(fecha >= hoy && fecha <= sumaDias(hoy, DIAS_MAXIMO_ACUERDO), `La primera fecha debe estar dentro de los próximos ${DIAS_MAXIMO_ACUERDO} días.`, 400);
  await repo.guardarCobro(bd, x);
  await repo.guardarAcuerdo(bd, id, { cuotas, fecha, msg: mensaje, estado: 'propuesto', pagadas: 0 });
  await crearMensaje(bd, { contrato: x.con }, usuario.id, hoy, `Propongo pagar ${mes(x.ini)} en ${cuotas} parte(s) desde el ${fechaCorta(fecha)}. ${mensaje}`);
}

/** Aceptar congela la tarifa, detiene el recargo y mueve el vencimiento; rechazar borra la propuesta. */
export async function responderAcuerdo(ctx, { id, acepta }) {
  const { bd, usuario, tarifas, hoy } = ctx;
  const x = await tomarCobro(ctx, id);
  exigirDuenoOAdmin(x, usuario);
  exigir(x.estado === 'pendiente' && x.acuerdo?.estado === 'propuesto', 'Este acuerdo ya fue respondido.');
  if (acepta) {
    exigir(x.acuerdo.fecha >= hoy, 'La fecha propuesta ya pasó. Pide al inquilino una propuesta nueva.');
    await repo.guardarAcuerdo(bd, id, { ...x.acuerdo, estado: 'aceptado' });
    await repo.guardarCobro(bd, x, { nueva_fecha: x.acuerdo.fecha, tarifas: JSON.stringify(x.t || tarifas) });
  } else await repo.borrarAcuerdo(bd, id);
  const respuesta = acepta ? `Acuerdo aceptado: ${x.acuerdo.cuotas} cuota(s) desde el ${fechaCorta(x.acuerdo.fecha)}${x.acuerdo.cuotas > 1 ? `, una cada ${DIAS_ENTRE_CUOTAS} días` : ''}.` : 'No pudimos aceptar esa propuesta. Conversemos otra opción.';
  await crearMensaje(bd, { contrato: x.con }, usuario.id, hoy, respuesta);
}

/** Deja constancia de un contacto por mora y envía el mensaje al inquilino. */
export async function registrarGestion(ctx, { id, tipo, mensaje }) {
  const { bd, usuario, hoy } = ctx;
  const x = await tomarCobro(ctx, id);
  exigirQuienCobra(x, usuario);
  exigirEnMora(x);
  await repo.guardarCobro(bd, x);
  await repo.anotarGestion(bd, id, hoy, `${tipo}, por ${usuario.nombre}`);
  await crearMensaje(bd, { contrato: x.con }, usuario.id, hoy, mensaje);
}

/** El propietario emite la factura del alquiler fuera del sistema y aquí registra su número. */
export async function registrarFactura(ctx, { id, numero }) {
  const x = await tomarCobro(ctx, id);
  exigirPermiso(x.contrato.dueno === ctx.usuario.id, 'Solo el propietario factura el alquiler.');
  exigir(x.estado === 'pagado', 'Primero debe registrarse el pago.');
  await repo.guardarCobro(ctx.bd, x, { factura_alquiler: numero });
}
