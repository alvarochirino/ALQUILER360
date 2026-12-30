// Formato de números y fechas para Bolivia: "Bs 4.800", "7,5%", "29 dic 2026".
import { deISO } from './fechas.js';

export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** 1234.5 -> "1.234,5" */
export function numero(n, decimales = 0) {
  const [entero, resto] = Math.abs(n || 0).toFixed(decimales).split('.');
  return (n < 0 ? '-' : '') + entero.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (resto ? ',' + resto : '');
}
export const bs = (n) => 'Bs\u00a0' + numero(Math.round(n || 0));
export const porcentaje = (n) => numero(n, n % 1 ? 1 : 0) + '%';

/** "29 dic 2026" */
export function fecha(texto) {
  if (!texto) return '';
  const d = deISO(texto);
  return `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`;
}
/** "diciembre 2026" */
export function mes(texto) {
  const d = deISO(texto);
  return `${MESES[d.getMonth()]} ${d.getFullYear()}`;
}
