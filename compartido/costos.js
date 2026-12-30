/**
 * Reparte un alquiler mensual entre cargos, impuestos y neto.
 * - El propietario paga comisión, canal, asistencia legal, seguro y fondo de mantenimiento.
 * - El inquilino paga alquiler, expensas, cargo de servicio y su seguro.
 * - parte: fracción del mes que se cobra (el último mes va por días).
 * - ALQUILER 360 factura solo su servicio; el propietario factura el alquiler completo.
 */
export function calcularCostos(canonMes, expensasMes, tarifas, parte = 1) {
  const canon = Math.round(canonMes * parte * 100) / 100;
  const expensas = Math.round(expensasMes * parte * 100) / 100;
  const porcentaje = (tasa) => (canon * tasa) / 100;

  // Lo que se descuenta al propietario
  const due = {
    comision: porcentaje(tarifas.comision),
    canal: porcentaje(tarifas.canal),
    legal: tarifas.legal * parte,
    seguro: porcentaje(tarifas.seguroProp),
    fondo: porcentaje(tarifas.fondo),
  };
  const totalDue = Object.values(due).reduce((a, b) => a + b, 0);
  const neto = canon - totalDue;

  // Impuestos estimados del propietario. El IVA se calcula por dentro.
  const imp = {
    iva: porcentaje(tarifas.iva),
    it: porcentaje(tarifas.it),
    rciva: (canon * (1 - tarifas.iva / 100) * tarifas.rciva) / 100,
  };
  const totalImp = imp.iva + imp.it + imp.rciva;

  // Lo que paga el inquilino
  const inq = { canon, expensas, servicio: porcentaje(tarifas.servicio), seguro: porcentaje(tarifas.seguroInq) };
  const totalInq = canon + expensas + inq.servicio + inq.seguro;

  return {
    canon,
    due,
    totalDue,
    neto,
    imp,
    totalImp,
    netoFinal: neto - totalImp,
    inq,
    totalInq,
    facDue: due.comision + due.canal + due.legal, // factura de ALQUILER 360 al propietario
    facInq: inq.servicio, // factura de ALQUILER 360 al inquilino
    primas: due.seguro + inq.seguro, // lo factura la aseguradora
  };
}
