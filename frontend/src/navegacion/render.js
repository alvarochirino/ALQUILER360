import { enlace, vacio } from '../componentes/basicos.js';
import { esDemo, ui } from '../estado/interfaz.js';
import { $, $$, etiquetarTablas } from '../nucleo/dom.js';
import { iluminar } from '../nucleo/luz.js';
import { barraGuia } from '../pantallas/demo/manual.js';
import { PANTALLAS, SOLO_DEMO } from '../pantallas/index.js';
import { marco } from './menu.js';
import { ruta } from './rutas.js';

const DURACION_FOCO = 6000; // ms que se resalta el botón indicado por el manual
let ultima = '';

const existe = (v) => Object.hasOwn(PANTALLAS, v) && (esDemo() || !SOLO_DEMO.has(v));

/** Dibuja la pantalla de la dirección actual y conserva la posición si no cambió. */
export function render() {
  const { v, id } = ruta();
  const clave = `${v}-${id}`;
  const altura = scrollY;
  const nueva = clave !== ultima;
  if (nueva) {
    ui.foto = 0;
    if (v !== 'editar') ui.borrador = null;
  }
  $$('#vista .mapa.chico').forEach((n) => n._mapa?.remove());

  const nombre = existe(v) ? v : 'inicio';
  const pantalla = PANTALLAS[nombre];
  let html;
  try {
    html = pantalla.vista(id);
  } catch (error) {
    console.error(error);
    html = vacio(
      'triangle-alert',
      'No pudimos mostrar esta pantalla',
      'Vuelve al inicio e intenta otra vez.',
      enlace('inicio', 'Ir al inicio', 'sec'),
    );
  }
  const vista = $('#vista');
  vista.className = 'v-' + nombre;
  vista.innerHTML = String(nombre === 'manual' ? '' : barraGuia()) + String(html);
  etiquetarTablas(vista);
  iluminar(vista);
  marco(v);
  ultima = clave;

  // Lo que necesita la pantalla ya dibujada: mapas, animaciones o datos aparte
  try {
    Promise.resolve(pantalla.alMontar?.(id)).catch(console.error);
  } catch (error) {
    console.error(error);
  }

  scrollTo(0, nueva ? 0 : altura);
  if (ui.foco && nombre !== 'manual') resaltar(vista);
  if (nombre === 'chat') $('.hilo')?.scrollTo(0, 1e6);
}

function resaltar(vista) {
  const boton = $$(ui.foco, vista).find((n) => n.offsetParent);
  ui.foco = '';
  if (!boton) return;
  boton.classList.add('foco');
  boton.scrollIntoView({ block: 'center', behavior: 'instant' });
  setTimeout(() => boton.classList.remove('foco'), DURACION_FOCO);
}
