// Lo mínimo para dibujar pantallas sin framework: selectores y plantillas seguras.
import { ICONOS } from './iconos.js';

export const $ = (selector, raiz = document) => raiz.querySelector(selector);
export const $$ = (selector, raiz = document) => [...raiz.querySelectorAll(selector)];

/** Copia el título de cada columna a sus celdas: en celular la tabla se muestra como tarjetas. */
export function etiquetarTablas(raiz) {
  for (const tabla of $$('table', raiz)) {
    const titulos = $$('th', tabla).map((x) => x.textContent.trim());
    for (const fila of $$('tbody tr', tabla)) [...fila.cells].forEach((celda, i) => (celda.dataset.t = titulos[i] || ''));
  }
}

const ESPECIALES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapar = (valor) => String(valor ?? '').replace(/[&<>"']/g, (c) => ESPECIALES[c]);

/** HTML ya seguro. Solo lo crean h`` y crudo(). */
export class HTML {
  constructor(s) {
    this.s = s;
  }
  toString() {
    return this.s;
  }
}
/** Marca un texto como HTML seguro. Úsalo solo con texto escrito en el código o ya escapado. */
export const crudo = (s) => new HTML(s);

const aTexto = (x) => {
  if (x == null || x === false || x === true) return ''; // permite ${condicion && h`...`}
  if (Array.isArray(x)) return x.map(aTexto).join('');
  return x instanceof HTML ? x.s : escapar(x);
};

/**
 * Plantilla HTML con escape automático: todo valor se trata como texto, salvo que venga de h`` o icono().
 * Los saltos de línea con sangría del código se descartan, como en JSX.
 */
export function h(partes, ...valores) {
  let salida = '';
  partes.forEach((parte, i) => {
    salida += parte.replace(/\s*\n\s*/g, '');
    if (i < valores.length) salida += aTexto(valores[i]);
  });
  return new HTML(salida);
}

export const icono = (nombre, clase = '') => crudo(`<svg class="i ${clase}" viewBox="0 0 24 24" aria-hidden="true">${ICONOS[nombre] || ''}</svg>`);
