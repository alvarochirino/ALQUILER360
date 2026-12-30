import { filtroIds, insertar, porId } from '../utiles/sql.js';

/** Datos que puede ver cualquiera (por ejemplo, el nombre del propietario en una ficha). */
export const aUsuarioPublico = (f) => ({ id: f.id, rol: f.rol, nombre: f.nombre, verif: f.verificado, desde: f.desde });
/** Agrega lo que necesita quien evalúa una solicitud, la propia persona o Administración. Nunca incluye correo ni clave. */
export const aUsuario = (f) => {
  const u = aUsuarioPublico(f);
  return f.rol === 'inquilino' ? { ...u, oficio: f.oficio, ingreso: f.ingreso, trato: f.trato, cuidado: f.cuidado } : u;
};

export async function leerUsuarios(bd, ids = null) {
  const { rows } = await bd.query(`select * from usuarios where ${filtroIds('id')} order by serie`, [ids]);
  return porId(rows);
}
export const buscarUsuario = async (bd, id) => (await bd.query('select * from usuarios where id = $1', [id])).rows[0];
export const buscarPorCorreo = async (bd, correo) => (await bd.query('select * from usuarios where lower(correo) = lower($1)', [correo])).rows[0];

/** Cuentas para Administración: es la única lectura que incluye el correo. */
export const leerCuentas = async (bd) =>
  (await bd.query('select * from usuarios order by serie desc')).rows.map((f) => ({ ...aUsuarioPublico(f), correo: f.correo || '', conAcceso: !!f.clave_hash }));

export const crearUsuario = (bd, u) =>
  insertar(bd, 'usuarios', {
    id: u.id,
    rol: u.rol,
    nombre: u.nombre,
    correo: u.correo || null,
    clave_hash: u.claveHash || null,
    oficio: u.oficio || '',
    ingreso: u.ingreso ?? null,
    verificado: !!u.verif,
    desde: u.desde,
    trato: u.trato ?? null,
    cuidado: u.cuidado ?? null,
    es_demo: !!u.esDemo,
  });
