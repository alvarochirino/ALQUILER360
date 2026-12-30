import { ocupa } from '@alquiler360/compartido/estadias.js';
import { hoyEnBolivia, horaEnBolivia, sumaDias } from '@alquiler360/compartido/fechas.js';
import { fecha as dia } from '@alquiler360/compartido/formato.js';
import { crearContrato } from '../repositorios/contratos.js';
import { actualizarInmueble, tomarInmueble } from '../repositorios/inmuebles.js';
import { estadiasAbiertas } from '../repositorios/estadias.js';
import { copiarMensajes } from '../repositorios/mensajes.js';
import * as repo from '../repositorios/solicitudes.js';
import { nuevoId } from '../utiles/claves.js';
import { exigir, exigirExiste, exigirPermiso } from '../utiles/errores.js';
import { avisar, crearMensaje } from './avisos.js';

const administra = (p, usuario) => [p.dueno, p.gestor].includes(usuario.id);

const DIAS_MAXIMO_INICIO = 180; // un alquiler se solicita hasta seis meses antes
const DIAS_MAXIMO_VISITA = 60;
const NO_DISPONIBLE = 'Este inmueble ya no está disponible.';
const primerDia = (inmueble, hoy) => (inmueble.disponible > hoy ? inmueble.disponible : hoy);

export async function solicitar({ bd, usuario, hoy }, { inmueble: inmuebleId, modalidad, desde, meses, personas, mensaje }) {
  exigirPermiso(usuario.rol === 'inquilino', 'Para solicitar, entra con un perfil de inquilino.');
  const p = await tomarInmueble(bd, inmuebleId);
  exigir(p?.estado === 'publicado', NO_DISPONIBLE);
  exigir(!(await repo.haySolicitudAbierta(bd, p.id, usuario.id)), 'Ya enviaste una solicitud para este inmueble.');
  exigir(p.mods.includes(modalidad), 'Esa modalidad no está disponible para este inmueble.', 400);
  exigir(meses >= p.minMeses, `El plazo mínimo es de ${p.minMeses} meses.`, 400);
  exigir(desde >= primerDia(p, hoy), 'Elige una fecha en la que el inmueble esté disponible.', 400);
  exigir(desde <= sumaDias(primerDia(p, hoy), DIAS_MAXIMO_INICIO), `Elige una fecha dentro de los próximos ${DIAS_MAXIMO_INICIO} días.`, 400);

  const id = nuevoId('s');
  await repo.crearSolicitud(bd, { id, inm: p.id, inq: usuario.id, modalidad, desde, meses, personas, mensaje, estado: 'enviada', fecha: hoy });
  await crearMensaje(bd, { solicitud: id }, usuario.id, hoy, mensaje);
  return { id };
}

/** El propietario responde una solicitud abierta de un inmueble suyo. */
async function tomarParaResponder({ bd, usuario }, id) {
  // Primero se lee y luego se bloquea el inmueble: así dos solicitudes del mismo inmueble no se aprueban a la vez
  const s = exigirExiste(await repo.tomarSolicitud(bd, id), 'Esa solicitud ya no existe.');
  const p = await tomarInmueble(bd, s.inm);
  exigirPermiso(administra(p, usuario), 'Solo el propietario o su gestor pueden responder esta solicitud.');
  exigir(s.estado === 'enviada', 'Esta solicitud ya fue respondida.');
  return { s, p };
}

/** Aceptar genera el contrato con el precio congelado y reserva el inmueble. */
export async function aprobar(ctx, { id }) {
  const { bd, hoy } = ctx;
  const { s, p } = await tomarParaResponder(ctx, id);
  exigir(p.estado === 'publicado', NO_DISPONIBLE);
  const inicio = s.desde > hoy ? s.desde : hoy; // si la solicitud esperó respuesta, no nace con meses vencidos
  const reservas = ((await estadiasAbiertas(bd, [p.id]))[p.id] || []).filter((e) => ocupa(e, hoy));
  exigir(!reservas.length, 'Hay reservas por días en este inmueble. Espera a que terminen o cancélalas antes de alquilarlo por meses.');

  const contratoId = nuevoId('c');
  await crearContrato(bd, {
    id: contratoId,
    inm: p.id,
    inq: s.inq,
    dueno: p.dueno,
    modalidad: s.modalidad,
    inicio,
    meses: s.meses,
    canon: p.canon,
    expensas: p.expensas,
    garantia: p.canon * p.garantia,
    garantiaPagada: false,
    personas: s.personas,
    opcion: s.modalidad === 'opcion' ? p.opcion : null,
    estado: 'firma',
    hist: [[hoy, 'Solicitud aceptada y contrato generado']],
  });
  await repo.cambiarEstadoSolicitud(bd, id, 'aprobada');
  await actualizarInmueble(bd, p.id, { estado: 'reservado' });
  await copiarMensajes(bd, id, contratoId);
  await avisar(bd, [s.inq, p.dueno, p.gestor].filter((x) => x !== ctx.usuario.id), { titulo: 'Solicitud aceptada', texto: `${p.titulo}: revisa y firma el contrato.`, ruta: 'contrato-' + contratoId });
  return { id: contratoId };
}

export async function rechazar(ctx, { id }) {
  const { s, p } = await tomarParaResponder(ctx, id);
  await repo.cambiarEstadoSolicitud(ctx.bd, id, 'rechazada');
  await avisar(ctx.bd, [s.inq], { titulo: 'Solicitud no aceptada', texto: `${p.titulo}. Hay otras opciones en el buscador.`, ruta: 'explorar' });
}

/** El inquilino se arrepiente antes de que le respondan. */
export async function retirar({ bd, usuario }, { id }) {
  const s = exigirExiste(await repo.tomarSolicitud(bd, id), 'Esa solicitud ya no existe.');
  exigirPermiso(s.inq === usuario.id, 'Esta solicitud es de otra persona.');
  exigir(s.estado === 'enviada', 'Esta solicitud ya fue respondida.');
  await repo.cambiarEstadoSolicitud(bd, id, 'cancelada');
}

const yaPaso = (v, hoy) => v.fecha < hoy || (v.fecha === hoy && hoy === hoyEnBolivia() && v.hora <= horaEnBolivia());

export async function pedirVisita({ bd, usuario, hoy }, { inmueble: inmuebleId, fecha, hora }) {
  exigirPermiso(usuario.rol === 'inquilino', 'Para pedir una visita, entra con un perfil de inquilino.');
  const p = await tomarInmueble(bd, inmuebleId);
  exigir(p?.estado === 'publicado', NO_DISPONIBLE);
  exigir(!yaPaso({ fecha, hora }, hoy), 'Esa fecha y hora ya pasaron.', 400);
  exigir(fecha <= sumaDias(hoy, DIAS_MAXIMO_VISITA), `Elige una fecha dentro de los próximos ${DIAS_MAXIMO_VISITA} días.`, 400);
  const vigentes = await repo.visitasVigentes(bd, inmuebleId, hoy);
  exigir(!vigentes.some((v) => v.inq === usuario.id), 'Ya tienes una visita para este inmueble. Cancélala si quieres otra hora.');
  exigir(!vigentes.some((v) => v.fecha === fecha && v.hora === hora), 'Esa hora ya está tomada. Elige otra.');
  const id = nuevoId('v');
  await repo.crearVisita(bd, { id, inm: inmuebleId, inq: usuario.id, fecha, hora, estado: 'pedida' });
  await avisar(bd, [p.gestor || p.dueno], { titulo: 'Visita pedida', texto: `${p.titulo}, ${dia(fecha)} a las ${hora}.`, ruta: 'solicitudes' });
  return { id };
}
export async function confirmarVisita({ bd, usuario, hoy }, { id }) {
  const v = exigirExiste(await repo.tomarVisita(bd, id), 'Esa visita ya no existe.');
  const p = await tomarInmueble(bd, v.inm);
  exigirPermiso(administra(p, usuario), 'Solo el propietario o su gestor pueden confirmar la visita.');
  exigir(v.estado === 'pedida', 'Esta visita ya fue respondida.');
  exigir(!yaPaso(v, hoy), 'La fecha de esta visita ya pasó.');
  await repo.cambiarEstadoVisita(bd, id, 'confirmada');
  await avisar(bd, [v.inq], { titulo: 'Visita confirmada', texto: `${p.titulo}, ${dia(v.fecha)} a las ${v.hora}.`, ruta: 'alquiler' });
}
/** La cancela quien la pidió o el propietario. */
export async function cancelarVisita({ bd, usuario }, { id }) {
  const v = exigirExiste(await repo.tomarVisita(bd, id), 'Esa visita ya no existe.');
  const p = await tomarInmueble(bd, v.inm);
  exigirPermiso(v.inq === usuario.id || administra(p, usuario), 'Esta visita es de otras personas.');
  exigir(v.estado !== 'cancelada', 'Esta visita ya estaba cancelada.');
  await repo.cambiarEstadoVisita(bd, id, 'cancelada');
  const paraHuesped = v.inq !== usuario.id;
  await avisar(bd, [paraHuesped ? v.inq : p.gestor || p.dueno], { titulo: 'Visita cancelada', texto: `${p.titulo}, ${dia(v.fecha)} a las ${v.hora}.`, ruta: paraHuesped ? 'alquiler' : 'solicitudes' });
}
