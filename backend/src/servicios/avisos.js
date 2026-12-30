// Notificaciones: se guardan junto con la acción que las origina y luego salen a los celulares (push.js).
import * as repo from '../repositorios/avisos.js';
import { tomarContrato } from '../repositorios/contratos.js';
import { tomarEncargo } from '../repositorios/encargos.js';
import { tomarEstadia } from '../repositorios/estadias.js';
import { leerInmuebles } from '../repositorios/inmuebles.js';
import { crearMensaje as guardarMensaje } from '../repositorios/mensajes.js';
import { tomarSolicitud } from '../repositorios/solicitudes.js';
import { buscarUsuario } from '../repositorios/usuarios.js';

const LARGO = 140; // la pantalla bloqueada muestra poco más de dos líneas
const corto = (texto) => (texto.length > LARGO ? texto.slice(0, LARGO - 1) + '…' : texto);

/** @param para ids de personas; los vacíos y repetidos se ignoran */
export async function avisar(bd, para, aviso) {
  let creados = 0;
  for (const id of new Set(para.filter(Boolean))) creados += await repo.crearAviso(bd, id, { ...aviso, texto: corto(aviso.texto) });
  return creados;
}
export const avisarAdministracion = async (bd, aviso) => avisar(bd, await repo.administradores(bd), aviso);

/** Quiénes participan en una conversación y a qué inmueble corresponde. */
export async function participantes(bd, { contrato, solicitud, estadia, encargo }) {
  if (contrato) {
    const c = await tomarContrato(bd, contrato);
    return { partes: [c.inq, c.dueno, c.gestor], inm: c.inm };
  }
  const x = solicitud ? await tomarSolicitud(bd, solicitud) : estadia ? await tomarEstadia(bd, estadia) : await tomarEncargo(bd, encargo);
  const p = (await leerInmuebles(bd, [x.inm]))[x.inm];
  return { partes: encargo ? [x.gestor, p.dueno] : [x.inq, p.dueno, p.gestor], inm: x.inm };
}

/** Guarda el mensaje y avisa a las demás personas de la conversación. */
export async function crearMensaje(bd, destino, autorId, fecha, texto) {
  await guardarMensaje(bd, destino, autorId, fecha, texto);
  const { partes } = await participantes(bd, destino);
  const autor = await buscarUsuario(bd, autorId);
  await avisar(bd, partes.filter((id) => id !== autorId), { titulo: autor.nombre, texto, ruta: 'chat-' + Object.values(destino)[0] });
}

export const marcarLeidos = ({ bd, usuario }) => repo.marcarLeidos(bd, usuario.id);
export const registrarDispositivo = ({ bd, usuario, token: sesion }, { token, plataforma }) => repo.guardarDispositivo(bd, { token, usuarioId: usuario.id, sesion, plataforma });
