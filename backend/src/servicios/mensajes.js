import { tomarContrato } from '../repositorios/contratos.js';
import { tomarEncargo } from '../repositorios/encargos.js';
import { tomarEstadia } from '../repositorios/estadias.js';
import { tomarSolicitud } from '../repositorios/solicitudes.js';
import { exigir, exigirPermiso } from '../utiles/errores.js';
import { crearMensaje, participantes } from './avisos.js';

const BUSCAR = { contrato: tomarContrato, solicitud: tomarSolicitud, estadia: tomarEstadia, encargo: tomarEncargo };

/** Escribe en la conversación de una solicitud, contrato, estadía o encargo. Administración puede mediar en todas. */
export async function escribir({ bd, usuario, hoy }, { id, texto }) {
  let destino;
  for (const [tipo, buscar] of Object.entries(BUSCAR)) if (!destino && (await buscar(bd, id))) destino = { [tipo]: id };
  exigir(destino, 'Esa conversación ya no existe.', 404);
  const { partes } = await participantes(bd, destino);
  exigirPermiso(usuario.rol === 'admin' || partes.includes(usuario.id), 'Esta conversación es de otras personas.');
  await crearMensaje(bd, destino, usuario.id, hoy, texto);
}
