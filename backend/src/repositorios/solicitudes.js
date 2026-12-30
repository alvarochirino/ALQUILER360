import { actualizar, insertar, porId } from '../utiles/sql.js';

const aSolicitud = (f) => ({ id: f.id, inm: f.inmueble_id, inq: f.inquilino_id, modalidad: f.modalidad, desde: f.desde, meses: f.meses, personas: f.personas, mensaje: f.mensaje, estado: f.estado, fecha: f.fecha });
const aVisita = (f) => ({ id: f.id, inm: f.inmueble_id, inq: f.inquilino_id, fecha: f.fecha, hora: f.hora, estado: f.estado });

/** Filas del inquilino, o de los inmuebles del propietario o gestor. Con usuarioId null devuelve todas. */
const DE_LA_PERSONA = `($1::text is null or x.inquilino_id = $1 or exists (select 1 from inmuebles i where i.id = x.inmueble_id and i.dueno_id = $1)
  or exists (select 1 from encargos e where e.inmueble_id = x.inmueble_id and e.gestor_id = $1 and e.estado = 'activo'))`;

export const leerSolicitudes = async (bd, usuarioId = null) =>
  porId((await bd.query(`select x.* from solicitudes x where ${DE_LA_PERSONA} order by x.serie`, [usuarioId])).rows.map(aSolicitud));
export const leerVisitas = async (bd, usuarioId = null) =>
  porId((await bd.query(`select x.* from visitas x where ${DE_LA_PERSONA} order by x.serie`, [usuarioId])).rows.map(aVisita));

export async function tomarSolicitud(bd, id) {
  const { rows } = await bd.query('select * from solicitudes where id = $1 for update', [id]);
  return rows[0] && aSolicitud(rows[0]);
}
export async function tomarVisita(bd, id) {
  const { rows } = await bd.query('select * from visitas where id = $1 for update', [id]);
  return rows[0] && aVisita(rows[0]);
}
export async function haySolicitudAbierta(bd, inmuebleId, inquilinoId) {
  const { rows } = await bd.query(`select 1 from solicitudes where inmueble_id = $1 and inquilino_id = $2 and estado = 'enviada'`, [inmuebleId, inquilinoId]);
  return rows.length > 0;
}

/** Cierra lo que quedó abierto en un inmueble que ya se entregó a otra persona. Devuelve las solicitudes cerradas. */
export async function cerrarAbiertas(bd, inmuebleId) {
  await bd.query(`update visitas set estado = 'cancelada' where inmueble_id = $1 and estado in ('pedida', 'confirmada')`, [inmuebleId]);
  return (await bd.query(`update solicitudes set estado = 'rechazada' where inmueble_id = $1 and estado = 'enviada' returning id`, [inmuebleId])).rows.map((x) => x.id);
}
/** Visitas por venir de un inmueble, pedidas o confirmadas. */
export const visitasVigentes = async (bd, inmuebleId, hoy) =>
  (await bd.query(`select * from visitas where inmueble_id = $1 and fecha >= $2 and estado in ('pedida', 'confirmada')`, [inmuebleId, hoy])).rows.map(aVisita);

export const crearSolicitud = (bd, s) =>
  insertar(bd, 'solicitudes', { id: s.id, inmueble_id: s.inm, inquilino_id: s.inq, modalidad: s.modalidad, desde: s.desde, meses: s.meses, personas: s.personas, mensaje: s.mensaje, estado: s.estado, fecha: s.fecha });
export const crearVisita = (bd, v) => insertar(bd, 'visitas', { id: v.id, inmueble_id: v.inm, inquilino_id: v.inq, fecha: v.fecha, hora: v.hora, estado: v.estado });
export const cambiarEstadoSolicitud = (bd, id, estado) => actualizar(bd, 'solicitudes', id, { estado });
export const cambiarEstadoVisita = (bd, id, estado) => actualizar(bd, 'visitas', id, { estado });

