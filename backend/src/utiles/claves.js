import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const derivar = promisify(scrypt);
const LARGO = 64;

export async function cifrarClave(clave) {
  const sal = randomBytes(16);
  return `scrypt$${sal.toString('base64')}$${(await derivar(clave, sal, LARGO)).toString('base64')}`;
}

let hashDeRelleno;
/** Compara en tiempo constante. Si no hay hash igual calcula, para no revelar qué correos existen. */
export async function verificarClave(clave, hash) {
  hashDeRelleno ??= await cifrarClave(randomBytes(16).toString('hex'));
  const [, sal, esperado] = (hash || hashDeRelleno).split('$');
  const obtenido = await derivar(clave, Buffer.from(sal, 'base64'), LARGO);
  return timingSafeEqual(obtenido, Buffer.from(esperado, 'base64')) && !!hash;
}

/** Clave corta para dictar por teléfono, sin letras que se confundan (0/o, 1/l). */
export function claveTemporal() {
  const letras = 'abcdefghjkmnpqrstuvwxyz23456789';
  return Array.from({ length: 12 }, () => letras[randomInt(letras.length)]).join('');
}

export const nuevoToken = () => randomBytes(32).toString('base64url');
export const huella = (token) => createHash('sha256').update(token).digest('hex');
/** Identificador con prefijo por tipo (p inmueble, c contrato, s solicitud...) que ordena por fecha de creación. */
export const nuevoId = (prefijo) => prefijo + Date.now().toString(36) + randomBytes(5).toString('hex');
