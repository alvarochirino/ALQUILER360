// Piezas básicas que usan todas las pantallas
import { crudo, escapar, h, icono } from '../nucleo/dom.js';

/** Botón con acción. `a` es el nombre de la acción en src/acciones y `d` sus datos (data-*). */
export const boton = (a, txt, c = '', d = {}, i = '') =>
  crudo(
    `<button type="button" class="b ${c}" data-a="${a}" ${Object.entries(d)
      .map(([k, v]) => `data-${k}="${escapar(v)}"`)
      .join(' ')}>${i ? icono(i) : ''}<span>${escapar(txt)}</span></button>`,
  );

/** Enlace con aspecto de botón a otra pantalla. */
export const enlace = (r, txt, c = '', i = '') =>
  crudo(`<a class="b ${c}" href="#${escapar(r)}">${i ? icono(i) : ''}<span>${escapar(txt)}</span></a>`);

/** Etiqueta de color. c: ok, esp (en espera), mal, neu, opc. */
export const chip = (t, c = '') => h`<span class="chip ${c}">${t}</span>`;

/** Círculo con las iniciales. */
export const avatar = (n) =>
  h`
    <span class="av" aria-hidden="true">
      ${String(n || '?')
    .split(' ')
    .map((x) => x[0])
    .slice(0, 2)
    .join('')}
    </span>
  `;

/** Mensaje cuando no hay nada que mostrar: ícono, título, detalle y botón. */
export const vacio = (i, t, d, b) => h`<div class="vacio">${icono(i)}<b>${t}</b><p>${d}</p>${b}</div>`;

/** Línea "concepto ... valor". */
export const fila = (a, b, c = '') => h`<div class="fila ${c}"><span>${a}</span><b>${b}</b></div>`;

/** Encabezado de pantalla: título, subtítulo, contenido a la derecha y ruta para volver. */
export const cabecera = (t, sub, der, atras) =>
  h`
    <header class="cab">
      ${atras && h`<a class="volver" href="#${atras}" aria-label="Volver">${icono('chevron-left')}</a>`}
      <div><h1>${t}</h1>${sub && h`<p>${sub}</p>`}</div>
      ${der && h`<div class="der">${der}</div>`}
    </header>
  `;

/** Indicador grande. */
export const kpi = (t, v, d, c = '') => h`<div class="kpi ${c}"><span>${t}</span><b>${v}</b>${d && h`<small>${d}</small>`}</div>`;
