// Reportes de mantenimiento
import { cabecera, vacio } from '../../componentes/basicos.js';
import { pideRol } from '../../componentes/permisos.js';
import { tarjetaTicket } from '../../componentes/ticket.js';
import { misContratos } from '../../estado/consultas.js';
import { estado } from '../../estado/estado.js';
import { rol } from '../../estado/interfaz.js';
import { h } from '../../nucleo/dom.js';

export const vista = () => {
  if (rol() === 'visita') return pideRol('propietario');
  const ids = new Set(misContratos().map((c) => c.id));
  const l = Object.values(estado.tickets)
    .filter((t) => ids.has(t.con))
    .sort((a, b) => (a.estado === 'resuelto') - (b.estado === 'resuelto') || b.fecha.localeCompare(a.fecha));
  return h`
    ${cabecera('Mantenimiento', `${l.filter((t) => t.estado !== 'resuelto').length} reportes en curso`)}
    <div class="tics">${l.map(tarjetaTicket)}</div>
    ${!l.length && vacio('wrench', 'Sin reportes', 'Los inquilinos los crean desde su alquiler.')}
  `;
};
