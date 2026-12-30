import { actualizar, agrupar, insertar, porId } from '../utiles/sql.js';

const aTicket = (f, historial = []) => ({
  id: f.id,
  con: f.contrato_id,
  titulo: f.titulo,
  detalle: f.detalle,
  area: f.area,
  urg: f.urgencia,
  estado: f.estado,
  costo: f.costo,
  paga: f.paga,
  fecha: f.fecha,
  fotos: f.fotos,
  hist: historial.map((h) => [h.fecha, h.texto]),
});

export async function leerTickets(bd, contratoIds) {
  const { rows } = await bd.query('select * from tickets where contrato_id = any($1::text[]) order by serie', [contratoIds]);
  const historial = agrupar((await bd.query('select * from ticket_historial where ticket_id = any($1::text[]) order by id', [rows.map((f) => f.id)])).rows, 'ticket_id');
  return porId(rows.map((f) => aTicket(f, historial[f.id])));
}
export async function tomarTicket(bd, id) {
  const { rows } = await bd.query('select * from tickets where id = $1 for update', [id]);
  return rows[0] && aTicket(rows[0]);
}
export const anotarTicket = (bd, ticketId, fecha, texto) => insertar(bd, 'ticket_historial', { ticket_id: ticketId, fecha, texto });
export const actualizarTicket = (bd, id, cambios) => actualizar(bd, 'tickets', id, cambios);
export async function crearTicket(bd, t) {
  await insertar(bd, 'tickets', { id: t.id, contrato_id: t.con, titulo: t.titulo, detalle: t.detalle, area: t.area, urgencia: t.urg, estado: t.estado, costo: t.costo, paga: t.paga, fecha: t.fecha, fotos: t.fotos });
  for (const [fecha, texto] of t.hist) await anotarTicket(bd, t.id, fecha, texto);
}
