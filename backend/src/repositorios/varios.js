// Tablas pequeñas: premios, configuración, interesados, guía de pruebas y fotos.
import { TARIFAS_BASE } from '@alquiler360/compartido/catalogos.js';
import { filtroIds, insertar, porId } from '../utiles/sql.js';

// ---------- Premios canjeados
export const leerCanjes = async (bd, inquilinoIds = null) =>
  porId(
    (await bd.query(`select * from canjes where ${filtroIds('inquilino_id')} order by serie`, [inquilinoIds])).rows.map((f) => ({
      id: f.id,
      inq: f.inquilino_id,
      premio: f.premio_id,
      nombre: f.nombre,
      puntos: f.puntos,
      fecha: f.fecha,
      usado: f.usado,
    })),
  );
export const crearCanje = (bd, x) => insertar(bd, 'canjes', { id: x.id, inquilino_id: x.inq, premio_id: x.premio, nombre: x.nombre, puntos: x.puntos, fecha: x.fecha, usado: x.usado });

export const tomarCanje = async (bd, id) => (await bd.query('select * from canjes where id = $1 for update', [id])).rows[0];

// ---------- Configuración
export async function leerConfiguracion(bd) {
  const f = (await bd.query('select * from configuracion where id = 1')).rows[0];
  return f && { id: 'c', ancla: f.ancla, dias: f.dias, tarifas: { ...TARIFAS_BASE, ...f.tarifas } };
}
export const guardarConfiguracion = (bd, { ancla, dias, tarifas }) =>
  bd.query(
    `insert into configuracion (id, ancla, dias, tarifas) values (1, $1, $2, $3)
     on conflict (id) do update set ancla = excluded.ancla, dias = excluded.dias, tarifas = excluded.tarifas`,
    [ancla, dias, JSON.stringify(tarifas)],
  );

// ---------- Interesados
export const leerInteresados = async (bd) =>
  (await bd.query('select * from interesados order by fecha desc, id desc limit 500')).rows.map((f) => ({ nombre: f.nombre, contacto: f.contacto, perfil: f.perfil, zona: f.zona, msg: f.mensaje, fecha: f.fecha }));
export const crearInteresado = (bd, x) => insertar(bd, 'interesados', { nombre: x.nombre, contacto: x.contacto, perfil: x.perfil, zona: x.zona, mensaje: x.msg, fecha: x.fecha });

// ---------- Guía de pruebas
export const leerPruebas = async (bd) => porId((await bd.query('select * from pruebas')).rows.map((f) => ({ id: f.id, res: f.resultado, nota: f.nota, fecha: f.fecha })));
export const guardarPrueba = (bd, x) =>
  bd.query(
    `insert into pruebas (id, resultado, nota, fecha) values ($1, $2, $3, $4)
     on conflict (id) do update set resultado = excluded.resultado, nota = excluded.nota, fecha = excluded.fecha`,
    [x.id, x.res, x.nota, x.fecha],
  );

// ---------- Fotos subidas
export const crearFoto = (bd, x) => insertar(bd, 'fotos', { id: x.id, usuario_id: x.usuarioId, contenido: x.contenido });
export const leerFoto = async (bd, id) => (await bd.query('select contenido from fotos where id = $1', [id])).rows[0]?.contenido;
export async function existenFotos(bd, ids) {
  const { rows } = await bd.query('select count(*)::int as n from fotos where id = any($1::text[])', [ids]);
  return rows[0].n === new Set(ids).size;
}

// ---------- Aviso de cambios
export const leerVersion = async (bd) => Number((await bd.query('select last_value from cambios_seq')).rows[0].last_value);
export const marcarCambio = (bd) => bd.query(`select nextval('cambios_seq')`);
