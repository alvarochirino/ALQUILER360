// Salida de un contrato mensual: preaviso de 30 días y último mes cobrado por días.
import { finDePlazo } from './cobros.js';
import { sumaDias } from './fechas.js';

export const DIAS_PREAVISO = 30;
export const DIAS_MAXIMO_SALIDA = 90; // con cuánta anticipación se puede programar
export const DIAS_DEVOLUCION = 15; // plazo para devolver la garantía

const mayor = (a, b) => (a > b ? a : b);
const menor = (a, b) => (a < b ? a : b);

/** Primera fecha que puede elegir cada parte. El propietario respeta el preaviso o el fin del plazo. */
export function primeraSalida(contrato, hoy, porInquilino) {
  if (porInquilino) return hoy;
  const conAviso = sumaDias(hoy, DIAS_PREAVISO);
  const plazo = finDePlazo(contrato);
  return plazo > hoy ? menor(conAviso, plazo) : conAviso;
}

/**
 * Último día que se cobra. Quien se va sin avisar paga hasta completar 30 días desde el aviso,
 * pero nunca más allá del plazo pactado. Si lo pide el propietario, solo los días ocupados.
 */
export function cobroHasta(contrato, { fecha, aviso, porInquilino }) {
  if (!porInquilino) return fecha;
  const plazo = finDePlazo(contrato);
  const preaviso = sumaDias(aviso, DIAS_PREAVISO);
  return mayor(fecha, plazo > aviso ? menor(preaviso, sumaDias(plazo, -1)) : preaviso);
}
