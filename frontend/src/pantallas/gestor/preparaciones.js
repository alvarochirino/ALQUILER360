// Inmuebles por dejar listos
import { fecha } from '@alquiler360/compartido/formato.js';
import { boton, cabecera, chip, vacio } from '../../componentes/basicos.js';
import { ESTADOS_PREPARACION } from '../../componentes/estados.js';
import { pideRol } from '../../componentes/permisos.js';
import { administra, esMio, misInmuebles, nombreInmueble, porPreparar } from '../../estado/consultas.js';
import { estado } from '../../estado/estado.js';
import { rol } from '../../estado/interfaz.js';
import { h, icono } from '../../nucleo/dom.js';

const linea = (l) => h`
  <a class="linea" href="#preparacion-${l.id}">
    <div>
      <b>${nombreInmueble(l.inm)}</b>
      <small>${l.estado === 'lista' ? `Lista el ${fecha(l.terminada)}` : `Desde el ${fecha(l.fecha)}, ${l.tareas.filter((t) => t.hecha).length} de ${l.tareas.length} tareas`}</small>
    </div>
    ${chip(...ESTADOS_PREPARACION[l.estado])}
    ${icono('chevron-right')}
  </a>
`;

export const vista = () => {
  if (!administra() && rol() !== 'admin') return pideRol('gestor');
  const l = Object.values(estado.preparaciones).filter((x) => rol() === 'admin' || esMio(x.inm)).reverse();
  const abiertas = l.filter((x) => x.estado !== 'lista');
  const listas = l.filter((x) => x.estado === 'lista');
  const disponibles = administra() ? misInmuebles().filter(porPreparar) : [];
  return h`
    ${cabecera('Preparar inmuebles', 'Limpieza, revisión y material higiénico repuesto antes de recibir a la siguiente persona.')}
    ${abiertas.length ? h`<section><h2>Por terminar</h2><div>${abiertas.map(linea)}</div></section>` : vacio('sparkles', 'Todo está listo', 'Cuando salga un huésped o un inquilino, la tarea aparece aquí.')}
    ${disponibles.length > 0 && h`
      <section>
        <h2>Preparar antes de una entrada</h2>
        <p class="gris">Úsalo si el inmueble necesita otra revisión, aunque nadie haya salido.</p>
        <div>
          ${disponibles.map((p) => h`<div class="linea"><div><b>${p.titulo}</b><small>${p.zona}</small></div>${boton('preparar', 'Empezar', 'sec', { id: p.id })}</div>`)}
        </div>
      </section>
    `}
    ${listas.length > 0 && h`<section><h2>Terminadas</h2><div>${listas.map(linea)}</div></section>`}
  `;
};
