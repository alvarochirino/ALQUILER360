// Fechas de calendario como texto "AAAA-MM-DD", sin hora ni zona horaria.

export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const deISO = (texto) => {
  const [anio, mes, dia] = String(texto).split('-').map(Number);
  return new Date(anio, mes - 1, dia);
};

export function sumaDias(texto, dias) {
  const d = deISO(texto);
  d.setDate(d.getDate() + dias);
  return iso(d);
}

/** Suma meses y, si el día no existe en el mes de destino, usa el último (31 ene + 1 mes = 28 feb). */
export function sumaMeses(texto, meses) {
  const d = deISO(texto);
  const dia = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + meses);
  d.setDate(Math.min(dia, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  return iso(d);
}

export const difDias = (desde, hasta) => Math.round((deISO(hasta) - deISO(desde)) / 864e5);

/** Fecha de hoy en Bolivia, sin importar dónde corra el servidor. */
export const hoyEnBolivia = (ahora = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/La_Paz' }).format(ahora);
/** Hora actual en Bolivia, "HH:MM". */
export const horaEnBolivia = (ahora = new Date()) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'America/La_Paz', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(ahora);
