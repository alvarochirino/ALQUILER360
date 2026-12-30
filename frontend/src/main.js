import './estilos/index.css';
import { enlace, vacio } from './componentes/basicos.js';
import { cargarEstado, sesion, vigilarCambios } from './estado/estado.js';
import { ui } from './estado/interfaz.js';
import { cargarLugares } from './estado/lugares.js';
import { conectarEventos } from './eventos.js';
import { render } from './navegacion/render.js';
import { $ } from './nucleo/dom.js';
import { conectarLuz } from './nucleo/luz.js';
import { vigilarTema } from './nucleo/tema.js';

vigilarTema();
conectarLuz();

try {
  await Promise.all([cargarEstado(), cargarLugares()]);
  ui.usuario = sesion.yo;
  conectarEventos();
  render();
  vigilarCambios();
} catch (error) {
  console.error(error);
  $('#vista').innerHTML = String(vacio('triangle-alert', 'No pudimos cargar ALQUILER 360', error.message, enlace('inicio', 'Reintentar', 'sec')));
  $('#vista a').addEventListener('click', () => location.reload());
}
