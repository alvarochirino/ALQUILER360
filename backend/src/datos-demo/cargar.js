import { hoyEnBolivia } from '@alquiler360/compartido/fechas.js';
import { crearRegistro } from '../repositorios/cobros.js';
import { crearContrato } from '../repositorios/contratos.js';
import { crearComision, crearEncargo } from '../repositorios/encargos.js';
import { crearEstadia, crearPreparacion, guardarInsumos } from '../repositorios/estadias.js';
import { crearInmueble } from '../repositorios/inmuebles.js';
import { crearMensaje } from '../repositorios/mensajes.js';
import { crearSolicitud, crearVisita } from '../repositorios/solicitudes.js';
import { crearTicket } from '../repositorios/tickets.js';
import { crearUsuario } from '../repositorios/usuarios.js';
import { crearCanje, guardarConfiguracion } from '../repositorios/varios.js';
import { semilla } from './semilla.js';

/** "Camila Rojas" -> camila.rojas@demo.test (dominio reservado para pruebas: nunca existe de verdad) */
export const correoDemo = (nombre) =>
  nombre
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '.') + '@demo.test';

/**
 * Carga la base de prueba (50 unidades, 43 usuarios). Si ya había datos de la demo los reemplaza.
 * No toca a los interesados, porque son personas reales. Conserva las sesiones abiertas y las claves.
 */
export async function cargarBaseDePrueba(bd, ancla = hoyEnBolivia()) {
  const S = semilla(ancla);
  await bd.query('truncate notificaciones, comisiones, preparaciones, insumos, estadias, encargos, canjes, mensajes, tickets, cobros, contratos, solicitudes, visitas, inmuebles, pruebas, fotos cascade');

  const existentes = new Set((await bd.query('select id from usuarios')).rows.map((u) => u.id));
  for (const u of Object.values(S.usuarios)) {
    const esDemo = u.rol !== 'admin';
    if (existentes.has(u.id)) await bd.query('update usuarios set verificado = $2, desde = $3 where id = $1', [u.id, u.verif, u.desde]);
    else await crearUsuario(bd, { ...u, esDemo, correo: esDemo ? correoDemo(u.nombre) : null });
  }
  for (const p of Object.values(S.inmuebles)) await crearInmueble(bd, p);
  for (const e of Object.values(S.encargos)) await crearEncargo(bd, e);
  for (const e of Object.values(S.estadias)) await crearEstadia(bd, e);
  for (const [id, lista] of Object.entries(S.insumos)) await guardarInsumos(bd, id, lista);
  for (const s of Object.values(S.solicitudes)) await crearSolicitud(bd, s);
  for (const v of Object.values(S.visitas)) await crearVisita(bd, v);
  for (const c of Object.values(S.contratos)) await crearContrato(bd, c);
  for (const g of Object.values(S.cobros)) await crearRegistro(bd, g);
  for (const l of Object.values(S.preparaciones)) await crearPreparacion(bd, l);
  for (const m of Object.values(S.comisiones)) await crearComision(bd, m);
  for (const t of Object.values(S.tickets)) await crearTicket(bd, t);
  for (const chat of Object.values(S.chats)) {
    const destino = S.contratos[chat.id] ? { contrato: chat.id } : S.estadias[chat.id] ? { estadia: chat.id } : S.encargos[chat.id] ? { encargo: chat.id } : { solicitud: chat.id };
    for (const [autor, fecha, texto] of chat.msgs) await crearMensaje(bd, destino, autor, fecha, texto);
  }
  for (const x of Object.values(S.canjes)) await crearCanje(bd, x);
  await guardarConfiguracion(bd, { ancla: S.config.c.ancla, dias: S.config.c.dias, tarifas: S.config.c.tarifas });
}
