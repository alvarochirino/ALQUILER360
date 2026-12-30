// Reglas de dinero, fechas y reputación. Ejecutar: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { descuentoTotal, objetosDelActa } from '../actas.js';
import { TARIFAS_BASE } from '../catalogos.js';
import { avisoFinDePlazo, calcularOpcionCompra, calcularRecargo, cobrosDeContrato, etapaMora, liquidarContrato } from '../cobros.js';
import { calcularCostos } from '../costos.js';
import { cancelacionDe, costosEstadia, devolucionPorCancelar, libre, precioEstadia } from '../estadias.js';
import { sumaMeses } from '../fechas.js';
import { cobroHasta, primeraSalida } from '../salida.js';
import { calcularReputacion } from '../reputacion.js';

const cerca = (real, esperado) => assert.ok(Math.abs(real - esperado) < 0.005, `${real} debería ser ${esperado}`);
const contrato = { id: 'c1', estado: 'activo', inicio: '2026-10-01', meses: 12, canon: 4000, expensas: 250 };

test('costos de un alquiler de Bs 4.000 con expensas de Bs 250', () => {
  const k = calcularCostos(4000, 250, TARIFAS_BASE);
  cerca(k.totalInq, 4350); // 4000 + 250 + 2,5% de servicio
  cerca(k.totalDue, 300); // 7% + 0,5%; seguros, asistencia legal y fondo empiezan en 0
  cerca(k.neto, 3700);
  cerca(k.totalImp, 1092.4); // IVA 520 + IT 120 + RC-IVA 452,40
  cerca(k.netoFinal, 2607.6);
  const conTodo = calcularCostos(4000, 250, { ...TARIFAS_BASE, legal: 35, fondo: 2, seguroProp: 1.2, seguroInq: 0.9 });
  cerca(conTodo.totalInq, 4386);
  cerca(conTodo.neto, 3537);
});

test('el recargo corre después de los días de gracia, tiene tope y se detiene con un acuerdo', () => {
  const { gracia, moraDia, moraTope } = TARIFAS_BASE;
  assert.equal(calcularRecargo(4000, gracia, TARIFAS_BASE, false), 0);
  cerca(calcularRecargo(4000, gracia + 3, TARIFAS_BASE, false), (4000 * moraDia * 3) / 100);
  cerca(calcularRecargo(4000, 5000, TARIFAS_BASE, false), (4000 * moraTope) / 100);
  assert.equal(calcularRecargo(4000, 90, TARIFAS_BASE, true), 0);
});

test('los cobros aparecen 12 días antes del mes y vencen el día 5', () => {
  assert.equal(cobrosDeContrato(contrato, {}, TARIFAS_BASE, '2026-11-18').length, 2);
  const lista = cobrosDeContrato(contrato, {}, TARIFAS_BASE, '2026-11-19');
  assert.equal(lista.length, 3);
  assert.equal(lista[0].vence, '2026-10-05');
  assert.equal(lista[2].atraso, 0);
});

test('un cobro pagado conserva la tarifa del día en que se pagó', () => {
  const registros = { 'c1-1': { estado: 'pagado', pagado: '2026-10-03', t: { ...TARIFAS_BASE, servicio: 1 } } };
  const [pagado, pendiente] = cobrosDeContrato(contrato, registros, TARIFAS_BASE, '2026-11-02');
  cerca(pagado.k.inq.servicio, 40);
  cerca(pendiente.k.inq.servicio, 100);
});

test('confirmar tarde no perjudica a quien avisó a tiempo', () => {
  const registros = { 'c1-1': { estado: 'confirmar', aviso: '2026-10-04' } };
  const [x] = cobrosDeContrato(contrato, registros, TARIFAS_BASE, '2026-10-30');
  assert.deepEqual([x.atraso, x.recargo], [0, 0]);
});

test('un acuerdo se paga por cuotas y, si se incumple, vuelve el recargo', () => {
  const registro = { estado: 'pendiente', t: TARIFAS_BASE, nuevaFecha: '2026-10-20', abonado: 0, acuerdo: { cuotas: 2, pagadas: 0, fecha: '2026-10-20', estado: 'aceptado' } };
  const en = (cambios, hoy) => cobrosDeContrato(contrato, { 'c1-1': { ...registro, ...cambios } }, TARIFAS_BASE, hoy)[0];
  const primera = en({}, '2026-10-18');
  cerca(primera.aPagar, 2175);
  assert.deepEqual([primera.recargo, primera.puedeAcuerdo], [0, false]);
  const segunda = en({ abonado: 2175, nuevaFecha: '2026-11-04', acuerdo: { ...registro.acuerdo, pagadas: 1 } }, '2026-10-21');
  cerca(segunda.saldo, 2175);
  cerca(segunda.aPagar, 2175);
  const rota = en({}, '2026-10-30');
  cerca(rota.recargo, 16); // 10 días de atraso, 5 de gracia: 0,08% de 4000 por 5 días
  assert.equal(rota.puedeAcuerdo, true);
});

test('una propuesta sin respuesta no detiene el recargo para siempre', () => {
  const registros = { 'c1-1': { estado: 'pendiente', acuerdo: { cuotas: 2, fecha: '2026-10-20', estado: 'propuesto' } } };
  assert.equal(cobrosDeContrato(contrato, registros, TARIFAS_BASE, '2026-10-20')[0].recargo, 0);
  assert.ok(cobrosDeContrato(contrato, registros, TARIFAS_BASE, '2026-10-21')[0].recargo > 0);
});

test('al cerrar, la garantía cubre daños, luego deudas, y se devuelven los meses adelantados', () => {
  const c = { ...contrato, estado: 'salida', fin: '2026-11-10', garantia: 5000, actaIn: { items: { a: { estado: 0 } } }, actaOut: { items: { a: { estado: 4 } } } };
  const registros = { 'c1-1': { estado: 'pagado', pagado: '2026-10-02' }, 'c1-3': { estado: 'pagado', pagado: '2026-11-09' } };
  const cobros = cobrosDeContrato(c, registros, TARIFAS_BASE, '2026-11-10');
  assert.deepEqual(cobros.map((x) => x.n), [1, 2, 3], 'el mes adelantado no desaparece');
  const l = liquidarContrato(c, [{ id: 'a', valor: 1000, cant: 1, estado: 0 }], cobros);
  cerca(l.devuelto, 0); // 5000 - 1000 de faltante = 4000, que no alcanza para 4350 de deuda
  cerca(l.deuda, 4350); // noviembre: cinco días de atraso, todavía sin recargo
  cerca(l.porCobrar, 350);
  cerca(l.adelantos, 4350);
  cerca(l.total, 4350);
});

test('salida: el inquilino paga hasta completar 30 días de aviso y el propietario debe esperarlos', () => {
  const salir = (fecha, porInquilino = true) => cobroHasta(contrato, { fecha, aviso: '2026-12-10', porInquilino });
  assert.equal(salir('2026-12-12'), '2027-01-09', 'se va pronto: paga el preaviso');
  assert.equal(salir('2027-02-05'), '2027-02-05', 'avisó con tiempo: paga lo que ocupa');
  assert.equal(salir('2027-01-20', false), '2027-01-20');
  assert.equal(cobroHasta(contrato, { fecha: '2027-09-22', aviso: '2027-09-20', porInquilino: true }), '2027-09-30', 'nunca más allá del plazo');
  assert.equal(primeraSalida(contrato, '2026-12-10', false), '2027-01-09');
  assert.equal(primeraSalida(contrato, '2027-09-20', false), '2027-10-01', 'al terminar el plazo no hace falta esperar más');
});

test('el último mes se cobra por días y se devuelve lo pagado de más', () => {
  const c = { ...contrato, estado: 'salida', fin: '2026-11-15', cobroHasta: '2026-11-15', garantia: 4000, actaIn: { items: {} }, actaOut: { items: {} } };
  const [, noviembre] = cobrosDeContrato(c, {}, TARIFAS_BASE, '2026-11-02');
  cerca(noviembre.total, 2175); // 15 de 30 días
  const pagados = { 'c1-1': { estado: 'pagado', pagado: '2026-10-02' }, 'c1-2': { estado: 'pagado', pagado: '2026-11-02' } };
  const l = liquidarContrato(c, [], cobrosDeContrato(c, pagados, TARIFAS_BASE, '2026-11-15'));
  cerca(l.adelantos, 2175);
  cerca(l.total, 6175);
});

test('vencido el plazo sin renovar, el alquiler sigue mes a mes', () => {
  assert.equal(cobrosDeContrato(contrato, {}, TARIFAS_BASE, '2027-09-25').length, 12);
  assert.equal(cobrosDeContrato(contrato, {}, TARIFAS_BASE, '2027-11-02').length, 14);
});

test('estadía: semanas, noches sueltas, reparto con gestor y fechas libres', () => {
  const p = { precioDia: 200, precioSemana: 1200 };
  assert.deepEqual(precioEstadia(p, '2026-12-01', '2026-12-10'), { noches: 9, semanas: 1, sueltas: 2, alquiler: 1600 });
  assert.equal(precioEstadia(p, '2026-12-01', '2026-12-07').alquiler, 1200, 'seis noches no cuestan más que la semana');
  const k = costosEstadia(1600, 300, TARIFAS_BASE, { comision: 10, preparacion: 8 });
  assert.deepEqual([k.total, k.plataforma, k.gestor, k.preparacion, k.neto], [1940, 120, 160, 128, 1192]);
  const ocupado = [['2026-12-05', '2026-12-08']];
  assert.equal(libre(ocupado, '2026-12-08', '2026-12-10'), true, 'uno sale y otro entra el mismo día');
  assert.equal(libre(ocupado, '2026-12-07', '2026-12-10'), false);
});

test('cancelar una estadía: con tres días se devuelve todo; después se retiene una noche', () => {
  const e = { entrada: '2026-12-10', salida: '2026-12-12', alquiler: 400, servicio: 10, deposito: 300 };
  assert.equal(devolucionPorCancelar(e, '2026-12-07', true), 710);
  assert.equal(devolucionPorCancelar(e, '2026-12-08', true), 505);
  assert.equal(devolucionPorCancelar(e, '2026-12-09', false), 710, 'si cancela el propietario, todo');
  assert.equal(devolucionPorCancelar({ ...e, t: { cancelDias: 3, cancelNoches: 0 } }, '2026-12-09', true), 710, 'política flexible');
  assert.equal(devolucionPorCancelar({ ...e, t: { cancelDias: 7, cancelNoches: 30 } }, '2026-12-07', true), 300, 'política estricta: solo vuelve el depósito');
  assert.deepEqual(cancelacionDe({ cancelDias: 0, cancelNoches: null }, TARIFAS_BASE), { dias: 0, noches: 1 }, 'lo que el inmueble no define sale de la general');
});

test('avisa cuando el plazo está por terminar', () => {
  assert.equal(avisoFinDePlazo(contrato, '2027-01-01'), null);
  assert.equal(avisoFinDePlazo(contrato, '2027-09-21'), 10);
  assert.equal(avisoFinDePlazo(contrato, '2027-10-03'), -2);
});

test('un contrato por firmar no genera cobros', () => {
  assert.deepEqual(cobrosDeContrato({ ...contrato, estado: 'firma' }, {}, TARIFAS_BASE, '2026-12-01'), []);
});

test('etapas de mora', () => {
  assert.equal(etapaMora(0), null);
  assert.deepEqual(
    [1, 6, 11, 21].map((d) => etapaMora(d).n),
    [1, 2, 3, 4],
  );
});

test('la garantía descuenta 100% de lo que falta y 40% del daño nuevo', () => {
  const objetos = [
    { id: 'a', valor: 1000, cant: 1, estado: 0 },
    { id: 'b', valor: 100, cant: 2, estado: 0 },
    { id: 'c', valor: 500, cant: 1, estado: 3 },
  ];
  const ingreso = { items: { a: { estado: 0 }, b: { estado: 0 }, c: { estado: 3 } } };
  const salida = { items: { a: { estado: 3 }, b: { estado: 4 }, c: { estado: 3 } } }; // c ya estaba dañado
  assert.equal(descuentoTotal(objetos, ingreso, salida), 400 + 200);
});

test('sin muebles, el acta revisa el estado físico', () => {
  const objetos = objetosDelActa({ inventario: [], cond: new Proxy({}, { get: () => 5 }) });
  assert.ok(objetos.length > 0 && objetos.every((o) => o.estado === 0 && o.valor === 0));
});

test('opción a compra: cada alquiler pagado abona al precio', () => {
  const r = calcularOpcionCompra({ canon: 4000, opcion: { precio: 100000, abono: 25 } }, [
    { estado: 'pagado' },
    { estado: 'pagado' },
    { estado: 'pendiente' },
  ]);
  assert.deepEqual([r.pag, r.ab, r.saldo, r.pct], [2, 2000, 98000, 2]);
});

test('sumar un mes al 31 de enero da el último día de febrero', () => assert.equal(sumaMeses('2027-01-31', 1), '2027-02-28'));

test('quien recién empieza aparece como Nuevo y sin puntos', () => {
  const usuario = { desde: '2026-12-01', cuidado: 80, trato: 80, verif: false };
  const r = calcularReputacion({ usuario, contratos: [], cobros: [], canjes: [], tarifas: TARIFAS_BASE, hoy: '2026-12-01' });
  assert.deepEqual([r.nivel, r.puntos, r.nota], ['Nuevo', 0, 59]);
});
