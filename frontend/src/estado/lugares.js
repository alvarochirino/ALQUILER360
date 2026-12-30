// Lugares reales de Santa Cruz para las "ventajas de la ubicación" (public/mapa/lugares.json).
import { masCercanos } from '@alquiler360/compartido/lugares.js';

export { CATLUG, distancia, km } from '@alquiler360/compartido/lugares.js';

/** [nombre, categoría, longitud, latitud] */
export let LUGARES = [];
export async function cargarLugares() {
  try {
    LUGARES = await fetch('mapa/lugares.json').then((r) => r.json());
  } catch {
    LUGARES = [];
  }
}
export const cercanos = (punto) => masCercanos(punto, LUGARES);
