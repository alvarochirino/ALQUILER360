// Datos que la persona puede ver. Los arma el servidor (backend/src/servicios/estado.js).
import { pedir } from '../nucleo/api.js';

const CADA_CUANTO = 20_000; // ms entre consultas de cambios hechos por otras personas

/** usuarios, inmuebles, contratos, cobros, solicitudes, visitas, tickets, chats, canjes, pruebas, config: { [id]: registro } */
export let estado = null;
/** Quién entró y en qué modo funciona el sistema. */
export const sesion = { yo: '', conClave: false, demo: false, pagosSimulados: false, version: -1, hoy: '' };

/** Fecha de hoy según el servidor (en la demo puede estar adelantada). */
export const hoy = () => sesion.hoy;
/** Tarifas vigentes. */
export const tarifas = () => estado.config.c.tarifas;

let alCambiar = () => {};
/** Avisa cuando llegan cambios hechos desde otro dispositivo. */
export const escucharCambios = (tarea) => (alCambiar = tarea);

function aplicar({ datos, ...resto }) {
  if (resto.version < sesion.version) return; // una respuesta más vieja llegó tarde
  estado = datos;
  Object.assign(sesion, resto);
}

export const cargarEstado = async () => aplicar(await pedir('GET', '/estado'));

/** Ejecuta una acción en el servidor, actualiza los datos y devuelve su resultado. */
export async function enviar(metodo, ruta, cuerpo) {
  const respuesta = await pedir(metodo, ruta, cuerpo);
  aplicar(respuesta.estado);
  return respuesta.resultado;
}

async function buscarCambios() {
  if (document.hidden) return;
  const yo = sesion.yo;
  try {
    const respuesta = await pedir('GET', `/estado?version=${encodeURIComponent(`${sesion.version}|${sesion.hoy}`)}`);
    if (respuesta.sinCambios || yo !== sesion.yo) return;
    aplicar(respuesta);
    alCambiar();
  } catch {
    /* sin conexión: se vuelve a intentar en la siguiente consulta */
  }
}
export function vigilarCambios() {
  setInterval(buscarCambios, CADA_CUANTO);
  document.addEventListener('visibilitychange', buscarCambios);
}
