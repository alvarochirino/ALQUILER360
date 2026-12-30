// Los textos de cada estado están en compartido/estados.js; aquí, lo propio de la web
import { CANAL_GARANTIA, MODALIDADES } from '@alquiler360/compartido/catalogos.js';
import { chip } from './basicos.js';

export * from '@alquiler360/compartido/estados.js';

/** Canales de pago: [texto, ícono] */
export const CANALES = {
  qr: ['QR', 'qr-code'],
  transferencia: ['Transferencia', 'landmark'],
  tarjeta: ['Tarjeta', 'credit-card'],
  efectivo: ['Efectivo en punto', 'banknote'],
};

export const nombreCanal = (canal) => (canal === CANAL_GARANTIA ? 'Descontado de la garantía' : CANALES[canal]?.[0]);

export const etiquetaModalidad = (c) => (c.modalidad === 'opcion' ? chip('Opción a compra', 'opc') : chip(MODALIDADES[c.modalidad]));
