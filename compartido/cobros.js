import { calcularCostos } from './costos.js';
import { descuentoTotal } from './actas.js';
import { difDias, sumaDias, sumaMeses } from './fechas.js';

const DIAS_ANTICIPACION = 12; // el cobro aparece 12 días antes de iniciar el mes
const DIAS_PARA_PAGAR = 4; // vence 4 días después de iniciar el mes
export const DIAS_ENTRE_CUOTAS = 15; // separación entre las cuotas de un acuerdo
const MESES_MAXIMO = 600; // tope de seguridad
const DIAS_AVISO_FIN = 60; // con cuánta anticipación se avisa que termina el plazo

const centavos = (n) => Math.round(n * 100) / 100;

/** Primer día en que el contrato ya no tiene plazo. */
export const finDePlazo = (contrato) => sumaMeses(contrato.inicio, contrato.meses);
/** Días que faltan para terminar el plazo si ya corresponde avisar; null si todavía falta mucho. */
export function avisoFinDePlazo(contrato, hoy) {
  if (contrato.estado !== 'activo') return null;
  const dias = difDias(hoy, finDePlazo(contrato));
  return dias <= DIAS_AVISO_FIN ? dias : null;
}

/** Recargo por atraso: corre tras los días de gracia, con tope, y se detiene si hay un acuerdo. */
export function calcularRecargo(canon, atraso, tarifas, conAcuerdo) {
  if (conAcuerdo || atraso <= tarifas.gracia) return 0;
  return Math.min((canon * tarifas.moraTope) / 100, ((canon * tarifas.moraDia) / 100) * (atraso - tarifas.gracia));
}

/**
 * Cobros mensuales de un contrato. No se guardan por adelantado: se generan mes a mes
 * y se combinan con lo ya registrado (pagos, acuerdos, gestiones) en la tabla "cobros".
 * @param registros objeto { [idCobro]: registro guardado }
 */
export function cobrosDeContrato(contrato, registros, tarifas, hoy) {
  if (!['activo', 'salida', 'cerrado'].includes(contrato.estado)) return [];
  const lista = [];
  const hasta = contrato.cobroHasta; // último día que se cobra, si ya se avisó la salida
  const limite = hasta || contrato.fin || sumaDias(hoy, DIAS_ANTICIPACION);

  for (let n = 1; n <= MESES_MAXIMO; n++) {
    const ini = sumaMeses(contrato.inicio, n - 1);
    // Vencido el plazo sin renovar ni salir, el alquiler sigue mes a mes con las mismas condiciones
    if (n > contrato.meses && ini > (hasta || (contrato.estado === 'activo' ? hoy : ''))) break;
    const id = `${contrato.id}-${n}`;
    const guardado = registros[id] || {};
    // Un mes pagado por adelantado se sigue viendo aunque el contrato termine antes
    const conPago = ['pagado', 'confirmar'].includes(guardado.estado);
    if (ini > limite && !conPago) continue;

    // Lo ya pagado conserva la tarifa del día del pago. El último mes se cobra por días.
    const finMes = sumaDias(sumaMeses(contrato.inicio, n), -1);
    const parte = hasta && ini <= hasta && hasta < finMes ? (difDias(ini, hasta) + 1) / (difDias(ini, finMes) + 1) : 1;
    const k = calcularCostos(contrato.canon, contrato.expensas, guardado.t || tarifas, parte);
    const vence = guardado.nuevaFecha || sumaDias(ini, DIAS_PARA_PAGAR);
    // El atraso se cuenta hasta que la persona pagó, no hasta que Administración lo confirmó
    const corte = { pagado: guardado.pagado, confirmar: guardado.aviso }[guardado.estado] || hoy;
    const atraso = Math.max(0, difDias(vence, corte));
    const { acuerdo } = guardado;
    // Una propuesta detiene el recargo hasta la fecha ofrecida; un acuerdo aceptado e incumplido lo reanuda
    const enPausa = acuerdo?.estado === 'propuesto' && corte <= acuerdo.fecha;
    const recargo = calcularRecargo(contrato.canon, atraso, guardado.t || tarifas, enPausa);
    const extras = (guardado.recargoAbonado || 0) + recargo - (guardado.descuento || 0);
    const total = centavos(k.totalInq + extras);
    // Pagó el mes entero y se va antes: la diferencia se devuelve al cerrar
    const recibido = guardado.abonado || (guardado.estado === 'pagado' ? calcularCostos(contrato.canon, contrato.expensas, guardado.t || tarifas).totalInq + extras : 0);
    const excedente = parte < 1 ? Math.max(0, centavos(recibido - total)) : 0;
    const saldo = guardado.estado === 'pagado' ? 0 : Math.max(0, centavos(total - (guardado.abonado || 0)));
    const cuotas = acuerdo?.estado === 'aceptado' ? Math.max(1, acuerdo.cuotas - (acuerdo.pagadas || 0)) : 1;
    // Lo que toca pagar ahora: una cuota del acuerdo o todo el saldo
    const aPagar = cuotas > 1 ? centavos((saldo - recargo) / cuotas + recargo) : saldo;
    const pendiente = (guardado.estado || 'pendiente') === 'pendiente';
    const puedeAcuerdo = pendiente && atraso > 0 && !(acuerdo?.estado === 'propuesto' && hoy <= acuerdo.fecha);

    lista.push({ estado: 'pendiente', canal: '', ...guardado, id, con: contrato.id, n, ini, vence, atraso, recargo, k, parte, total, excedente, saldo, cuotas, aPagar, puedeAcuerdo, contrato });
  }
  return lista;
}

/**
 * Cierre de un contrato. De la garantía se descuentan los daños y luego las deudas, de la más antigua
 * a la más nueva. Los meses pagados que no llegaron a empezar, y los días que sobran del último, se devuelven.
 */
export function liquidarContrato(contrato, objetos, cobros) {
  const suma = (lista, valor) => centavos(lista.reduce((a, x) => a + valor(x), 0));
  const danos = centavos(descuentoTotal(objetos, contrato.actaIn, contrato.actaOut));
  const danosCubiertos = Math.min(contrato.garantia, danos);
  let disponible = centavos(contrato.garantia - danosCubiertos);
  const aplicados = [];
  const pendientes = cobros.filter((x) => x.estado === 'pendiente');
  for (const x of pendientes) {
    const monto = Math.min(disponible, x.saldo);
    if (monto <= 0) continue;
    disponible = centavos(disponible - monto);
    aplicados.push({ cobro: x, monto, completo: monto >= x.saldo });
  }
  const deuda = suma(pendientes, (x) => x.saldo);
  const adelantados = cobros.filter((x) => x.estado === 'pagado' && contrato.fin && x.ini > (contrato.cobroHasta || contrato.fin));
  const excedentes = cobros.filter((x) => x.excedente > 0);
  const adelantos = centavos(suma(adelantados, (x) => x.total) + suma(excedentes, (x) => x.excedente));
  return {
    danos,
    deuda,
    adelantos,
    devuelto: disponible, // de la garantía
    total: centavos(disponible + adelantos), // garantía + meses adelantados
    porCobrar: centavos(danos - danosCubiertos + deuda - suma(aplicados, (x) => x.monto)), // lo que la garantía no alcanzó a cubrir
    aplicados,
    adelantados,
    excedentes,
  };
}

/** Etapa de cobranza según los días de atraso: primero el diálogo, lo legal al final. */
export function etapaMora(dias) {
  if (dias <= 0) return null;
  if (dias <= 5) return { n: 1, t: 'Aviso', a: 'Recordatorio automático, sin recargo' };
  if (dias <= 10) return { n: 2, t: 'Diálogo', a: 'Contacto directo para entender la situación' };
  if (dias <= 20) return { n: 3, t: 'Acuerdo', a: 'Plan de pagos o mudanza a una opción más económica' };
  return { n: 4, t: 'Asistencia legal', a: 'Mediación y carta formal, según contrato' };
}

/** Avance de un alquiler con opción a compra: cada mes pagado abona un % al precio. */
export function calcularOpcionCompra(contrato, cobros) {
  const pag = cobros.filter((x) => x.estado === 'pagado').length;
  const ab = (pag * contrato.canon * contrato.opcion.abono) / 100;
  return { pag, ab, saldo: contrato.opcion.precio - ab, pct: (ab / contrato.opcion.precio) * 100 };
}
