import { bd } from '../base-datos/conexion.js';
import { configuracion } from '../configuracion.js';
import { DIAS_SESION, leerSesion } from '../repositorios/sesiones.js';

const COOKIE = 'a360_sesion';
// httpOnly: el JavaScript de la página no puede leerla. sameSite: otros sitios no pueden usarla.
const opciones = () => ({ httpOnly: true, sameSite: 'lax', secure: configuracion.produccion, path: '/' });

/** Deja en req.usuario a la persona que entró, o null si es visitante. */
export async function sesion(req, res, siguiente) {
  const [, portador] = /^Bearer (.+)$/.exec(req.get('Authorization') || '') || []; // app móvil
  req.token = portador || req.cookies[COOKIE] || '';
  const usuario = req.token ? await leerSesion(bd, req.token) : null;
  // Si se cierra la demo, los perfiles elegidos sin clave dejan de valer
  req.usuario = usuario && (usuario.con_clave || configuracion.accesoDemo) ? usuario : null;
  siguiente();
}
export const ponerCookie = (res, token) => res.cookie(COOKIE, token, { ...opciones(), maxAge: DIAS_SESION * 864e5 });
export const quitarCookie = (res) => res.clearCookie(COOKIE, opciones());
