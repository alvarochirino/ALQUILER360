// Ventana emergente y aviso breve inferior.
import { $, h, icono } from '../nucleo/dom.js';

const DURACION_AVISO = 4200;
let reloj;

/** Mensaje breve en la parte de abajo. */
export function aviso(texto) {
  const caja = $('#aviso');
  caja.textContent = texto;
  caja.classList.add('on');
  clearTimeout(reloj);
  reloj = setTimeout(() => caja.classList.remove('on'), DURACION_AVISO);
}

/** Abre la ventana. clase: "alto" (filtros) o "grande" (fotos). */
export function abrirDialogo(titulo, cuerpo, clase = '') {
  const d = $('#dlg');
  d.className = clase;
  d.innerHTML = String(h`
    <div class="d-cab"><h2>${titulo}</h2><button type="button" data-a="cerrar" aria-label="Cerrar">${icono('x')}</button></div>
    <div class="d-cu">${cuerpo}</div>
  `);
  if (!d.open) d.showModal();
}
export const cerrarDialogo = () => {
  const d = $('#dlg');
  if (d.open) d.close();
};
