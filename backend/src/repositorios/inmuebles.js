import { CONDICIONES } from '@alquiler360/compartido/catalogos.js';
import { actualizar, agrupar, filtroIds, insertar, porId } from '../utiles/sql.js';

const aObjeto = (f) => ({ id: f.id, amb: f.ambiente, obj: f.objeto, cant: f.cantidad, estado: f.estado, valor: f.valor });

const aInmueble = (f, fotos = [], inventario = []) => {
  const p = {
    id: f.id,
    dueno: f.dueno_id,
    gestor: f.gestor_id || '',
    titulo: f.titulo,
    tipo: f.tipo,
    zona: f.zona,
    dir: f.direccion,
    lat: f.lat,
    lng: f.lng,
    canon: f.canon,
    expensas: f.expensas,
    garantia: f.garantia_meses,
    minMeses: f.min_meses,
    mods: f.modalidades,
    dorm: f.dormitorios,
    banos: f.banos,
    m2: f.m2,
    parq: f.parqueos,
    amob: f.amoblado,
    mascotas: f.mascotas,
    serv: f.servicios,
    cond: Object.fromEntries(Object.keys(CONDICIONES).map((c) => [c, f['cond_' + c]])),
    desc: f.descripcion,
    nota: f.calificacion,
    res: f.opiniones,
    estado: f.estado,
    verificado: f.verificado,
    obs: f.observacion,
    disponible: f.disponible,
    precioDia: f.precio_dia,
    precioSemana: f.precio_semana,
    deposito: f.deposito,
    capacidad: f.capacidad,
    horaEntrada: f.hora_entrada,
    horaSalida: f.hora_salida,
    cancelDias: f.cancel_dias, // null = la política general
    cancelNoches: f.cancel_noches,
    fotos: fotos.map((x) => x.url),
    inventario: inventario.map(aObjeto),
  };
  if (f.opcion_precio != null) p.opcion = { precio: f.opcion_precio, abono: f.opcion_abono, plazo: f.opcion_plazo };
  if (f.caso_demo) p.caso = f.caso_demo;
  return p;
};

/** Columnas que define el propietario al publicar o editar. */
const columnasFicha = (p) => ({
  titulo: p.titulo,
  tipo: p.tipo,
  zona: p.zona,
  direccion: p.dir,
  lat: p.lat,
  lng: p.lng,
  canon: p.canon,
  expensas: p.expensas,
  garantia_meses: p.garantia,
  min_meses: p.minMeses,
  modalidades: p.mods,
  precio_dia: p.precioDia || null,
  precio_semana: p.precioSemana || null,
  deposito: p.deposito || 0,
  capacidad: p.capacidad || Math.max(2, p.dorm * 2),
  hora_entrada: p.horaEntrada || '15:00',
  hora_salida: p.horaSalida || '11:00',
  opcion_precio: p.opcion?.precio ?? null,
  opcion_abono: p.opcion?.abono ?? null,
  opcion_plazo: p.opcion?.plazo ?? null,
  dormitorios: p.dorm,
  banos: p.banos,
  m2: p.m2,
  parqueos: p.parq,
  amoblado: p.amob,
  mascotas: p.mascotas,
  servicios: p.serv,
  ...Object.fromEntries(Object.keys(CONDICIONES).map((c) => ['cond_' + c, p.cond[c]])),
  descripcion: p.desc,
});

export async function leerInmuebles(bd, ids = null) {
  const [filas, fotos, objetos] = [
    await bd.query(`select *, (select gestor_id from encargos e where e.inmueble_id = inmuebles.id and e.estado = 'activo') as gestor_id
                    from inmuebles where ${filtroIds('id')} order by serie`, [ids]),
    await bd.query(`select * from inmueble_fotos where ${filtroIds('inmueble_id')} order by orden`, [ids]),
    await bd.query(`select * from inventario_objetos where ${filtroIds('inmueble_id')} order by orden`, [ids]),
  ];
  const f = agrupar(fotos.rows, 'inmueble_id');
  const o = agrupar(objetos.rows, 'inmueble_id');
  return porId(filas.rows.map((x) => aInmueble(x, f[x.id], o[x.id])));
}

/** Bloquea la fila para que dos acciones no la cambien a la vez. */
export async function tomarInmueble(bd, id) {
  await bd.query('select 1 from inmuebles where id = $1 for update', [id]);
  return (await leerInmuebles(bd, [id]))[id];
}

async function guardarFotos(bd, id, fotos) {
  await bd.query('delete from inmueble_fotos where inmueble_id = $1', [id]);
  for (const [orden, url] of fotos.entries()) await insertar(bd, 'inmueble_fotos', { inmueble_id: id, orden, url });
}
export async function agregarObjeto(bd, inmuebleId, o) {
  const { rows } = await bd.query('select coalesce(max(orden), 0) + 1 as orden from inventario_objetos where inmueble_id = $1', [inmuebleId]);
  await insertar(bd, 'inventario_objetos', { inmueble_id: inmuebleId, id: o.id, orden: rows[0].orden, ambiente: o.amb, objeto: o.obj, cantidad: o.cant, estado: o.estado, valor: o.valor });
}
export const quitarObjeto = (bd, inmuebleId, id) => bd.query('delete from inventario_objetos where inmueble_id = $1 and id = $2', [inmuebleId, id]);

export async function crearInmueble(bd, p) {
  await insertar(bd, 'inmuebles', {
    id: p.id,
    dueno_id: p.dueno,
    ...columnasFicha(p),
    calificacion: p.nota || 0,
    opiniones: p.res || 0,
    estado: p.estado,
    verificado: !!p.verificado,
    observacion: p.obs || '',
    disponible: p.disponible,
    caso_demo: p.caso || null,
  });
  await guardarFotos(bd, p.id, p.fotos);
  for (const o of p.inventario || []) await agregarObjeto(bd, p.id, o);
}

export async function actualizarFicha(bd, id, p) {
  await actualizar(bd, 'inmuebles', id, columnasFicha(p));
  await guardarFotos(bd, id, p.fotos);
}
export const eliminarInmueble = (bd, id) => bd.query('delete from inmuebles where id = $1', [id]);
/** @param cambios columnas de la tabla: { estado, verificado, observacion, disponible, cancel_dias, cancel_noches } */
export const actualizarInmueble = (bd, id, cambios) => actualizar(bd, 'inmuebles', id, cambios);
