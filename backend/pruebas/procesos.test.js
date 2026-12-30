// Los caminos que no son el ideal: cancelar, renovar, rechazar, pagar en cuotas, mediar y corregir.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { cobrosDeContrato } from '@alquiler360/compartido/cobros.js';
import { sumaDias } from '@alquiler360/compartido/fechas.js';
import { encender } from './ayuda.js';

let app;
let admin;
before(async () => {
  app = await encender({ ACCESO_DEMO: 'true' });
  admin = await como('a1');
});
after(() => app.apagar());

const bien = (r) => {
  assert.equal(r.codigo, 200, r.error);
  return r;
};
const mal = (r, codigo, motivo) => assert.equal(r.codigo, codigo, `${motivo ?? ''} (${r.error ?? 'respondió bien'})`);
async function como(id) {
  const pedir = app.cliente();
  bien(await pedir('POST', '/acceso/perfil-demo', { id }));
  return pedir;
}
const leer = async () => bien(await admin('GET', '/estado'));
const cobrosDe = ({ datos, hoy }, id) => cobrosDeContrato(datos.contratos[id], datos.cobros, datos.config.c.tarifas, hoy);
const buscarCobro = async (cumple) => {
  const e = await leer();
  return Object.keys(e.datos.contratos).flatMap((id) => cobrosDe(e, id)).find(cumple);
};
const cobro = async (id) => buscarCobro((x) => x.id === id);

const libres = async () => {
  const { datos } = await leer();
  const conContrato = new Set(Object.values(datos.contratos).filter((c) => !['cerrado', 'cancelado'].includes(c.estado)).map((c) => c.inq));
  return Object.values(datos.usuarios).filter((u) => u.rol === 'inquilino' && !conContrato.has(u.id));
};
/** Solicitud aceptada sobre un inmueble publicado. */
async function contratar() {
  const { datos, hoy } = await leer();
  const p = Object.values(datos.inmuebles).find((x) => x.estado === 'publicado' && x.disponible <= sumaDias(hoy, 30) && x.inventario.length);
  const [inq] = (await libres()).filter((u) => !Object.values(datos.solicitudes).some((s) => s.inq === u.id && s.inm === p.id && s.estado === 'enviada'));
  const inquilino = await como(inq.id);
  const dueno = await como(p.dueno);
  const desde = p.disponible > hoy ? p.disponible : hoy;
  const s = bien(await inquilino('POST', '/solicitudes', { inmueble: p.id, modalidad: p.mods[0], desde, meses: 12, personas: 1, mensaje: 'Hola' })).resultado.id;
  const c = bien(await dueno('POST', `/solicitudes/${s}/aprobar`)).resultado.id;
  return { p, c, inq, inquilino, dueno, nombreDueno: datos.usuarios[p.dueno].nombre };
}
async function firmarYPagarGarantia(k) {
  bien(await k.inquilino('POST', `/contratos/${k.c}/firmar`, { nombre: k.inq.nombre }));
  bien(await k.dueno('POST', `/contratos/${k.c}/firmar`, { nombre: k.nombreDueno }));
  bien(await k.inquilino('POST', `/contratos/${k.c}/garantia`));
}
const objetos = (p, estado = 0) => Object.fromEntries(p.inventario.map((o) => [o.id, { estado }]));

test('cancelar antes de la entrega libera el inmueble y devuelve la garantía', async () => {
  const k = await contratar();
  await firmarYPagarGarantia(k);
  mal(await (await como('u4'))('POST', `/contratos/${k.c}/cancelar`, { motivo: 'x' }), 403);
  mal(await k.inquilino('POST', `/contratos/${k.c}/cancelar`, {}), 400, 'el motivo es obligatorio');
  const { datos } = bien(await k.inquilino('POST', `/contratos/${k.c}/cancelar`, { motivo: 'Me mudo de ciudad' })).estado;
  assert.equal(datos.contratos[k.c].estado, 'cancelado');
  assert.equal(datos.contratos[k.c].devuelto, datos.contratos[k.c].garantia);
  assert.equal(datos.inmuebles[k.p.id].estado, 'publicado');
  mal(await k.dueno('POST', `/contratos/${k.c}/cancelar`, { motivo: 'x' }), 409);
});

test('al entregar llaves se cierran las demás solicitudes y visitas', async () => {
  const { datos, hoy } = await leer();
  const [a, b, c] = await libres();
  const p = Object.values(datos.inmuebles).find((x) => x.estado === 'publicado' && x.inventario.length && x.disponible <= hoy && !Object.values(datos.visitas).some((v) => v.inm === x.id) && !Object.values(datos.solicitudes).some((s) => s.inm === x.id && s.estado === 'enviada'));
  const [ca, cb, cc] = await Promise.all([a, b, c].map((u) => como(u.id)));
  const pedido = { inmueble: p.id, modalidad: p.mods[0], desde: hoy, meses: 12, personas: 1, mensaje: 'Hola' };
  const sa = bien(await ca('POST', '/solicitudes', pedido)).resultado.id;
  const sb = bien(await cb('POST', '/solicitudes', pedido)).resultado.id;
  const sc = bien(await cc('POST', '/solicitudes', pedido)).resultado.id;
  mal(await cb('POST', `/solicitudes/${sc}/retirar`), 403);
  bien(await cc('POST', `/solicitudes/${sc}/retirar`));
  const v = bien(await cb('POST', '/visitas', { inmueble: p.id, fecha: sumaDias(hoy, 3), hora: '11:00' })).resultado.id;
  mal(await cb('POST', '/visitas', { inmueble: p.id, fecha: sumaDias(hoy, 4), hora: '11:00' }), 409, 'una visita por inmueble');
  mal(await cc('POST', '/visitas', { inmueble: p.id, fecha: sumaDias(hoy, 3), hora: '11:00' }), 409, 'la hora ya está tomada');

  const dueno = await como(p.dueno);
  const k = { p, c: bien(await dueno('POST', `/solicitudes/${sa}/aprobar`)).resultado.id, inq: a, inquilino: ca, dueno, nombreDueno: datos.usuarios[p.dueno].nombre };
  await firmarYPagarGarantia(k);
  bien(await ca('PATCH', `/contratos/${k.c}/acta`, { objetos: objetos(p) }));
  bien(await ca('POST', `/contratos/${k.c}/acta/conformidad`));
  const fin = bien(await dueno('POST', `/contratos/${k.c}/acta/conformidad`)).estado.datos;
  assert.deepEqual([fin.solicitudes[sb].estado, fin.solicitudes[sc].estado, fin.visitas[v].estado], ['rechazada', 'cancelada', 'cancelada']);
});

test('si las llaves se entregan tarde, el alquiler corre desde la entrega', async () => {
  const k = await contratar();
  await firmarYPagarGarantia(k);
  bien(await admin('POST', '/demo/tiempo', { dias: 45 }));
  bien(await k.inquilino('PATCH', `/contratos/${k.c}/acta`, { objetos: objetos(k.p) }));
  bien(await k.inquilino('POST', `/contratos/${k.c}/acta/conformidad`));
  bien(await k.dueno('POST', `/contratos/${k.c}/acta/conformidad`));
  const e = await leer();
  assert.equal(e.datos.contratos[k.c].inicio, e.hoy);
  assert.ok(cobrosDe(e, k.c).every((x) => x.atraso === 0));
  bien(await admin('POST', '/demo/tiempo', { dias: 0 }));
});

test('un pago que no llegó se rechaza; uno confirmado tarde no genera atraso', async () => {
  const x = await buscarCobro((y) => y.estado === 'pendiente' && y.atraso === 0 && !y.acuerdo);
  const inquilino = await como(x.contrato.inq);
  bien(await inquilino('POST', `/cobros/${x.id}/pagar`, { canal: 'transferencia' }));
  mal(await inquilino('POST', `/cobros/${x.id}/rechazar`, { motivo: 'x' }), 403);
  const r = bien(await admin('POST', `/cobros/${x.id}/rechazar`, { motivo: 'no figura en el banco' })).estado.datos;
  assert.equal(r.cobros[x.id].estado, 'pendiente');
  assert.match(r.chats[x.con].msgs.at(-1)[2], /no figura en el banco/);

  bien(await inquilino('POST', `/cobros/${x.id}/pagar`, { canal: 'transferencia' }));
  const { hoy } = await leer();
  bien(await admin('POST', '/demo/tiempo', { dias: 20 }));
  bien(await admin('POST', `/cobros/${x.id}/confirmar`));
  const pagado = await cobro(x.id);
  assert.deepEqual([pagado.estado, pagado.pagado, pagado.atraso, pagado.recargo], ['pagado', hoy, 0, 0]);
  bien(await admin('POST', '/demo/tiempo', { dias: 0 }));
});

test('acuerdo en tres cuotas: se propone, se acepta y se paga por partes', async () => {
  const x = await buscarCobro((y) => y.estado === 'pendiente' && y.atraso > 5 && !y.acuerdo);
  const inquilino = await como(x.contrato.inq);
  const dueno = await como(x.contrato.dueno);
  const { hoy } = await leer();
  const oferta = { cuotas: 3, fecha: sumaDias(hoy, 2), mensaje: 'Tuve menos trabajo' };
  bien(await inquilino('POST', `/cobros/${x.id}/acuerdo`, oferta));
  mal(await inquilino('POST', `/cobros/${x.id}/acuerdo`, oferta), 409, 'una propuesta a la vez');
  mal(await inquilino('POST', `/cobros/${x.id}/acuerdo/respuesta`, { acepta: true }), 403);
  bien(await dueno('POST', `/cobros/${x.id}/acuerdo/respuesta`, { acepta: true }));

  const deuda = (await cobro(x.id)).saldo;
  assert.equal(bien(await inquilino('POST', `/cobros/${x.id}/pagar`, { canal: 'qr' })).resultado.estado, 'cuota');
  const tras1 = await cobro(x.id);
  assert.deepEqual([tras1.estado, tras1.vence, tras1.cuotas], ['pendiente', sumaDias(hoy, 17), 2]);
  assert.ok(Math.abs(tras1.saldo - (deuda * 2) / 3) < 0.02);
  // la segunda por transferencia, con confirmación
  bien(await inquilino('POST', `/cobros/${x.id}/pagar`, { canal: 'transferencia' }));
  assert.equal(bien(await admin('POST', `/cobros/${x.id}/confirmar`)).resultado.estado, 'cuota');
  assert.equal(bien(await inquilino('POST', `/cobros/${x.id}/pagar`, { canal: 'qr' })).resultado.estado, 'pagado');
  const final = await cobro(x.id);
  assert.deepEqual([final.estado, final.saldo], ['pagado', 0]);
  assert.ok(Math.abs(final.abonado - deuda) < 0.02, 'lo abonado suma la deuda');
});

test('renovar: propone una parte y acepta la otra', async () => {
  const { datos } = await leer();
  const c = datos.contratos.c1;
  const inquilino = await como(c.inq);
  const dueno = await como(c.dueno);
  bien(await inquilino('POST', '/contratos/c1/renovacion', { meses: 6 }));
  mal(await inquilino('POST', '/contratos/c1/renovacion/respuesta', { acepta: true }), 403, 'no se acepta uno mismo');
  const r = bien(await dueno('POST', '/contratos/c1/renovacion/respuesta', { acepta: true })).estado.datos.contratos.c1;
  assert.equal(r.meses, c.meses + 6);
  assert.equal(r.renovacion, undefined);
});

test('anular la salida, y luego cerrar por mediación con deuda', async () => {
  const x = await buscarCobro((y) => y.estado === 'pendiente' && y.atraso > 0 && y.contrato.estado === 'activo');
  const { inq, dueno: idDueno, inm, garantia } = x.contrato;
  const inquilino = await como(inq);
  const dueno = await como(idDueno);
  const ruta = `/contratos/${x.con}`;
  bien(await inquilino('POST', `${ruta}/salida`, {}));
  mal(await dueno('DELETE', `${ruta}/salida`), 403, 'la anula quien la inició');
  assert.equal(bien(await inquilino('DELETE', `${ruta}/salida`)).estado.datos.contratos[x.con].estado, 'activo');
  mal(await dueno('POST', `${ruta}/salida`, { fecha: (await leer()).hoy }), 400, 'el propietario avisa con 30 días');
  bien(await dueno('POST', `${ruta}/salida`, {}));

  const e = await leer();
  const p = e.datos.inmuebles[inm];
  const ids = p.inventario.length ? p.inventario.map((o) => o.id) : Object.keys(p.cond);
  mal(await admin('POST', `${ruta}/salida/mediar`, { motivo: 'x' }), 409, 'acta incompleta');
  bien(await dueno('PATCH', `${ruta}/acta`, { objetos: Object.fromEntries(ids.map((id) => [id, { estado: 1 }])) }));
  bien(await dueno('POST', `${ruta}/acta/conformidad`));
  mal(await inquilino('POST', `${ruta}/salida/mediar`, { motivo: 'x' }), 403);
  // Cierran antes de la fecha programada: el propietario cobra solo hasta hoy
  const previo = await leer();
  const hoy = { ...previo.datos.contratos[x.con], fin: previo.hoy, cobroHasta: previo.hoy };
  const deuda = cobrosDeContrato(hoy, previo.datos.cobros, previo.datos.config.c.tarifas, previo.hoy).reduce((a, y) => a + y.saldo, 0);
  const c = bien(await admin('POST', `${ruta}/salida/mediar`, { motivo: 'El inquilino no respondió' })).estado.datos.contratos[x.con];
  assert.equal(c.estado, 'cerrado');
  assert.ok(Math.abs(c.devuelto - Math.max(0, garantia - deuda)) < 0.02);
  assert.ok(Math.abs(c.liquidacion.porCobrar - Math.max(0, deuda - garantia)) < 0.02);
});

test('cambiar fotos o ubicación devuelve la ficha a revisión; cambiar el precio no', async () => {
  const { datos } = await leer();
  const p = Object.values(datos.inmuebles).find((x) => x.estado === 'publicado' && !Object.values(datos.contratos).some((c) => c.inm === x.id));
  const dueno = await como(p.dueno);
  bien(await dueno('PUT', `/inmuebles/${p.id}`, { ...p, canon: p.canon + 100 }));
  assert.equal((await leer()).datos.inmuebles[p.id].estado, 'publicado');
  mal(await dueno('DELETE', `/inmuebles/${p.id}`), 409, 'publicada no se elimina');
  assert.equal(bien(await dueno('PUT', `/inmuebles/${p.id}`, { ...p, zona: 'Otra zona' })).resultado.aRevision, true);
  mal(await (await como('u1'))('DELETE', `/inmuebles/${p.id}`), 403);
  assert.equal(bien(await dueno('DELETE', `/inmuebles/${p.id}`)).estado.datos.inmuebles[p.id], undefined);
});

test('los premios que no son descuento los entrega Administración', async () => {
  const canje = Object.values((await leer()).datos.canjes).find((x) => !x.usado);
  mal(await (await como(canje.inq))('POST', `/canjes/${canje.id}/entregar`), 403);
  assert.equal(bien(await admin('POST', `/canjes/${canje.id}/entregar`)).estado.datos.canjes[canje.id].usado, true);
});

test('las tarifas no aceptan porcentajes imposibles', async () => {
  const { tarifas } = (await leer()).datos.config.c;
  mal(await admin('PUT', '/tarifas', { ...tarifas, comision: 101 }), 400);
  bien(await admin('PUT', '/tarifas', tarifas));
});
