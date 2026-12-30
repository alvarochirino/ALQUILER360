// Más opciones (menú del celular)
import { boton, cabecera, enlace } from '../../componentes/basicos.js';
import { enDemo, esDemo, rol, yo } from '../../estado/interfaz.js';
import { NAV, textoModo } from '../../navegacion/menu.js';
import { h } from '../../nucleo/dom.js';
import { temaElegido } from '../../nucleo/tema.js';

const TEMAS = [
  ['', 'Automático'],
  ['light', 'Claro'],
  ['dark', 'Oscuro'],
];

export const vista = () => {
  const u = yo();
  return h`
    ${cabecera('Más opciones', u ? u.nombre : enDemo('Sin perfil', 'Visitante'))}
    <div class="menu">
      ${boton('perfiles', enDemo('Cambiar de perfil', yo() ? 'Mi cuenta' : 'Entrar o crear cuenta'), 'sec', {}, 'users')}
      ${u && enlace('avisos', 'Avisos', 'sec', 'bell')}
      ${rol() === 'inquilino' && enlace('puntos', 'Puntos y premios', 'sec', 'trophy')}
      ${NAV[rol()].map(([r, t, i]) => enlace(r, t, 'sec', i))}
      ${esDemo() && h`
        ${enlace('manual', 'Manual dinámico', 'sec', 'book-open')}
        ${enlace('datos', 'Base de datos', 'sec', 'database')}
        ${enlace('pruebas', 'Guía de pruebas', 'sec', 'list-checks')}
      `}
      ${enlace('inicio', 'Portada', 'sec', 'house')}
    </div>
    <section class="panel">
      <h2>Apariencia</h2>
      <div class="seg">
        ${TEMAS.map(([t, texto]) => h`<button type="button" data-a="tema" data-t="${t}" aria-pressed="${String(temaElegido() === t)}">${texto}</button>`)}
      </div>
    </section>
    <p class="nota">${textoModo()}</p>
  `;
};
