// Solicitar un alquiler, pedir visitas y responderlas.
import { HORAS_VISITA, MODALIDADES } from '@alquiler360/compartido/catalogos.js';
import { modsMensuales } from '@alquiler360/compartido/estadias.js';
import { sumaDias } from '@alquiler360/compartido/fechas.js';
import { bs } from '@alquiler360/compartido/formato.js';
import { abrirDialogo, aviso, cerrarDialogo } from '../componentes/dialogo.js';
import { areaTexto, campo, formularioDialogo, selector } from '../componentes/formulario.js';
import { precio, reputacion } from '../estado/consultas.js';
import { enviar, estado, hoy } from '../estado/estado.js';
import { rol, ui } from '../estado/interfaz.js';
import { ir } from '../navegacion/rutas.js';
import { h } from '../nucleo/dom.js';
import { acciones as acceso } from './acceso.js';
import { cantidad, hecho, valor } from './comunes.js';

const MESES_SUGERIDOS = 12;

/** Si quien mira no es inquilino, abre el acceso y explica por qué. */
export function pideInquilino(motivo) {
  if (rol() === 'inquilino') return false;
  acceso.perfiles();
  aviso(motivo);
  return true;
}

export const acciones = {
  solicitar({ id }) {
    if (pideInquilino('Para solicitar, entra con un perfil de inquilino.')) return;
    const abierta = Object.values(estado.solicitudes).some((s) => s.inm === id && s.inq === ui.usuario && s.estado === 'enviada');
    if (abierta) return aviso('Ya enviaste una solicitud para este inmueble.');

    const p = estado.inmuebles[id];
    const r = reputacion(ui.usuario);
    const desde = p.disponible > hoy() ? p.disponible : hoy();
    abrirDialogo(
      'Solicitar alquiler',
      formularioDialogo(
        'solicitud',
        id,
        h`
          <p class="ancho">${p.titulo}. Total de ${bs(precio(p))} al mes.</p>
          ${selector(
            's_mod',
            'Modalidad',
            modsMensuales(p).map((m) => [m, MODALIDADES[m]]),
            modsMensuales(p)[0],
          )}
          ${campo('s_meses', 'Meses', 'number', Math.max(p.minMeses, MESES_SUGERIDOS), `min="${p.minMeses}" max="60" required`)}
          ${campo('s_desde', 'Desde', 'date', desde, `min="${desde}" required`)}
          ${campo('s_personas', 'Personas', 'number', 1, 'min="1" max="15" required')}
          ${areaTexto('s_msg', 'Preséntate en una o dos líneas', '', 'maxlength="500" required')}
          <p class="nota ancho">
            El propietario${p.gestor ? ' y su gestor verán' : ' verá'} tu ingreso declarado, tu reputación (${r.nota}, nivel ${r.nivel}) y tu mensaje.
          </p>
        `,
        'Enviar solicitud',
      ),
    );
  },
  visita({ id }) {
    if (pideInquilino('Para pedir una visita, entra con un perfil de inquilino.')) return;
    abrirDialogo(
      'Pedir una visita',
      formularioDialogo(
        'visita',
        id,
        h`
          ${campo('v_fecha', 'Día', 'date', sumaDias(hoy(), 1), `min="${hoy()}" required`)}
          ${selector(
            'v_hora',
            'Hora',
            HORAS_VISITA.map((x) => [x, x]),
            '17:00',
          )}
        `,
        'Pedir visita',
      ),
    );
  },
  async visok({ id }) {
    await enviar('POST', `/visitas/${id}/confirmar`);
    hecho('Visita confirmada.');
  },
  async vcancela({ id }) {
    await enviar('POST', `/visitas/${id}/cancelar`);
    hecho('Visita cancelada.');
  },
  async retirar({ id }) {
    await enviar('POST', `/solicitudes/${id}/retirar`);
    hecho('Retiraste tu solicitud.');
  },
  async aprobar({ id }) {
    const contrato = await enviar('POST', `/solicitudes/${id}/aprobar`);
    ir('contrato-' + contrato.id);
    aviso('Contrato generado. Falta la firma de ambas partes.');
  },
  async rechazar({ id }) {
    await enviar('POST', `/solicitudes/${id}/rechazar`);
    hecho('La persona verá que su solicitud no fue aceptada.');
  },
};

export const formularios = {
  async solicitud(f, id) {
    await enviar('POST', '/solicitudes', {
      inmueble: id,
      modalidad: valor(f, 's_mod'),
      desde: valor(f, 's_desde'),
      meses: cantidad(f, 's_meses'),
      personas: cantidad(f, 's_personas'),
      mensaje: valor(f, 's_msg'),
    });
    cerrarDialogo();
    ir('alquiler');
    aviso('Solicitud enviada.');
  },
  async visita(f, id) {
    await enviar('POST', '/visitas', { inmueble: id, fecha: valor(f, 'v_fecha'), hora: valor(f, 'v_hora') });
    hecho('Visita pedida. Te avisaremos cuando la confirmen.');
  },
};
