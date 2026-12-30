// Reservas por días: fila de lista, siguiente paso y calendario de fechas ocupadas
import { avisoCancelacion, pasoEstadia } from '@alquiler360/compartido/pasos.js';
import { difDias, sumaDias, sumaMeses } from '@alquiler360/compartido/fechas.js';
import { bs, fecha, mes } from '@alquiler360/compartido/formato.js';
import { boton, chip, enlace } from './basicos.js';
import { ESTADOS_ESTADIA } from './estados.js';
import { nombreInmueble, nombreUsuario } from '../estado/consultas.js';
import { estado, hoy } from '../estado/estado.js';
import { ui } from '../estado/interfaz.js';
import { h, icono } from '../nucleo/dom.js';

export const noches = (n) => `${n} ${n === 1 ? 'noche' : 'noches'}`;
export const totalEstadia = (e) => e.alquiler + e.servicio + e.deposito;

/** "Por pagar" ya vencida se muestra como lo que es. */
const chipEstadia = (e) => (e.estado === 'aceptada' && e.vence < hoy() ? chip('Venció sin pago', 'neu') : chip(...ESTADOS_ESTADIA[e.estado]));

export const filaEstadia = (e) => h`
  <a class="linea" href="#estadia-${e.id}">
    <div>
      <b>${nombreInmueble(e.inm)}</b>
      <small>${fecha(e.entrada)} al ${fecha(e.salida)}, ${noches(difDias(e.entrada, e.salida))}${e.inq === ui.usuario ? '' : ` · ${nombreUsuario(e.inq)}`}</small>
    </div>
    ${chipEstadia(e)}
    ${icono('chevron-right')}
  </a>
`;

/** Qué sigue y con qué botones. Las reglas están en compartido/pasos.js. */
export function bloqueEstadia(e) {
  const p = pasoEstadia(estado, ui.usuario, hoy(), e);
  return h`
    <div class="paso">
      <b>${p.titulo}</b>
      <p>${p.texto}</p>
      ${(p.botones.length > 0 || p.ruta) && h`
        <div class="acciones">
          ${p.ruta && enlace(p.ruta, 'Ver la preparación', 'pri', 'sparkles')}
          ${p.botones.map(([accion, texto, tipo]) => boton('estadia', texto, tipo, { id: e.id, paso: accion }))}
        </div>
      `}
    </div>
  `;
}
export const textoCancelacion = (e) => avisoCancelacion(e, hoy(), e.inq === ui.usuario);

const DIAS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
/** Dos meses con los días ya tomados. Se ocupa la noche: el día de salida queda libre para entrar. */
export function calendario(p) {
  const primero = hoy().slice(0, 8) + '01';
  const tomado = (dia) => p.ocupado.some(([e, s]) => dia >= e && dia < s);
  const unMes = (ini) => {
    const total = difDias(ini, sumaMeses(ini, 1));
    const corrido = (new Date(ini + 'T12:00:00Z').getUTCDay() + 6) % 7;
    return h`
      <div class="cal">
        <b>${mes(ini)}</b>
        ${DIAS.map((d) => h`<i>${d}</i>`)}
        ${Array.from({ length: total }, (_, i) => {
          const dia = sumaDias(ini, i);
          const clase = dia < hoy() ? 'pas' : tomado(dia) ? 'ocu' : '';
          return h`<span class="${clase}" ${i === 0 ? h`style="grid-column:${corrido + 1}"` : ''}>${i + 1}</span>`;
        })}
      </div>
    `;
  };
  return h`
    <div class="cals">${[0, 1].map((n) => unMes(sumaMeses(primero, n)))}</div>
    <p class="nota"><span class="cal-m"></span> Noches ocupadas. Puedes entrar el mismo día en que sale otra persona.</p>
  `;
}

/** Desglose de lo que paga el huésped. */
export const filasPrecio = (x) => [
  ['Alquiler', bs(x.alquiler)],
  ['Servicio de plataforma', bs(x.servicio)],
  ...(x.deposito > 0 ? [['Depósito, se devuelve', bs(x.deposito)]] : []),
];
