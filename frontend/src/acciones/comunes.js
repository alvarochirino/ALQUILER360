// Ayudas para las acciones.
import { abrirDialogo, aviso, cerrarDialogo } from '../componentes/dialogo.js';
import { render } from '../navegacion/render.js';
import { h } from '../nucleo/dom.js';

/** Cierra la ventana, redibuja la pantalla y avisa el resultado. */
export function hecho(texto) {
  cerrarDialogo();
  render();
  aviso(texto);
}

export async function copiar(texto, confirmacion) {
  try {
    await navigator.clipboard.writeText(texto);
    aviso(confirmacion);
  } catch {
    abrirDialogo('Copia este texto', h`<textarea rows="12" readonly>${texto}</textarea>`);
  }
}

/** Valor de un campo del formulario, sin espacios sobrantes. */
export const valor = (formulario, nombre) => (formulario.elements[nombre]?.value ?? '').trim();
/** Número de un campo, nunca negativo. */
export const cantidad = (formulario, nombre) => Math.max(0, +valor(formulario, nombre) || 0);
