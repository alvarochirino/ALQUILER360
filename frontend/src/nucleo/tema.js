// Tema claro u oscuro. Sin elección, sigue el del dispositivo.
import { local } from './almacen-local.js';

const sistema = matchMedia('(prefers-color-scheme: dark)');
const FONDO = { light: '#e9eff0', dark: '#0f1d22' }; // --bg, para la barra del navegador

/** '' (automático), 'light' o 'dark' */
export const temaElegido = () => local.get('tema', '');
export const temaActual = () => temaElegido() || (sistema.matches ? 'dark' : 'light');

function aplicar() {
  const elegido = temaElegido();
  if (elegido) document.documentElement.dataset.theme = elegido;
  else delete document.documentElement.dataset.theme;
  document.querySelector('meta[name="theme-color"]').content = FONDO[temaActual()];
  dispatchEvent(new Event('cambio-tema'));
}
export function elegirTema(tema) {
  local.set('tema', tema);
  aplicar();
}
export function vigilarTema() {
  sistema.addEventListener('change', aplicar);
  aplicar();
}
