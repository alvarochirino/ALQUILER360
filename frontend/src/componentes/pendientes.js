import { h, icono } from '../nucleo/dom.js';

/** Una tarea por hacer. p viene de compartido/tareas.js. */
export const filaPendiente = (p) => h`
  <a class="linea ${p.u ? 'urge' : ''}" href="#${p.r}">${icono(p.i)}<div><b>${p.t}</b><small>${p.s}</small></div>${icono('chevron-right')}</a>
`;
