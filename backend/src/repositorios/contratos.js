import { actualizar, agrupar, filtroIds, insertar, porId } from '../utiles/sql.js';

/** El gestor se lee del encargo activo del inmueble: si cambia, el contrato pasa al nuevo. */
const CON_GESTOR = `contratos.*, (select gestor_id from encargos e where e.inmueble_id = contratos.inmueble_id and e.estado = 'activo') as gestor_id`;
const DEL_GESTOR = `exists (select 1 from encargos e where e.inmueble_id = contratos.inmueble_id and e.gestor_id = $1 and e.estado = 'activo')`;
const TIPO_ACTA = { actaIn: 'ingreso', actaOut: 'salida' };

const aActa = (f, objetos = []) => ({
  fecha: f.fecha || '',
  inq: f.conforme_inquilino,
  due: f.conforme_dueno,
  items: Object.fromEntries(objetos.map((o) => [o.objeto_id, { estado: o.estado, nota: o.nota, ...(o.foto && { foto: o.foto }) }])),
});

const aContrato = (f, historial = [], actas = {}) => {
  const c = {
    id: f.id,
    inm: f.inmueble_id,
    inq: f.inquilino_id,
    dueno: f.dueno_id,
    gestor: f.gestor_id || '',
    modalidad: f.modalidad,
    inicio: f.inicio,
    meses: f.meses,
    canon: f.canon,
    expensas: f.expensas,
    garantia: f.garantia,
    garantiaPagada: f.garantia_pagada,
    personas: f.personas,
    estado: f.estado,
    firmaInq: f.firma_inquilino || '',
    firmaDue: f.firma_dueno || '',
    hist: historial.map((h) => [h.fecha, h.texto]),
  };
  if (actas.ingreso) c.actaIn = actas.ingreso;
  if (actas.salida) c.actaOut = actas.salida;
  if (f.opcion_precio != null) c.opcion = { precio: f.opcion_precio, abono: f.opcion_abono, plazo: f.opcion_plazo };
  if (f.fin) c.fin = f.fin;
  if (f.devuelto != null) c.devuelto = f.devuelto;
  if (f.liquidacion) c.liquidacion = f.liquidacion;
  if (f.salida_por) c.salidaPor = f.salida_por;
  if (f.salida_aviso) c.salidaAviso = f.salida_aviso;
  if (f.cobro_hasta) c.cobroHasta = f.cobro_hasta;
  if (f.devuelto_en) c.devueltoEn = f.devuelto_en;
  if (f.renovacion_meses) c.renovacion = { meses: f.renovacion_meses, por: f.renovacion_por };
  return c;
};

async function armarContratos(bd, filas) {
  const ids = filas.map((f) => f.id);
  const historial = agrupar((await bd.query('select * from contrato_historial where contrato_id = any($1::text[]) order by id', [ids])).rows, 'contrato_id');
  const objetos = agrupar(
    (await bd.query(`select *, contrato_id || '|' || tipo as acta from acta_objetos where contrato_id = any($1::text[])`, [ids])).rows,
    'acta',
  );
  const actas = {};
  for (const a of (await bd.query('select * from actas where contrato_id = any($1::text[])', [ids])).rows) {
    (actas[a.contrato_id] ||= {})[a.tipo] = aActa(a, objetos[`${a.contrato_id}|${a.tipo}`]);
  }
  return porId(filas.map((f) => aContrato(f, historial[f.id], actas[f.id])));
}

/** Contratos donde la persona es parte; con null, todos. */
export async function leerContratos(bd, usuarioId = null) {
  const { rows } = await bd.query(`select ${CON_GESTOR} from contratos where ($1::text is null or inquilino_id = $1 or dueno_id = $1 or ${DEL_GESTOR}) order by serie`, [usuarioId]);
  return armarContratos(bd, rows);
}
/** Todos los contratos de esos inquilinos: hacen falta para calcular su reputación. */
export async function leerContratosDeInquilinos(bd, ids) {
  const { rows } = await bd.query(`select ${CON_GESTOR} from contratos where ${filtroIds('inquilino_id')}`, [ids]);
  return armarContratos(bd, rows);
}
export async function tomarContrato(bd, id) {
  const { rows } = await bd.query(`select ${CON_GESTOR} from contratos where id = $1 for update`, [id]);
  return (await armarContratos(bd, rows))[id];
}
/** Hay un contrato en entrega, activo o en salida: el inventario no se puede tocar. */
export async function hayContratoEnCurso(bd, inmuebleId) {
  const { rows } = await bd.query(`select 1 from contratos where inmueble_id = $1 and estado not in ('cerrado', 'cancelado', 'firma')`, [inmuebleId]);
  return rows.length > 0;
}

/** Alguna vez tuvo un contrato: la ficha ya no se puede eliminar. */
export async function tieneContratos(bd, inmuebleId) {
  return (await bd.query('select 1 from contratos where inmueble_id = $1 limit 1', [inmuebleId])).rows.length > 0;
}

export const anotarContrato = (bd, contratoId, fecha, texto) => insertar(bd, 'contrato_historial', { contrato_id: contratoId, fecha, texto });
/** @param cambios columnas de la tabla contratos */
export const actualizarContrato = (bd, id, cambios) => actualizar(bd, 'contratos', id, cambios);

export async function crearActa(bd, contratoId, tipo, acta = {}) {
  await insertar(bd, 'actas', { contrato_id: contratoId, tipo, fecha: acta.fecha || null, conforme_inquilino: !!acta.inq, conforme_dueno: !!acta.due });
  if (acta.items) await guardarObjetosActa(bd, contratoId, tipo, acta.items);
}
export const borrarActa = (bd, contratoId, tipo) => bd.query('delete from actas where contrato_id = $1 and tipo = $2', [contratoId, tipo]);
export async function guardarObjetosActa(bd, contratoId, tipo, items) {
  const lista = Object.entries(items);
  await bd.query(
    `insert into acta_objetos (contrato_id, tipo, objeto_id, estado, nota, foto)
     select $1, $2, * from unnest($3::text[], $4::smallint[], $5::text[], $6::text[])
     on conflict (contrato_id, tipo, objeto_id) do update set estado = excluded.estado, nota = excluded.nota, foto = excluded.foto`,
    [contratoId, tipo, lista.map(([id]) => id), lista.map(([, o]) => o.estado), lista.map(([, o]) => o.nota || ''), lista.map(([, o]) => o.foto || null)],
  );
}
export const guardarConformidad = (bd, contratoId, tipo, { inq, due, fecha }) =>
  bd.query('update actas set conforme_inquilino = $3, conforme_dueno = $4, fecha = coalesce($5::date, fecha) where contrato_id = $1 and tipo = $2', [contratoId, tipo, inq, due, fecha || null]);

export async function crearContrato(bd, c) {
  await insertar(bd, 'contratos', {
    id: c.id,
    inmueble_id: c.inm,
    inquilino_id: c.inq,
    dueno_id: c.dueno,
    modalidad: c.modalidad,
    inicio: c.inicio,
    meses: c.meses,
    canon: c.canon,
    expensas: c.expensas,
    garantia: c.garantia,
    garantia_pagada: c.garantiaPagada,
    personas: c.personas,
    opcion_precio: c.opcion?.precio ?? null,
    opcion_abono: c.opcion?.abono ?? null,
    opcion_plazo: c.opcion?.plazo ?? null,
    estado: c.estado,
    firma_inquilino: c.firmaInq || null,
    firma_dueno: c.firmaDue || null,
    fin: c.fin || null,
    devuelto: c.devuelto ?? null,
    salida_por: c.salidaPor || null,
    salida_aviso: c.salidaAviso || null,
    cobro_hasta: c.cobroHasta || null,
    devuelto_en: c.devueltoEn || null,
  });
  for (const [fecha, texto] of c.hist) await anotarContrato(bd, c.id, fecha, texto);
  for (const [clave, tipo] of Object.entries(TIPO_ACTA)) if (c[clave]) await crearActa(bd, c.id, tipo, c[clave]);
}
