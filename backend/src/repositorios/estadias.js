import { actualizar, agrupar, insertar, porId } from '../utiles/sql.js';

const aEstadia = (f) => ({
  id: f.id,
  inm: f.inmueble_id,
  inq: f.inquilino_id,
  entrada: f.entrada,
  salida: f.salida,
  personas: f.personas,
  mensaje: f.mensaje,
  alquiler: f.alquiler,
  servicio: f.servicio,
  deposito: f.deposito,
  t: f.tarifas,
  estado: f.estado,
  vence: f.vence || '',
  canal: f.canal,
  pagado: f.pagado || '',
  danos: f.danos,
  devolucion: f.devolucion ?? null,
  devueltoEn: f.devuelto_en || '',
  hist: f.historial,
  fecha: f.fecha,
});

/** Estadías de la persona: como inquilino, propietario o gestor con encargo activo. Con null, todas. */
export const leerEstadias = async (bd, usuarioId = null) =>
  porId(
    (
      await bd.query(
        `select x.* from estadias x join inmuebles i on i.id = x.inmueble_id
         where $1::text is null or x.inquilino_id = $1 or i.dueno_id = $1
            or exists (select 1 from encargos e where e.inmueble_id = i.id and e.gestor_id = $1 and e.estado = 'activo')
         order by x.serie`,
        [usuarioId],
      )
    ).rows.map(aEstadia),
  );
export async function tomarEstadia(bd, id) {
  const { rows } = await bd.query('select * from estadias where id = $1 for update', [id]);
  return rows[0] && aEstadia(rows[0]);
}
/** Las que ocupan o pueden ocupar fechas, por inmueble: { [inmueble]: [estadía] } */
export async function estadiasAbiertas(bd, inmuebleIds = null) {
  const { rows } = await bd.query(`select * from estadias where estado in ('aceptada', 'confirmar', 'pagada', 'encurso') and ($1::text[] is null or inmueble_id = any($1::text[])) order by entrada`, [inmuebleIds]);
  return agrupar(rows.map(aEstadia), 'inm');
}
export const hayEstadias = async (bd, inmuebleId) => (await bd.query('select 1 from estadias where inmueble_id = $1 limit 1', [inmuebleId])).rows.length > 0;
export const crearEstadia = (bd, e) =>
  insertar(bd, 'estadias', {
    id: e.id,
    inmueble_id: e.inm,
    inquilino_id: e.inq,
    entrada: e.entrada,
    salida: e.salida,
    personas: e.personas,
    mensaje: e.mensaje || '',
    alquiler: e.alquiler,
    servicio: e.servicio,
    deposito: e.deposito,
    tarifas: JSON.stringify(e.t),
    estado: e.estado,
    vence: e.vence || null,
    canal: e.canal || '',
    pagado: e.pagado || null,
    danos: e.danos || 0,
    devolucion: e.devolucion ?? null,
    devuelto_en: e.devueltoEn || null,
    historial: JSON.stringify(e.hist || []),
    fecha: e.fecha,
  });
/** Cambia la estadía y, si hay texto, lo agrega a su historial. */
export async function actualizarEstadia(bd, id, cambios, fecha, texto) {
  await actualizar(bd, 'estadias', id, cambios);
  if (texto) await bd.query('update estadias set historial = historial || $2::jsonb where id = $1', [id, JSON.stringify([[fecha, texto]])]);
}

// ---------- Preparaciones
const aPreparacion = (f) => ({
  id: f.id,
  inm: f.inmueble_id,
  estadia: f.estadia_id || '',
  contrato: f.contrato_id || '',
  responsable: f.responsable_id,
  estado: f.estado,
  tareas: f.tareas,
  fotos: f.fotos,
  nota: f.nota,
  base: f.base,
  honorario: f.honorario,
  gastos: f.gastos,
  fecha: f.fecha,
  terminada: f.terminada || '',
});
export const leerPreparaciones = async (bd, usuarioId = null) =>
  porId(
    (
      await bd.query(
        `select x.* from preparaciones x join inmuebles i on i.id = x.inmueble_id
         where $1::text is null or x.responsable_id = $1 or i.dueno_id = $1
            or exists (select 1 from encargos e where e.inmueble_id = i.id and e.gestor_id = $1 and e.estado = 'activo')
         order by x.serie`,
        [usuarioId],
      )
    ).rows.map(aPreparacion),
  );
export async function tomarPreparacion(bd, id) {
  const { rows } = await bd.query('select * from preparaciones where id = $1 for update', [id]);
  return rows[0] && aPreparacion(rows[0]);
}
export async function preparacionAbierta(bd, inmuebleId) {
  const { rows } = await bd.query(`select * from preparaciones where inmueble_id = $1 and estado <> 'lista'`, [inmuebleId]);
  return rows[0] && aPreparacion(rows[0]);
}
export const crearPreparacion = (bd, p) =>
  insertar(bd, 'preparaciones', {
    id: p.id,
    inmueble_id: p.inm,
    estadia_id: p.estadia || null,
    contrato_id: p.contrato || null,
    responsable_id: p.responsable,
    estado: p.estado || 'pendiente',
    tareas: JSON.stringify(p.tareas),
    fotos: p.fotos || [],
    nota: p.nota || '',
    base: p.base || 0,
    honorario: p.honorario || 0,
    gastos: p.gastos || 0,
    fecha: p.fecha,
    terminada: p.terminada || null,
  });
export const actualizarPreparacion = (bd, id, cambios) => actualizar(bd, 'preparaciones', id, cambios);

// ---------- Insumos
export async function leerInsumos(bd, inmuebleIds = null) {
  const { rows } = await bd.query('select * from insumos where $1::text[] is null or inmueble_id = any($1::text[]) order by inmueble_id, orden', [inmuebleIds]);
  const grupos = agrupar(rows, 'inmueble_id');
  return Object.fromEntries(Object.entries(grupos).map(([id, l]) => [id, l.map((x) => ({ id: x.id, nombre: x.nombre, stock: x.stock, minimo: x.minimo }))]));
}
export async function guardarInsumos(bd, inmuebleId, lista) {
  await bd.query('delete from insumos where inmueble_id = $1', [inmuebleId]);
  for (const [orden, x] of lista.entries()) await insertar(bd, 'insumos', { inmueble_id: inmuebleId, id: x.id, orden, nombre: x.nombre, stock: x.stock, minimo: x.minimo });
}
