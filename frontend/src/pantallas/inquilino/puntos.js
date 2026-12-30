// Reputación, puntos y premios
import { PREMIOS } from '@alquiler360/compartido/catalogos.js';
import { fecha, numero } from '@alquiler360/compartido/formato.js';
import { boton, cabecera, chip } from '../../componentes/basicos.js';
import { pideRol } from '../../componentes/permisos.js';
import { reputacion } from '../../estado/consultas.js';
import { estado } from '../../estado/estado.js';
import { rol, ui } from '../../estado/interfaz.js';
import { h, icono } from '../../nucleo/dom.js';

export const vista = () => {
  if (rol() !== 'inquilino') return pideRol('inquilino');
  const r = reputacion(ui.usuario);
  return h`
    ${cabecera('Puntos y premios', 'Tu perfil mejora cuando pagas a tiempo y cuidas el inmueble.')}
    <section class="rep">
      <div class="rep-n n-${r.nivel.toLowerCase()}">${icono('award')}<b>${r.nota}</b><span>Nivel ${r.nivel}</span></div>
      <div class="rep-p">
        ${r.partes.map(([t, v, p]) => h`<div><span>${t}<small> pesa ${p}%</small></span><div class="avance"><i style="width:${v}%"></i></div></div>`)}
      </div>
    </section>
    <p class="nota">
      Los propietarios ven este resumen solo cuando envías una solicitud. ${r.historia === 0 ? 'Sin historial, el pago puntual parte en 70 para no castigar a quien recién empieza.' : ''}
    </p>
    <section>
      <div class="tit"><h2>Premios</h2><b class="ptos">${numero(r.puntos)} puntos</b></div>
      <div class="premios">
        ${PREMIOS.map((p) => h`
          <div class="premio">
            ${icono('gift')}
            <b>${p.nombre}</b>
            <p>${p.detalle}</p>
            ${boton('canjear', `${numero(p.puntos)} puntos`, r.puntos >= p.puntos ? 'pri' : 'sec', { id: p.id })}
          </div>
        `)}
      </div>
    </section>
    ${Object.values(estado.canjes)
    .filter((x) => x.inq === ui.usuario)
    .map(
      (x) =>
        h`
      <div class="linea">
        <div><b>${x.nombre}</b><small>Canjeado el ${fecha(x.fecha)}</small></div>
        ${chip(x.usado ? 'Entregado' : 'Por entregar', x.usado ? 'ok' : 'esp')}
      </div>
    `,
    )}
  `;
};
