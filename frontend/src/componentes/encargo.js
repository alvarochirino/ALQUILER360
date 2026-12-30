import { boton } from './basicos.js';
import { estado } from '../estado/estado.js';
import { rol, ui } from '../estado/interfaz.js';
import { h } from '../nucleo/dom.js';

/** Botones de un encargo según quién lo mira. */
export function botonesEncargo(e) {
  const gestor = e.gestor === ui.usuario;
  if (rol() === 'admin') return ['propuesto', 'activo'].includes(e.estado) && boton('porcentajes', 'Cambiar porcentajes', 'pri', { id: e.id }, 'percent');
  const parte = gestor || estado.inmuebles[e.inm]?.dueno === ui.usuario;
  if (!parte) return '';
  if (e.estado === 'propuesto')
    return gestor
      ? h`${boton('encargook', 'Aceptar encargo', 'pri', { id: e.id, r: 1 })}${boton('encargook', 'No aceptar', 'sec', { id: e.id, r: 0 })}`
      : h`${boton('porcentajes', 'Cambiar porcentajes', 'sec', { id: e.id })}${boton('encargofin', 'Retirar propuesta', 'txt', { id: e.id })}`;
  return e.estado === 'activo' && boton('encargofin', 'Terminar encargo', 'txt', { id: e.id });
}
