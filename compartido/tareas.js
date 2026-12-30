// Qué tiene que hacer hoy cada persona. Lo muestran por igual la web y la app.
import { avisoFinDePlazo, cobrosDeContrato } from './cobros.js';
import { ESTADOS_CONTRATO } from './estados.js';
import { difDias } from './fechas.js';
import { bs, fecha, mes } from './formato.js';

const cuenta = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

/**
 * @param d datos de GET /estado
 * @returns [{ i: ícono, t: título, s: detalle, r: pantalla, u: urgente }], lo urgente primero
 */
export function pendientes(d, yo, hoy, { pagosSimulados } = {}) {
  const persona = d.usuarios[yo];
  if (!persona) return [];
  const lista = [];
  const agregar = (i, t, s, r, u = false) => lista.push({ i, t, s, r, u });
  const nombre = (id) => d.inmuebles[id]?.titulo || 'Inmueble';
  const { tarifas } = d.config.c;
  const contratos = Object.values(d.contratos).filter((c) => [c.inq, c.dueno, c.gestor].includes(yo));
  const cobros = (c) => cobrosDeContrato(c, d.cobros, tarifas, hoy);
  const esInquilino = persona.rol === 'inquilino';
  const mio = (inm) => [d.inmuebles[inm]?.dueno, d.inmuebles[inm]?.gestor].includes(yo);

  for (const c of contratos) {
    const ruta = 'contrato-' + c.id;
    const soyGestor = c.gestor === yo;
    const miActa = (acta) => !(c.inq === yo ? acta?.inq : acta?.due);
    if (c.estado === 'firma' && !soyGestor && !(c.inq === yo ? c.firmaInq : c.firmaDue)) agregar('file-text', 'Firma el contrato', nombre(c.inm), ruta, true);
    if (c.estado === 'entrega' && !c.garantiaPagada && c.inq === yo) agregar('wallet', pagosSimulados ? 'Paga la garantía' : 'Entrega la garantía', `${bs(c.garantia)}, ${nombre(c.inm)}`, ruta, true);
    if (c.estado === 'entrega' && miActa(c.actaIn)) agregar('clipboard-check', 'Revisa el acta de ingreso', nombre(c.inm), 'acta-' + c.id);
    if (c.estado === 'salida' && miActa(c.actaOut)) agregar('clipboard-check', `Revisa el acta de salida`, `${nombre(c.inm)}, salida el ${fecha(c.fin)}`, 'acta-' + c.id, c.fin <= hoy);
    if (c.renovacion && c.renovacion.por !== yo && !soyGestor) agregar('refresh-cw', 'Responde la renovación', nombre(c.inm), ruta);
    const faltan = !c.renovacion && avisoFinDePlazo(c, hoy);
    if (typeof faltan === 'number') agregar('calendar', faltan > 0 ? `El plazo termina en ${cuenta(faltan, 'día', 'días')}` : 'El plazo ya terminó', `${nombre(c.inm)}: renovar o salir`, ruta);
    if (esInquilino) {
      for (const x of cobros(c)) if (x.estado === 'pendiente' && x.saldo > 0) agregar('wallet', `${x.atraso > 0 ? 'Alquiler atrasado' : 'Paga el alquiler'} de ${mes(x.ini)}`, `${bs(x.aPagar)}, ${x.atraso > 0 ? cuenta(x.atraso, 'día', 'días') + ' de atraso' : 'vence el ' + fecha(x.vence)}`, ruta, x.atraso > 0);
    } else {
      const mora = cobros(c).filter((x) => x.estado === 'pendiente' && x.atraso > 0);
      const propuesta = mora.find((x) => x.acuerdo?.estado === 'propuesto');
      if (propuesta && !soyGestor) agregar('handshake', 'Responde el acuerdo de pago', nombre(c.inm), ruta, true);
      else if (mora.length) agregar('triangle-alert', 'Alquiler con atraso', `${nombre(c.inm)}, ${cuenta(Math.max(...mora.map((x) => x.atraso)), 'día', 'días')}`, ruta);
    }
  }

  const porPreparar = new Set(Object.values(d.preparaciones).filter((l) => l.estado !== 'lista').map((l) => l.inm));
  for (const e of Object.values(d.estadias)) {
    const ruta = 'estadia-' + e.id;
    if (e.inq === yo) {
      if (e.estado === 'aceptada' && e.vence >= hoy) agregar('wallet', 'Paga tu reserva', `${bs(e.alquiler + e.servicio + e.deposito)} hasta el ${fecha(e.vence)}`, ruta, true);
      if (e.estado === 'pagada' && difDias(hoy, e.entrada) <= 7) agregar('key-round', `Entrada el ${fecha(e.entrada)}`, nombre(e.inm), ruta);
      if (e.estado === 'encurso') agregar('key-round', `Salida el ${fecha(e.salida)}`, `${nombre(e.inm)}, hasta las ${d.inmuebles[e.inm]?.horaSalida}`, ruta, e.salida <= hoy);
    } else if (mio(e.inm)) {
      if (e.estado === 'pedida') agregar('calendar', 'Responde una reserva', `${nombre(e.inm)}, ${fecha(e.entrada)} al ${fecha(e.salida)}`, ruta);
      if (e.estado === 'pagada' && e.entrada <= hoy && !porPreparar.has(e.inm)) agregar('key-round', 'Recibe al huésped', nombre(e.inm), ruta, true);
      if (e.estado === 'encurso' && e.salida <= hoy) agregar('key-round', 'Registra la salida del huésped', nombre(e.inm), ruta, true);
    }
  }
  for (const l of Object.values(d.preparaciones)) {
    if (l.estado === 'lista' || l.responsable !== yo) continue;
    const proxima = Object.values(d.estadias).filter((e) => e.inm === l.inm && e.estado === 'pagada').sort((a, b) => a.entrada.localeCompare(b.entrada))[0];
    const hechas = l.tareas.filter((t) => t.hecha).length;
    agregar('sparkles', 'Prepara el inmueble', `${nombre(l.inm)}, ${hechas} de ${l.tareas.length} tareas${proxima ? `, entran el ${fecha(proxima.entrada)}` : ''}`, 'preparacion-' + l.id, !!proxima && proxima.entrada <= hoy);
  }
  if (!esInquilino && persona.rol !== 'admin') {
    for (const e of Object.values(d.encargos)) if (e.gestor === yo && e.estado === 'propuesto') agregar('handshake', 'Te ofrecen un inmueble', nombre(e.inm), 'encargo-' + e.id, true);
    const abiertas = Object.values(d.solicitudes).filter((s) => s.estado === 'enviada' && mio(s.inm)).length;
    if (abiertas) agregar('users', cuenta(abiertas, 'solicitud por responder', 'solicitudes por responder'), 'Alquiler por meses', 'solicitudes');
    const visitas = Object.values(d.visitas).filter((v) => v.estado === 'pedida' && v.fecha >= hoy && mio(v.inm)).length;
    if (visitas) agregar('eye', cuenta(visitas, 'visita por confirmar', 'visitas por confirmar'), 'Confirma el horario', 'solicitudes');
    const reportes = Object.values(d.tickets).filter((t) => t.estado === 'abierto' && contratos.some((c) => c.id === t.con));
    if (reportes.length) agregar('wrench', cuenta(reportes.length, 'reporte sin atender', 'reportes sin atender'), reportes[0].titulo, 'mantenimiento', reportes.some((t) => t.urg === 'alta'));
    const observadas = Object.values(d.inmuebles).filter((p) => p.estado === 'observado' && mio(p.id));
    for (const p of observadas) agregar('triangle-alert', 'Corrige la ficha', `${p.titulo}: ${p.obs}`, 'inmuebles');
  }
  return lista.sort((a, b) => b.u - a.u);
}

/** Conversaciones de la persona, la más reciente primero. */
export function conversaciones(d, yo) {
  const persona = d.usuarios[yo];
  if (!persona) return [];
  const admin = persona.rol === 'admin';
  const nombre = (id) => d.usuarios[id]?.nombre || 'Usuario';
  const titulo = (id) => d.inmuebles[id]?.titulo || 'Inmueble retirado';
  const responde = (inm) => d.inmuebles[inm]?.gestor || d.inmuebles[inm]?.dueno;
  const lista = [];
  const agregar = (id, inm, con, tipo) => lista.push({ id, t: titulo(inm), con: nombre(con), tipo, msgs: d.chats[id]?.msgs || [] });
  const mio = (inm) => [d.inmuebles[inm]?.dueno, d.inmuebles[inm]?.gestor].includes(yo);
  for (const c of Object.values(d.contratos)) if (admin || [c.inq, c.dueno, c.gestor].includes(yo)) agregar(c.id, c.inm, c.inq === yo ? c.dueno : c.inq, ESTADOS_CONTRATO[c.estado][0]);
  for (const s of Object.values(d.solicitudes)) if (s.estado !== 'aprobada' && (admin || s.inq === yo || mio(s.inm))) agregar(s.id, s.inm, s.inq === yo ? responde(s.inm) : s.inq, 'Solicitud');
  for (const e of Object.values(d.estadias)) if (admin || e.inq === yo || mio(e.inm)) agregar(e.id, e.inm, e.inq === yo ? responde(e.inm) : e.inq, 'Reserva');
  for (const e of Object.values(d.encargos)) if (admin || e.gestor === yo || d.inmuebles[e.inm]?.dueno === yo) agregar(e.id, e.inm, e.gestor === yo ? d.inmuebles[e.inm]?.dueno : e.gestor, 'Encargo');
  return lista.sort((a, b) => (b.msgs.at(-1)?.[1] || '').localeCompare(a.msgs.at(-1)?.[1] || ''));
}
