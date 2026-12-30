import { CANAL_GARANTIA } from './catalogos.js';
import { difDias } from './fechas.js';

const PESOS = { puntualidad: 50, cuidado: 20, trato: 10, antiguedad: 10, identidad: 10 };
const PUNTUALIDAD_SIN_HISTORIAL = 70; // para no castigar a quien recién empieza

const nivelDe = (nota, tieneHistorial) => {
  if (!tieneHistorial) return 'Nuevo';
  if (nota >= 90) return 'Platino';
  if (nota >= 80) return 'Oro';
  if (nota >= 65) return 'Plata';
  return 'Bronce';
};

/**
 * Nota, nivel y puntos de un inquilino. Se calcula siempre con hechos registrados;
 * no usa edad, origen ni familia.
 * @param cobros todos los cobros (ya calculados) de los contratos del inquilino
 */
export function calcularReputacion({ usuario, contratos, cobros, canjes, tarifas, hoy }) {
  const conHistoria = cobros.filter((x) => x.estado === 'pagado' || x.atraso > 0);
  const puntuales = conHistoria.filter((x) => x.atraso <= 1).length;
  const puntualidad = conHistoria.length ? (puntuales / conHistoria.length) * 100 : PUNTUALIDAD_SIN_HISTORIAL;
  const antiguedad = Math.min(100, difDias(usuario.desde, hoy) / 3.65); // un año completa el 100

  const partes = [
    ['Pago puntual', puntualidad, PESOS.puntualidad],
    ['Cuidado del inmueble', usuario.cuidado, PESOS.cuidado],
    ['Trato y respuesta', usuario.trato, PESOS.trato],
    ['Antigüedad', antiguedad, PESOS.antiguedad],
    ['Identidad verificada', usuario.verif ? 100 : 0, PESOS.identidad],
  ];
  const nota = Math.round(partes.reduce((suma, [, valor, peso]) => suma + (valor * peso) / 100, 0));

  // Un pago con acuerdo cuida la nota, pero no gana puntos: el vencimiento original ya había pasado
  const pagosATiempo = conHistoria.filter((x) => x.estado === 'pagado' && x.atraso <= 0 && !x.acuerdo && x.canal !== CANAL_GARANTIA).length;
  const actasAceptadas = contratos.filter((c) => c.actaIn?.inq).length;
  const ganados = pagosATiempo * tarifas.puntosPago + actasAceptadas * tarifas.puntosActa;
  const gastados = canjes.reduce((suma, x) => suma + x.puntos, 0);

  return { nota, nivel: nivelDe(nota, conHistoria.length > 0), partes, puntos: ganados - gastados, historia: conHistoria.length };
}
