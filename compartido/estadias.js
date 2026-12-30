// Estadías por día o semana: precio, reparto, disponibilidad y cancelación.
import { TARIFAS_BASE } from './catalogos.js';
import { difDias, sumaDias } from './fechas.js';

const centavos = (n) => Math.round(n * 100) / 100;
export const DIAS_PARA_PAGAR_ESTADIA = 1; // aceptada la reserva, la fecha se guarda hasta el día siguiente
export const NOCHES_MAXIMO = 90; // más tiempo es un contrato por meses
export const DIAS_MAXIMO_RESERVA = 365;

export const porDias = (inmueble) => inmueble.mods.includes('dia');
/** Modalidades que generan contrato mensual. */
export const modsMensuales = (inmueble) => inmueble.mods.filter((m) => m !== 'dia');

/** Precio de una estadía: semanas completas más noches sueltas, que nunca cuestan más que otra semana. */
export function precioEstadia(inmueble, entrada, salida) {
  const noches = difDias(entrada, salida);
  const semana = inmueble.precioSemana || inmueble.precioDia * 7;
  const semanas = Math.floor(noches / 7);
  const sueltas = noches % 7;
  return { noches, semanas, sueltas, alquiler: centavos(semanas * semana + Math.min(sueltas * inmueble.precioDia, semana)) };
}

/** Lo que paga el inquilino y lo que recibe cada parte. Sin gestor, comision y preparacion son 0. */
export function costosEstadia(alquiler, deposito, tarifas, encargo) {
  const parte = (tasa) => centavos((alquiler * (tasa || 0)) / 100);
  const servicio = parte(tarifas.servicio);
  const plataforma = centavos(parte(tarifas.comision) + parte(tarifas.canal));
  const gestor = parte(encargo?.comision);
  const preparacion = parte(encargo?.preparacion);
  return {
    alquiler,
    servicio,
    deposito,
    total: centavos(alquiler + servicio + deposito),
    plataforma,
    gestor,
    preparacion,
    neto: centavos(alquiler - plataforma - gestor - preparacion),
  };
}

/** La fecha está tomada: pagada, en uso o aceptada y todavía dentro del plazo para pagar. */
export const ocupa = (estadia, hoy) => ['confirmar', 'pagada', 'encurso'].includes(estadia.estado) || (estadia.estado === 'aceptada' && estadia.vence >= hoy);
/** El día de salida de una estadía puede ser el de entrada de otra. */
export const seCruzan = (a, b) => a.entrada < b.salida && b.entrada < a.salida;
export const libre = (ocupado, entrada, salida) => !ocupado.some(([e, s]) => seCruzan({ entrada, salida }, { entrada: e, salida: s }));

// ---------- Cancelación
export const nochesTexto = (n) => `${n} ${n === 1 ? 'noche' : 'noches'}`;
/** La política del inmueble o, si no tiene una propia, la general. */
export const cancelacionDe = (inmueble, tarifas) => ({ dias: inmueble.cancelDias ?? tarifas.cancelDias, noches: inmueble.cancelNoches ?? tarifas.cancelNoches });
/** La que se aceptó al reservar: queda congelada aunque después cambie la del inmueble. */
export const cancelacionAcordada = (estadia) => ({ dias: estadia.t?.cancelDias ?? TARIFAS_BASE.cancelDias, noches: estadia.t?.cancelNoches ?? TARIFAS_BASE.cancelNoches });
const retiene = (n) => (n === 1 ? 'se retiene la primera noche' : `se retienen ${n} noches`);
export function textoPolitica({ dias, noches }) {
  if (!noches) return 'Cancelación gratis en cualquier momento antes de la entrada.';
  if (!dias) return `Cancelación gratis hasta el día de la entrada. Si no llegas, ${retiene(noches)}.`;
  return `Cancelación gratis hasta ${dias === 1 ? 'un día' : `${dias} días`} antes de la entrada. Después, ${retiene(noches)}.`;
}

/** Cuánto se devuelve si se cancela una estadía ya pagada. Si cancela el propietario o gestor, todo. */
export function devolucionPorCancelar(estadia, hoy, porInquilino) {
  const pagado = centavos(estadia.alquiler + estadia.servicio + estadia.deposito);
  const { dias, noches } = cancelacionAcordada(estadia);
  if (!porInquilino || !noches || sumaDias(hoy, dias) <= estadia.entrada) return pagado;
  const total = difDias(estadia.entrada, estadia.salida);
  return centavos(pagado - ((estadia.alquiler + estadia.servicio) / total) * Math.min(noches, total));
}
