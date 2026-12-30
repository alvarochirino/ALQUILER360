import { TIPOS, esComercial } from '@alquiler360/compartido/catalogos.js';
import { porDias } from '@alquiler360/compartido/estadias.js';
import { bs, numero } from '@alquiler360/compartido/formato.js';
import { chip } from './basicos.js';
import { precioVisto } from '../estado/consultas.js';
import { ui } from '../estado/interfaz.js';
import { cercanos, distancia } from '../estado/lugares.js';
import { h, icono } from '../nucleo/dom.js';
import { fotoMini } from '../nucleo/fotos.js';

export const caracteristicas = (p) =>
  h`
    ${!esComercial(p) && h`<span>${icono('bed')}${p.dorm} dorm.</span>`}
    <span>${icono('bath')}${p.banos} ${p.banos > 1 ? 'baños' : 'baño'}</span>
    <span>${icono('maximize')}${p.m2} m²</span>
    ${p.parq > 0 && h`<span>${icono('car')}${p.parq}</span>`}
  `;

export const calificacion = (p) =>
  h`<span class="sello">${p.nota ? h`${icono('star')}${numero(p.nota, 1)}<small>${p.res} opiniones</small>` : 'Nuevo'}</span>`;

export function tarjetaInmueble(p) {
  const c = cercanos(p).find((x) => ['universidad', 'comercio', 'parque', 'supermercado'].includes(x.c));
  const v = precioVisto(p);
  const fav = ui.fav.includes(p.id);
  return h`
    <article class="tar" data-id="${p.id}">
      <a href="#ficha-${p.id}" class="tar-f"><img src="${fotoMini(p.fotos[0])}" alt="${p.titulo}" loading="lazy"></a>
      ${calificacion(p)}
      <button type="button" class="fav" data-a="fav" data-id="${p.id}" aria-pressed="${String(fav)}" aria-label="Guardar ${p.titulo}">
        ${icono('heart')}
      </button>
      <a href="#ficha-${p.id}" class="tar-t">
        <h3>${p.titulo}</h3>
        <p class="gris">${p.zona} · ${TIPOS[p.tipo]}</p>
        <div class="dat">${caracteristicas(p)}</div>
        <div class="chips">
          ${p.amob && chip('Amoblado')}
          ${porDias(p) && chip('Por días')}
          ${p.mods.includes('opcion') && chip('Opción a compra', 'opc')}
          ${p.mascotas && chip('Mascotas')}
        </div>
        ${c && h`<p class="cerca">${icono('map-pin')}A ${distancia(c.d)} de ${c.n}</p>`}
        <div class="tar-p">
          <b>${bs(v.monto)}</b>
          <small>${v.por === 'por noche' ? `por noche${p.precioSemana ? `, ${bs(p.precioSemana)} por semana` : ''}` : `total al mes, alquiler ${bs(p.canon)}`}</small>
        </div>
      </a>
    </article>
  `;
}
