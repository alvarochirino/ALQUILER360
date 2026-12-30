import { CONDICIONES, ESTADO_CON_DANO, ESTADO_FALTA } from './catalogos.js';

/**
 * Lo que se revisa en un acta: el inventario, o el estado físico si el inmueble no está amoblado.
 */
export function objetosDelActa(inmueble) {
  if (inmueble.inventario.length) return inmueble.inventario;
  return Object.entries(CONDICIONES).map(([id, nombre]) => ({
    id,
    amb: 'Inmueble',
    obj: nombre,
    cant: 1,
    estado: Math.max(0, Math.min(2, 5 - inmueble.cond[id])),
    valor: 0,
  }));
}

/** Descuento por un objeto: un faltante vale el 100% y un daño nuevo el 40% del valor de reposición. */
export function descuentoPorDano(objeto, actaIngreso, actaSalida) {
  const salida = actaSalida?.items?.[objeto.id];
  if (!salida) return 0;
  const valor = objeto.valor * objeto.cant;
  if (salida.estado === ESTADO_FALTA) return valor;
  const estadoInicial = actaIngreso?.items?.[objeto.id]?.estado ?? objeto.estado;
  return salida.estado === ESTADO_CON_DANO && estadoInicial < ESTADO_CON_DANO ? valor * 0.4 : 0;
}

/** Total a descontar de la garantía al cerrar el contrato. */
export const descuentoTotal = (objetos, actaIngreso, actaSalida) =>
  objetos.reduce((suma, o) => suma + descuentoPorDano(o, actaIngreso, actaSalida), 0);
