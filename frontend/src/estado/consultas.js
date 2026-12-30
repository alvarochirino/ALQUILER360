// Preguntas sobre los datos. Las reglas de negocio están en la carpeta "compartido".
import { esComercial } from '@alquiler360/compartido/catalogos.js';
import { modsMensuales, porDias } from '@alquiler360/compartido/estadias.js';
import { sumaDias } from '@alquiler360/compartido/fechas.js';
import { DIAS_DEVOLUCION } from '@alquiler360/compartido/salida.js';
import { pendientes } from '@alquiler360/compartido/tareas.js';
import { calcularOpcionCompra, cobrosDeContrato } from '@alquiler360/compartido/cobros.js';
import { calcularCostos } from '@alquiler360/compartido/costos.js';
import { estado, hoy, sesion, tarifas } from './estado.js';
import { rol, ui } from './interfaz.js';
import { km } from './lugares.js';

// ---------- Costos y cobros
export const costos = (canon, expensas = 0, t = tarifas()) => calcularCostos(canon, expensas, t);
/** Total mensual que paga el inquilino. */
export const precio = (inmueble) => costos(inmueble.canon, inmueble.expensas).totalInq;
/** Precio que se muestra en el buscador: por noche si se busca por días o si solo se ofrece así. */
export const precioVisto = (p) => (porDias(p) && (ui.filtros.mod === 'dia' || soloPorDias(p)) ? { monto: p.precioDia, por: 'por noche' } : { monto: precio(p), por: 'al mes' });
export const cobrosDe = (contrato) => cobrosDeContrato(contrato, estado.cobros, tarifas(), hoy());
export const todosCobros = () => Object.values(estado.contratos).flatMap(cobrosDe);
export const buscarCobro = (id) => todosCobros().find((x) => x.id === id);
export const saldoOpcion = (contrato) => calcularOpcionCompra(contrato, cobrosDe(contrato));

// ---------- Personas
/** Propietario o gestor: quienes ofrecen y administran inmuebles. */
export const administra = () => ['propietario', 'gestor'].includes(rol());
/** Lo que la persona tiene por hacer, igual que en la app. */
export const misPendientes = () => pendientes(estado, ui.usuario, hoy(), { pagosSimulados: sesion.pagosSimulados });
export const nombreUsuario = (id) => estado.usuarios[id]?.nombre || 'Usuario';
/** Nota, nivel y puntos. La calcula el servidor, que conoce todo el historial. */
export const reputacion = (usuarioId) => estado.usuarios[usuarioId].rep;

// ---------- Contratos
export const esParte = (c) => rol() === 'admin' || [c.inq, c.dueno, c.gestor].includes(ui.usuario);
export const misContratos = () => Object.values(estado.contratos).filter(esParte);
/** Acta que corresponde a la etapa del contrato. */
export const actaDe = (contratoId) => {
  const c = estado.contratos[contratoId];
  return c[c.estado === 'salida' ? 'actaOut' : 'actaIn'] || { items: {} };
};

// ---------- Inmuebles
export const nombreInmueble = (id) => estado.inmuebles[id]?.titulo || 'Inmueble retirado';
/** El inmueble es de quien mira la pantalla, o lo gestiona. */
export const esMio = (id) => !!ui.usuario && [estado.inmuebles[id]?.dueno, estado.inmuebles[id]?.gestor].includes(ui.usuario);
export const misInmuebles = () => Object.values(estado.inmuebles).filter((p) => rol() === 'admin' || esMio(p.id));
/** Se alquila solo por días: no tiene precio mensual que mostrar. */
export const soloPorDias = (p) => !modsMensuales(p).length;
export const misEstadias = () => Object.values(estado.estadias).filter((e) => rol() === 'admin' || e.inq === ui.usuario || esMio(e.inm));
/** Encargo activo o por responder de un inmueble. */
export const encargoDe = (inm) => Object.values(estado.encargos).find((e) => e.inm === inm && ['activo', 'propuesto'].includes(e.estado));
export const preparacionAbierta = (inm) => Object.values(estado.preparaciones).find((l) => l.inm === inm && l.estado !== 'lista');
/** Se puede abrir una preparación sin que haya salido nadie. */
export const porPreparar = (p) =>
  ['publicado', 'mantenimiento', 'pausado'].includes(p.estado) && !preparacionAbierta(p.id) && !Object.values(estado.estadias).some((e) => e.inm === p.id && e.estado === 'encurso');

// ---------- Gestor y devoluciones
/** Comisión que ganó el gestor por un cobro o estadía. */
export const comisionDe = (origenId) => Object.values(estado.comisiones).filter((c) => c.origenId === origenId && ['cobro', 'ajuste'].includes(c.origen)).reduce((a, c) => a + c.monto, 0);
/** Garantías y depósitos que Administración todavía no devolvió. */
export const porDevolver = () => [
  ...Object.values(estado.contratos)
    .map((contrato) => ({ contrato, inq: contrato.inq, inm: contrato.inm, monto: contrato.liquidacion?.total ?? contrato.devuelto ?? 0, limite: contrato.fin && sumaDias(contrato.fin, DIAS_DEVOLUCION) }))
    .filter((x) => ['cerrado', 'cancelado'].includes(x.contrato.estado) && x.monto > 0 && !x.contrato.devueltoEn),
  ...Object.values(estado.estadias)
    .filter((e) => e.devolucion > 0 && !e.devueltoEn)
    .map((estadia) => ({ estadia, inq: estadia.inq, inm: estadia.inm, monto: estadia.devolucion })),
];
export const zonas = () => [...new Set(Object.values(estado.inmuebles).map((p) => p.zona))].sort();

/** Hasta tres publicaciones más económicas: con al menos los mismos dormitorios primero y luego las más cercanas. */
export function masBaratos(inmueble, ingreso) {
  const menor = inmueble.canon * 0.85;
  const tope = ingreso ? Math.min(menor, ingreso * 0.3) : menor;
  return Object.values(estado.inmuebles)
    .filter((q) => q.id !== inmueble.id && esComercial(q) === esComercial(inmueble) && q.estado === 'publicado' && !soloPorDias(q) && q.canon <= tope)
    .map((q) => ({ q, d: km(inmueble.lat, inmueble.lng, q.lat, q.lng) }))
    .sort((a, b) => (b.q.dorm >= inmueble.dorm) - (a.q.dorm >= inmueble.dorm) || a.d - b.d)
    .slice(0, 3);
}

/** Solicitudes de mis inmuebles, con mejor reputación primero. */
export const solicitudesRecibidas = () =>
  Object.values(estado.solicitudes)
    .filter((s) => rol() === 'admin' || esMio(s.inm))
    .sort((a, b) => reputacion(b.inq).nota - reputacion(a.inq).nota);
