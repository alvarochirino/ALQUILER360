// Distancias y categorías de los lugares cercanos a un inmueble.
import { numero } from './formato.js';

/** Categorías: [ícono, texto] */
export const CATLUG = {
  universidad: ['graduation-cap', 'Universidad'],
  colegio: ['school', 'Colegio'],
  salud: ['cross', 'Salud'],
  supermercado: ['shopping-cart', 'Supermercado'],
  farmacia: ['pill', 'Farmacia'],
  comercio: ['store', 'Comercio'],
  parque: ['trees', 'Parque o plaza'],
  transporte: ['bus', 'Transporte'],
};

/** Kilómetros en línea recta entre dos puntos cercanos. */
export function km(lat1, lng1, lat2, lng2) {
  const radianes = Math.PI / 180;
  const x = (lng2 - lng1) * radianes * Math.cos(((lat1 + lat2) / 2) * radianes);
  const y = (lat2 - lat1) * radianes;
  return Math.hypot(x, y) * 6371;
}
/** 0.42 -> "400 m"; 2.3 -> "2,3 km" */
export const distancia = (k) => (k < 1 ? `${Math.max(50, Math.round(k * 20) * 50)} m` : `${numero(k, 1)} km`);

/**
 * El lugar más cercano de cada categoría, ordenado por distancia.
 * @param lugares [[nombre, categoría, longitud, latitud]]
 */
export function masCercanos(punto, lugares) {
  const mejores = {};
  for (const [n, c, x, y] of lugares) {
    const d = km(punto.lat, punto.lng, y, x);
    if (!mejores[c] || d < mejores[c].d) mejores[c] = { n, c, x, y, d };
  }
  return Object.values(mejores).sort((a, b) => a.d - b.d);
}
