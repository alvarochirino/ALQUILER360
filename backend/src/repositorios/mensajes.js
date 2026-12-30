import { insertar } from '../utiles/sql.js';

const MAXIMO = 200; // mensajes que se envían a la pantalla por conversación

/** Conversaciones por id de solicitud o de contrato: { [id]: { id, msgs: [[autor, fecha, texto]] } } */
export async function leerChats(bd, { solicitudes, contratos, estadias = [], encargos = [] }) {
  const { rows } = await bd.query(
    `select * from mensajes where solicitud_id = any($1::text[]) or contrato_id = any($2::text[])
       or estadia_id = any($3::text[]) or encargo_id = any($4::text[]) order by id`,
    [solicitudes, contratos, estadias, encargos],
  );
  const chats = {};
  for (const m of rows) {
    const id = m.solicitud_id || m.contrato_id || m.estadia_id || m.encargo_id;
    (chats[id] ||= { id, msgs: [] }).msgs.push([m.autor_id, m.fecha, m.texto]);
  }
  for (const c of Object.values(chats)) c.msgs = c.msgs.slice(-MAXIMO);
  return chats;
}
/** @param destino { solicitud }, { contrato }, { estadia } o { encargo } */
export const crearMensaje = (bd, { solicitud = null, contrato = null, estadia = null, encargo = null }, autorId, fecha, texto) =>
  insertar(bd, 'mensajes', { solicitud_id: solicitud, contrato_id: contrato, estadia_id: estadia, encargo_id: encargo, autor_id: autorId, fecha, texto });

/** Al generar el contrato, lo conversado en la solicitud pasa a la conversación del contrato. */
export const copiarMensajes = (bd, solicitudId, contratoId) =>
  bd.query(
    `insert into mensajes (contrato_id, autor_id, fecha, texto)
     select $2, autor_id, fecha, texto from mensajes where solicitud_id = $1 order by id`,
    [solicitudId, contratoId],
  );
