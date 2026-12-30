// Tarifas y reglas
import { boton, cabecera } from '../../componentes/basicos.js';
import { desglose } from '../../componentes/costos.js';
import { campo } from '../../componentes/formulario.js';
import { soloAdmin } from '../../componentes/permisos.js';
import { tarifas } from '../../estado/estado.js';
import { h } from '../../nucleo/dom.js';

export const CAMPOS_TARIFAS = [
  [
    'Cargos al propietario',
    [
      ['comision', 'Uso de plataforma, % del alquiler'],
      ['canal', 'Canal de cobro, %'],
      ['legal', 'Asistencia legal, Bs al mes'],
      ['seguroProp', 'Seguro del inmueble, %'],
      ['fondo', 'Fondo de mantenimiento, %'],
    ],
  ],
  [
    'Cargos al inquilino',
    [
      ['servicio', 'Cargo de servicio, %'],
      ['seguroInq', 'Seguro del inquilino, %'],
    ],
  ],
  [
    'Impuestos del propietario',
    [
      ['iva', 'IVA, %'],
      ['it', 'IT, %'],
      ['rciva', 'RC-IVA, %'],
    ],
  ],
  [
    'Gestores y cancelación',
    [
      ['gestorComision', 'Sugerido al gestor por alquilar, %'],
      ['gestorPreparacion', 'Sugerido al gestor por dejarlo listo, %'],
      ['cancelDias', 'Días antes para cancelar gratis'],
      ['cancelNoches', 'Noches que se retienen después'],
    ],
  ],
  [
    'Mora y puntos',
    [
      ['gracia', 'Días sin recargo'],
      ['moraDia', 'Recargo diario, %'],
      ['moraTope', 'Tope del recargo, %'],
      ['puntosPago', 'Puntos por pago puntual'],
      ['puntosActa', 'Puntos por acta aceptada'],
    ],
  ],
];

/** Los demás: 100 si es un porcentaje. */
const TOPE = { gracia: 60, gestorComision: 50, gestorPreparacion: 50, cancelDias: 60, cancelNoches: 30 };

export const vista = soloAdmin(
  () =>
    h`
      ${cabecera('Tarifas y reglas', 'Son supuestos de trabajo. Al guardar se recalculan fichas y cobros pendientes; lo ya pagado conserva su tarifa.')}
      <form class="form tarifas" data-f="tarifas">
        ${CAMPOS_TARIFAS.map(([t, l]) => h`
          <fieldset class="panel">
            <legend>${t}</legend>
            ${t.startsWith('Gestores') && h`<p class="nota">Son los valores de partida. Los de cada encargo se cambian en Gestores, y la cancelación de cada inmueble, en su ficha.</p>`}
            ${l.map(([k, n]) => campo('t_' + k, n, 'number', tarifas()[k], `step="${k.startsWith('cancel') ? 1 : 'any'}" min="0" max="${TOPE[k] ?? (n.includes('%') ? 100 : 100000)}" required`))}
          </fieldset>
        `)}
        <div class="ancho acciones">
          <button class="b pri">Guardar tarifas</button>
          ${boton('tarifas0', 'Volver a los valores iniciales', 'txt')}
        </div>
      </form>
      <section class="panel"><h2>Efecto en un alquiler de Bs 4.000</h2>${desglose(4000, 0)}</section>
    `,
);
