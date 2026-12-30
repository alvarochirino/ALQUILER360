import { rateLimit } from 'express-rate-limit';

const MINUTO = 60_000;
const limite = (minutos, cantidad, error, extra = {}) => rateLimit({ windowMs: minutos * MINUTO, limit: cantidad, standardHeaders: true, legacyHeaders: false, message: { error }, ...extra });

/** Intentos por dirección de red, contra abusos y adivinación de claves. */
// Solo cuentan los intentos fallidos: muchas personas comparten la dirección de una misma red móvil
export const limiteAcceso = limite(15, 20, 'Demasiados intentos. Espera unos minutos y vuelve a probar.', { skipSuccessfulRequests: true });
export const limiteRegistro = limite(60, 20, 'Se crearon muchas cuentas desde tu red. Intenta más tarde.');
export const limiteInteresados = limite(60, 20, 'Recibimos muchos registros desde tu red. Intenta más tarde.');
export const limiteFotos = limite(60, 120, 'Subiste muchas fotos seguidas. Intenta más tarde.');
export const limiteAcciones = limite(1, 240, 'Demasiadas acciones seguidas. Espera un momento.');
