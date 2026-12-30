// Única puerta hacia el servidor: el mismo que usa la web (docs/3-GUIA-TECNICA.md y docs/7-APP-MOVIL.md).
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const enWeb = Platform.OS === 'web'; // solo para revisar pantallas en la computadora
/** Dirección del servidor, por ejemplo https://alquiler360.up.railway.app. Se define al compilar (movil/.env.example). */
export const SERVIDOR = (process.env.EXPO_PUBLIC_SERVIDOR || (enWeb ? globalThis.location?.origin : '') || '').replace(/\/+$/, '');

const CLAVE = 'a360_sesion';
let token = '';
/** El token de la sesión se guarda cifrado por el teléfono. */
export async function recuperarToken() {
  try {
    token = (enWeb ? localStorage.getItem(CLAVE) : await SecureStore.getItemAsync(CLAVE)) || '';
  } catch {
    token = ''; // el almacén cifrado se dañó o se restauró en otro teléfono: hay que volver a entrar
  }
  return token;
}
export async function guardarToken(nuevo) {
  token = nuevo || '';
  if (enWeb) return token ? localStorage.setItem(CLAVE, token) : localStorage.removeItem(CLAVE);
  return token ? SecureStore.setItemAsync(CLAVE, token) : SecureStore.deleteItemAsync(CLAVE);
}

const ESPERA = 20_000;
async function llamar(ruta, opciones) {
  let respuesta;
  const corte = new AbortController();
  const reloj = setTimeout(() => corte.abort(), ESPERA);
  try {
    respuesta = await fetch(`${SERVIDOR}/api/v1${ruta}`, {
      ...opciones,
      signal: corte.signal,
      headers: { 'X-Cliente': 'movil', ...(token && { Authorization: `Bearer ${token}` }), ...opciones.headers },
    });
  } catch {
    throw new Error('No hay conexión con el servidor. Revisa tu internet e intenta otra vez.');
  } finally {
    clearTimeout(reloj);
  }
  const datos = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) throw Object.assign(new Error(datos.error || 'El servidor no pudo responder. Intenta otra vez.'), { codigo: respuesta.status });
  return datos;
}

/** pedir('POST', '/estadias', { ... }). Si algo falla, lanza un Error con un mensaje legible. */
export const pedir = (metodo, ruta, cuerpo) =>
  llamar(ruta, { method: metodo, ...(metodo !== 'GET' && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo ?? {}) }) });

/** Sube una imagen JPG (bytes) y devuelve su dirección. */
export const subirImagen = async (bytes) => (await llamar('/fotos', { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: bytes })).url;

/** Dirección completa de una foto de la base de datos o de las incluidas en la web. */
export const urlFoto = (foto) => (foto ? `${SERVIDOR}/${foto.replace(/^\//, '')}` : undefined);
