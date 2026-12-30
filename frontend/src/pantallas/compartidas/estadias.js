// Reservas por días: las ven el propietario, su gestor y Administración. El inquilino las tiene en "Mis alquileres".
import { cabecera, enlace, vacio } from '../../componentes/basicos.js';
import { filaEstadia } from '../../componentes/estadia.js';
import { pideRol } from '../../componentes/permisos.js';
import { misEstadias } from '../../estado/consultas.js';
import { hoy } from '../../estado/estado.js';
import { rol } from '../../estado/interfaz.js';
import { h } from '../../nucleo/dom.js';

export const vista = () => {
  if (rol() === 'visita') return pideRol('inquilino');
  const l = misEstadias().sort((a, b) => a.entrada.localeCompare(b.entrada));
  const grupos = [
    ['Por responder', (e) => e.estado === 'pedida' && e.entrada >= hoy()],
    ['En curso', (e) => e.estado === 'encurso'],
    ['Próximas', (e) => ['confirmar', 'pagada'].includes(e.estado) || (e.estado === 'aceptada' && e.vence >= hoy())],
  ];
  const usadas = new Set();
  const secciones = grupos.map(([titulo, f]) => [titulo, l.filter((e) => f(e) && usadas.add(e.id))]);
  secciones.push(['Anteriores', l.filter((e) => !usadas.has(e.id)).reverse()]);
  return h`
    ${cabecera('Reservas por días', 'Desde que alguien pide las fechas hasta que se devuelve el depósito.')}
    ${secciones.map(([titulo, lista]) => lista.length > 0 && h`<section><h2>${titulo}</h2><div>${lista.map(filaEstadia)}</div></section>`)}
    ${!l.length && vacio('calendar', 'Sin reservas', 'Llegan cuando un inmueble se ofrece por días o semanas.', rol() === 'inquilino' ? enlace('explorar', 'Explorar', 'pri') : enlace('inmuebles', 'Ver inmuebles', 'sec'))}
  `;
};
