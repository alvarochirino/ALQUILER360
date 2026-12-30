// Reservas por días: pedir fechas, pagar, recibir, despedir y cancelar.
import { CANALES_INMEDIATOS } from '@alquiler360/compartido/catalogos.js';
import { cancelacionAcordada, textoPolitica, DIAS_MAXIMO_RESERVA, NOCHES_MAXIMO, costosEstadia, libre, precioEstadia } from '@alquiler360/compartido/estadias.js';
import { difDias, sumaDias } from '@alquiler360/compartido/fechas.js';
import { bs, fecha } from '@alquiler360/compartido/formato.js';
import { boton, fila } from '../componentes/basicos.js';
import { qrDemo } from '../componentes/cobro.js';
import { abrirDialogo, aviso, cerrarDialogo } from '../componentes/dialogo.js';
import { filasPrecio, noches, textoCancelacion, totalEstadia } from '../componentes/estadia.js';
import { CANALES } from '../componentes/estados.js';
import { areaTexto, campo, formularioDialogo } from '../componentes/formulario.js';
import { enviar, estado, hoy, sesion, tarifas } from '../estado/estado.js';
import { ui } from '../estado/interfaz.js';
import { ir } from '../navegacion/rutas.js';
import { h } from '../nucleo/dom.js';
import { cantidad, hecho, valor } from './comunes.js';
import { pideInquilino } from './solicitudes.js';

/** Precio y disponibilidad mientras se eligen las fechas. */
function resumenReserva(p, entrada, salida) {
  if (!entrada || !salida || salida <= entrada) return h`<p class="aviso esp">Elige una salida posterior a la entrada.</p>`;
  if (difDias(entrada, salida) > NOCHES_MAXIMO) return h`<p class="aviso esp">Hasta ${NOCHES_MAXIMO} noches. Para más tiempo, solicita un alquiler por meses.</p>`;
  if (!libre(p.ocupado, entrada, salida)) return h`<p class="aviso mal">Esas fechas ya están ocupadas. Elige otras.</p>`;
  const x = precioEstadia(p, entrada, salida);
  const k = costosEstadia(x.alquiler, p.deposito, tarifas());
  return h`${fila('Tiempo', noches(x.noches))}${filasPrecio(k).map(([t, v]) => fila(t, v))}${fila('Total', bs(k.total), 'tot')}`;
}

const HECHO = {
  aceptar: 'Reserva aceptada. Las fechas se guardan hasta mañana para que pague.',
  confirmar: 'Ingreso confirmado. La reserva quedó pagada.',
  entrada: 'Entrada registrada.',
  devolucion: 'Devolución registrada y avisada al huésped.',
};
const simple = async (id, paso) => {
  await enviar('POST', `/estadias/${id}/${paso}`);
  hecho(HECHO[paso]);
};
const conMotivo = (titulo, id, paso, explica, etiqueta, ok) => () =>
  abrirDialogo(titulo, formularioDialogo('motivoestadia', `${id}|${paso}`, h`${explica && h`<p class="ancho">${explica}</p>`}${areaTexto('me_motivo', etiqueta, '', 'required maxlength="300"')}`, ok));

const PASOS = {
  rechazar: (id) => conMotivo('No aceptar la reserva', id, 'rechazar', '', 'Motivo (lo verá el huésped)', 'No aceptar')(),
  'pago-rechazado': (id) => conMotivo('El pago no llegó', id, 'pago-rechazado', 'El huésped tendrá un día más para pagar.', 'Qué pasó (lo verá el huésped)', 'Avisar')(),
  cancelar: (id) => conMotivo('Cancelar reserva', id, 'cancelar', textoCancelacion(estado.estadias[id]), 'Motivo', 'Cancelar reserva')(),
  'no-llego': (id) =>
    abrirDialogo(
      'El huésped no llegó',
      h`
        <p>Se cierra la reserva, se aplica la política de cancelación acordada y se devuelve el resto. Las demás fechas quedan libres.</p>
        <div class="acciones">${boton('estadiaok', 'Sí, no llegó', 'pel', { id, paso: 'no-llego' })}${boton('cerrar', 'Volver', 'sec')}</div>
      `,
    ),
  salida: (id) =>
    abrirDialogo(
      'Registrar salida',
      h`
        <p>Confirma que el huésped ya entregó las llaves. Se abre la lista para dejar el inmueble listo${estado.estadias[id].deposito ? ' y decidir la devolución del depósito' : ''}.</p>
        <div class="acciones">${boton('estadiaok', 'Registrar salida', 'pri', { id, paso: 'salida' })}${boton('cerrar', 'Volver', 'sec')}</div>
      `,
    ),
  pagar(id) {
    const e = estado.estadias[id];
    const canales = Object.entries(CANALES).filter(([canal]) => sesion.pagosSimulados || !CANALES_INMEDIATOS.includes(canal));
    abrirDialogo(
      'Pagar reserva',
      h`
        ${filasPrecio(e).map(([t, v]) => fila(t, v))}
        ${fila('Total', bs(totalEstadia(e)), 'tot')}
        <h3>Canal de pago</h3>
        <div class="canales">${canales.map(([canal, [texto, i]]) => boton('canalestadia', texto, 'sec', { id, c: canal }, i))}</div>
        <p class="nota">${textoPolitica(cancelacionAcordada(e))}</p>
        <p class="nota">${sesion.pagosSimulados ? 'Pago simulado: no se cobra dinero ni se piden datos de tarjeta.' : 'Administración confirma cada ingreso con el banco.'}</p>
      `,
    );
  },
};

export const acciones = {
  reservar({ id }) {
    if (pideInquilino('Para reservar, entra con un perfil de inquilino.')) return;
    const p = estado.inmuebles[id];
    // Se proponen las primeras noches libres
    let entrada = p.disponible > hoy() ? p.disponible : hoy();
    for (let i = 0; i < DIAS_MAXIMO_RESERVA && !libre(p.ocupado, entrada, sumaDias(entrada, 2)); i++) entrada = sumaDias(entrada, 1);
    const salida = sumaDias(entrada, 2);
    const minimo = p.disponible > hoy() ? p.disponible : hoy();
    abrirDialogo(
      'Reservar por días',
      formularioDialogo(
        'estadia',
        id,
        h`
          <p class="ancho">${p.titulo}. Entrada desde las ${p.horaEntrada} y salida hasta las ${p.horaSalida}.</p>
          ${campo('es_entrada', 'Entrada', 'date', entrada, `min="${minimo}" max="${sumaDias(hoy(), DIAS_MAXIMO_RESERVA)}" required data-calcula="reserva"`)}
          ${campo('es_salida', 'Salida', 'date', salida, `min="${sumaDias(minimo, 1)}" required data-calcula="reserva"`)}
          ${campo('es_personas', `Personas (hasta ${p.capacidad})`, 'number', 1, `min="1" max="${+p.capacidad}" required inputmode="numeric"`)}
          ${areaTexto('es_msg', 'Mensaje (opcional)', '', 'maxlength="400"')}
          <div class="ancho" data-resultado>${resumenReserva(p, entrada, salida)}</div>
          <p class="nota ancho">Todavía no pagas. Cuando la acepten, tendrás hasta el día siguiente para pagar y confirmarla.</p>
        `,
        'Pedir reserva',
      ),
    );
  },
  estadia: ({ id, paso }) => (PASOS[paso] ? PASOS[paso](id) : simple(id, paso)),
  async estadiaok({ id, paso }) {
    const { preparacion } = (await enviar('POST', `/estadias/${id}/${paso}`)) || {};
    cerrarDialogo();
    if (paso === 'salida' && preparacion) {
      ir('preparacion-' + preparacion);
      return aviso('Salida registrada. Ahora deja el inmueble listo.');
    }
    hecho(paso === 'salida' ? 'Salida registrada.' : 'Reserva cerrada.');
  },
  canalestadia({ id, c }) {
    const total = bs(totalEstadia(estado.estadias[id]));
    const codigo = `A360-${id.toUpperCase()}`;
    const cuerpo = {
      qr: () => h`<div class="centro">${qrDemo()}<b class="gr">${total}</b><p class="nota">QR de muestra. En producción lo genera el banco con el monto exacto.</p>${boton('estadiapagada', 'Simular que ya pagué', 'pri', { id, c })}</div>`,
      tarjeta: () => h`<p>Aquí se abriría la pasarela segura del banco. La demo no pide números de tarjeta.</p>${boton('estadiapagada', `Simular pago de ${total}`, 'pri', { id, c })}`,
      transferencia: () => h`<p>Transfiere ${total} con la referencia ${codigo}. El equipo confirma el ingreso y recién entonces la reserva queda pagada.</p>${boton('estadiapagada', 'Ya pagué, avisar', 'pri', { id, c })}`,
      efectivo: () => h`<p>Paga ${total} en un punto autorizado con el código ${codigo}. El equipo confirma el ingreso y recién entonces la reserva queda pagada.</p>${boton('estadiapagada', 'Ya pagué, avisar', 'pri', { id, c })}`,
    };
    abrirDialogo(CANALES[c][0], cuerpo[c]());
  },
  async estadiapagada({ id, c }) {
    const { estado: nuevo } = await enviar('POST', `/estadias/${id}/pagar`, { canal: c });
    hecho(nuevo === 'confirmar' ? 'Aviso enviado. Queda por confirmar en Administración.' : `Reserva confirmada. Te esperan el ${fecha(estado.estadias[id].entrada)}.`);
  },
};

export const formularios = {
  async estadia(f, id) {
    const reserva = await enviar('POST', '/estadias', { inmueble: id, entrada: valor(f, 'es_entrada'), salida: valor(f, 'es_salida'), personas: cantidad(f, 'es_personas'), mensaje: valor(f, 'es_msg') });
    cerrarDialogo();
    ir('estadia-' + reserva.id);
    aviso('Reserva enviada. Te avisaremos cuando respondan.');
  },
  async motivoestadia(f, clave) {
    const [id, paso] = clave.split('|');
    await enviar('POST', `/estadias/${id}/${paso}`, { motivo: valor(f, 'me_motivo') });
    hecho({ rechazar: 'Se avisó al huésped.', cancelar: 'Reserva cancelada.', 'pago-rechazado': 'Se avisó al huésped: tiene un día más para pagar.' }[paso]);
  },
};

export const calculos = {
  reserva: (f) => resumenReserva(estado.inmuebles[f.dataset.id], valor(f, 'es_entrada'), valor(f, 'es_salida')),
};
