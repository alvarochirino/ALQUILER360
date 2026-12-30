import { hoyEnBolivia } from '@alquiler360/compartido/fechas.js';
import { configuracion } from '../configuracion.js';
import { borrarSesionesDe, crearSesion } from '../repositorios/sesiones.js';
import { buscarPorCorreo, buscarUsuario, crearUsuario } from '../repositorios/usuarios.js';
import { cifrarClave, claveTemporal, nuevoId, verificarClave } from '../utiles/claves.js';
import { exigir, exigirExiste, exigirPermiso } from '../utiles/errores.js';
import { actualizar } from '../utiles/sql.js';

const REPUTACION_INICIAL = 80; // trato y cuidado de quien recién se registra

export async function ingresar({ bd }, { correo, clave }) {
  const usuario = await buscarPorCorreo(bd, correo);
  const correcta = await verificarClave(clave, usuario?.clave_hash);
  exigir(correcta, 'El correo o la clave no son correctos.', 401);
  return crearSesion(bd, usuario.id, true);
}

/** Alta de inquilinos, propietarios y gestores. Administración se crea solo desde las variables del servidor. */
export async function registrarse({ bd }, datos) {
  exigirPermiso(!configuracion.accesoDemo, 'La demo usa solo personas ficticias. El registro se abre en la versión de producción.');
  exigir(!(await buscarPorCorreo(bd, datos.correo)), 'Ese correo ya tiene una cuenta. Entra con tu clave.');
  const inquilino = datos.rol === 'inquilino';
  const id = nuevoId({ inquilino: 'u', propietario: 'd', gestor: 'g' }[datos.rol]);
  await crearUsuario(bd, {
    id,
    rol: datos.rol,
    nombre: datos.nombre,
    correo: datos.correo,
    claveHash: await cifrarClave(datos.clave),
    oficio: inquilino ? datos.oficio : '',
    ingreso: inquilino ? datos.ingreso : null,
    desde: hoyEnBolivia(),
    trato: inquilino ? REPUTACION_INICIAL : null,
    cuidado: inquilino ? REPUTACION_INICIAL : null,
  });
  return crearSesion(bd, id, true);
}

/** Solo en la demo: entrar como una persona ficticia, sin clave. */
export async function entrarComoPerfil({ bd }, { id }) {
  exigirPermiso(configuracion.accesoDemo);
  const usuario = exigirExiste(await buscarUsuario(bd, id), 'Ese perfil no existe.');
  exigirPermiso(usuario.es_demo || usuario.rol === 'admin');
  return crearSesion(bd, id, false);
}

/** Nombre, ocupación e ingreso. Cambiar el nombre quita la verificación de identidad. */
export async function editarPerfil({ bd, usuario }, { nombre, oficio, ingreso }) {
  exigirPermiso(usuario.con_clave && usuario.rol !== 'admin', 'Este perfil no se puede editar.');
  const cambios = { nombre };
  if (nombre !== usuario.nombre) cambios.verificado = false;
  if (usuario.rol === 'inquilino') Object.assign(cambios, { oficio, ingreso });
  await actualizar(bd, 'usuarios', usuario.id, cambios);
}

/** Sin correos automáticos, quien olvidó su clave la pide a Administración. La clave se muestra una sola vez. */
export async function restablecerClave({ bd, usuario }, { id }) {
  exigirPermiso(usuario.rol === 'admin' && usuario.con_clave, 'Entra como Administración con correo y clave.');
  const persona = exigirExiste(await buscarUsuario(bd, id), 'Esa persona ya no existe.');
  exigirPermiso(persona.rol !== 'admin' && !persona.es_demo, 'La clave de esta cuenta se define en las variables del servidor.');
  const clave = claveTemporal();
  await actualizar(bd, 'usuarios', id, { clave_hash: await cifrarClave(clave) });
  await borrarSesionesDe(bd, id);
  return { clave };
}

export async function cambiarClave({ bd, usuario, token }, { actual, nueva }) {
  exigirPermiso(usuario.con_clave && usuario.rol !== 'admin', 'La clave de Administración se cambia con la variable ADMIN_CLAVE del servidor.');
  exigir(await verificarClave(actual, usuario.clave_hash), 'Tu clave actual no es correcta.', 401);
  await actualizar(bd, 'usuarios', usuario.id, { clave_hash: await cifrarClave(nueva) });
  await borrarSesionesDe(bd, usuario.id, token);
}
