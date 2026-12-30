import { huella, nuevoToken } from '../utiles/claves.js';
import { insertar } from '../utiles/sql.js';

export const DIAS_SESION = 30;

export async function crearSesion(bd, usuarioId, conClave) {
  const token = nuevoToken();
  await bd.query('delete from sesiones where expira < now()');
  await insertar(bd, 'sesiones', { token_hash: huella(token), usuario_id: usuarioId, con_clave: conClave, expira: new Date(Date.now() + DIAS_SESION * 864e5).toISOString() });
  return token;
}
export async function leerSesion(bd, token) {
  const { rows } = await bd.query(
    `select u.*, s.con_clave from sesiones s join usuarios u on u.id = s.usuario_id where s.token_hash = $1 and s.expira > now()`,
    [huella(token)],
  );
  return rows[0];
}
export const borrarSesion = (bd, token) => bd.query('delete from sesiones where token_hash = $1', [huella(token)]);
/** Cierra las sesiones de una persona, salvo la indicada. */
export const borrarSesionesDe = (bd, usuarioId, menosToken = '') => bd.query('delete from sesiones where usuario_id = $1 and token_hash <> $2', [usuarioId, huella(menosToken)]);
