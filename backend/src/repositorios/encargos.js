import { actualizar, insertar, porId } from '../utiles/sql.js';

const aEncargo = (f) => ({ id: f.id, inm: f.inmueble_id, gestor: f.gestor_id, comision: f.comision, preparacion: f.preparacion, mensaje: f.mensaje, estado: f.estado, fecha: f.fecha, fin: f.fin || '' });
const aComision = (f) => ({ id: f.id, gestor: f.gestor_id, inm: f.inmueble_id, origen: f.origen, origenId: f.origen_id, concepto: f.concepto, monto: f.monto, fecha: f.fecha, pagada: f.pagada || '' });

/** Encargos donde la persona es gestora o propietaria; con null, todos. */
export const leerEncargos = async (bd, usuarioId = null) =>
  porId((await bd.query(`select e.* from encargos e join inmuebles i on i.id = e.inmueble_id where $1::text is null or e.gestor_id = $1 or i.dueno_id = $1 order by e.serie`, [usuarioId])).rows.map(aEncargo));
export async function tomarEncargo(bd, id) {
  const { rows } = await bd.query('select * from encargos where id = $1 for update', [id]);
  return rows[0] && aEncargo(rows[0]);
}
export async function encargoActivo(bd, inmuebleId) {
  const { rows } = await bd.query(`select * from encargos where inmueble_id = $1 and estado = 'activo'`, [inmuebleId]);
  return rows[0] && aEncargo(rows[0]);
}
export const hayEncargoVigente = async (bd, inmuebleId) => (await bd.query(`select 1 from encargos where inmueble_id = $1 and estado in ('propuesto', 'activo')`, [inmuebleId])).rows.length > 0;
export const crearEncargo = (bd, e) =>
  insertar(bd, 'encargos', { id: e.id, inmueble_id: e.inm, gestor_id: e.gestor, comision: e.comision, preparacion: e.preparacion, mensaje: e.mensaje || '', estado: e.estado, fecha: e.fecha });
export const actualizarEncargo = (bd, id, cambios) => actualizar(bd, 'encargos', id, cambios);

// ---------- Comisiones
export const leerComisiones = async (bd, usuarioId = null) =>
  porId((await bd.query(`select c.* from comisiones c join inmuebles i on i.id = c.inmueble_id where $1::text is null or c.gestor_id = $1 or i.dueno_id = $1 order by c.serie`, [usuarioId])).rows.map(aComision));
export async function tomarComision(bd, id) {
  const { rows } = await bd.query('select * from comisiones where id = $1 for update', [id]);
  return rows[0] && aComision(rows[0]);
}
export async function buscarComision(bd, origen, origenId) {
  const { rows } = await bd.query('select * from comisiones where origen = $1 and origen_id = $2', [origen, origenId]);
  return rows[0] && aComision(rows[0]);
}
/** No se repite: cada cobro, estadía o preparación paga una sola vez. */
export const crearComision = (bd, c) =>
  bd.query(
    `insert into comisiones (id, gestor_id, inmueble_id, origen, origen_id, concepto, monto, fecha, pagada) values ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     on conflict (origen, origen_id) do nothing`,
    [c.id, c.gestor, c.inm, c.origen, c.origenId, c.concepto, c.monto, c.fecha, c.pagada || null],
  );
export const pagarComision = (bd, id, fecha) => actualizar(bd, 'comisiones', id, { pagada: fecha });
