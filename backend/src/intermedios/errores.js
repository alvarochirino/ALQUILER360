import { ZodError } from 'zod';
import { ErrorNegocio } from '../utiles/errores.js';

const YA_EXISTE = '23505'; // código de PostgreSQL para un valor único repetido

const describir = (error) => {
  const { path, message } = error.issues[0];
  return `Revisa ${path.length ? `"${path.join('.')}"` : 'los datos'}: ${message}`;
};

export const noEncontrado = (req, res) => res.status(404).json({ error: 'Esa ruta no existe.' });

// Express reconoce el manejador de errores por sus cuatro parámetros
export function manejarErrores(error, req, res, siguiente) {
  if (res.headersSent) return siguiente(error);
  if (error instanceof ErrorNegocio) return res.status(error.estado).json({ error: error.message });
  if (error instanceof ZodError) return res.status(400).json({ error: describir(error) });
  if (error.code === YA_EXISTE) return res.status(409).json({ error: 'Ese registro ya existe. Actualiza la pantalla.' });
  if (error.status >= 400 && error.status < 500) return res.status(error.status).json({ error: error.status === 413 ? 'El archivo es demasiado grande.' : 'La solicitud no es válida.' });
  console.error(error);
  res.status(500).json({ error: 'Algo falló en el servidor. Intenta otra vez.' });
}
