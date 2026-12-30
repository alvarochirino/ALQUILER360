// Gestor, estadías por día, preparación, comisiones y notificaciones, en modo producto (cada uno ve lo suyo).
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { after, before, test } from 'node:test';
import { sumaDias } from '@alquiler360/compartido/fechas.js';
import { encender } from './ayuda.js';

let app;
let expo;
const enviados = [];
let respuestaExpo = (m) => ({ status: 'ok', id: 'recibo-' + m.to });
before(async () => {
  // Servicio de Expo simulado: ninguna prueba sale a internet
  expo = createServer(async (req, res) => {
    let texto = '';
    for await (const parte of req) texto += parte;
    const mensajes = JSON.parse(texto);
    enviados.push(...mensajes);
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ data: mensajes.map(respuestaExpo) }));
  }).listen(0);
  await new Promise((listo) => expo.once('listening', listo));
  app = await encender({ ACCESO_DEMO: 'false', EXPO_URL: `http://localhost:${expo.address().port}` });
});
after(async () => {
  await app.apagar();
  expo.close();
});

const bien = (r) => {
  assert.equal(r.codigo, 200, r.error);
  return r;
};
const mal = (r, codigo, motivo) => assert.equal(r.codigo, codigo, `${motivo ?? ''} (${r.error ?? 'respondió bien'})`);
async function como(id) {
  const pedir = app.cliente();
  const { correo } = (await app.bd.query('select correo from usuarios where id = $1', [id])).rows[0];
  bien(await pedir('POST', '/acceso/ingresar', { correo, clave: id === 'a1' ? 'clave-admin-1' : 'clave-demo-1' }));
  return pedir;
}
const ver = async (pedir) => bien(await pedir('GET', '/estado'));

test('el gestor ve lo encargado y nada más', async () => {
  const gestor = await como('g1');
  const { datos } = await ver(gestor);
  const mios = Object.values(datos.inmuebles).filter((p) => p.gestor === 'g1').map((p) => p.id).sort();
  assert.deepEqual(mios, ['p04', 'p17', 'p40']);
  assert.ok(Object.values(datos.estadias).every((e) => mios.includes(e.inm)));
  assert.ok(Object.values(datos.contratos).every((c) => mios.includes(c.inm)));
  assert.ok(Object.values(datos.comisiones).every((c) => c.gestor === 'g1'));
  assert.deepEqual(Object.keys(datos.insumos).sort(), ['p04', 'p17']);
  const visitante = await ver(app.cliente());
  assert.deepEqual([visitante.datos.estadias, visitante.datos.encargos, visitante.datos.insumos, visitante.datos.avisos], [{}, {}, {}, []]);
  assert.ok(visitante.datos.inmuebles.p04.ocupado.length, 'las fechas tomadas son públicas, sin nombres');
});

test('encargo: propone el propietario, acepta el gestor y los precios siguen siendo del propietario', async () => {
  const [dueno, gestor, otro] = await Promise.all(['d1', 'g2', 'g1'].map(como));
  const propuesta = { inmueble: 'p01', gestor: 'g2', comision: 10, preparacion: 8 };
  mal(await otro('POST', '/encargos', propuesta), 403);
  mal(await dueno('POST', '/encargos', { ...propuesta, gestor: 'u1' }), 400);
  const { id } = bien(await dueno('POST', '/encargos', propuesta)).resultado;
  mal(await dueno('POST', '/encargos', propuesta), 409, 'un gestor por inmueble');
  mal(await dueno('POST', `/encargos/${id}/respuesta`, { acepta: true }), 403);
  mal(await otro('POST', `/encargos/${id}/respuesta`, { acepta: true }), 403);
  const p = bien(await gestor('POST', `/encargos/${id}/respuesta`, { acepta: true })).estado.datos.inmuebles.p01;
  assert.equal(p.gestor, 'g2');

  mal(await gestor('PUT', '/inmuebles/p01', { ...p, canon: p.canon - 500 }), 403, 'el precio es del propietario');
  bien(await gestor('PUT', '/inmuebles/p01', { ...p, desc: 'Texto mejorado por el gestor.' }));
  mal(await dueno('PUT', '/inmuebles/p01', { ...p, mods: ['dia'] }), 400, 'falta el precio por noche');
  bien(await dueno('PUT', '/inmuebles/p01', { ...p, mods: ['mes', 'anual', 'dia'], precioDia: 300, precioSemana: 1800, deposito: 400, capacidad: 4 }));
});

test('estadía completa: reserva, pago, entrada, salida, preparación, comisiones y depósito', async () => {
  const [huesped, otroHuesped, gestor, dueno, admin] = await Promise.all(['u1', 'u4', 'g2', 'd1', 'a1'].map(como));
  const { hoy } = await ver(huesped);
  const pedido = { inmueble: 'p01', entrada: hoy, salida: sumaDias(hoy, 3), personas: 2 };
  mal(await huesped('POST', '/estadias', { ...pedido, personas: 9 }), 400, 'capacidad');
  mal(await huesped('POST', '/estadias', { ...pedido, salida: hoy }), 400);
  mal(await huesped('POST', '/estadias', { ...pedido, inmueble: 'p02' }), 409, 'no se alquila por días');
  const { id } = bien(await huesped('POST', '/estadias', pedido)).resultado;
  const rival = bien(await otroHuesped('POST', '/estadias', { ...pedido, entrada: sumaDias(hoy, 2), salida: sumaDias(hoy, 5) })).resultado.id;

  mal(await huesped('POST', `/estadias/${id}/aceptar`), 403);
  bien(await gestor('POST', `/estadias/${id}/aceptar`));
  mal(await gestor('POST', `/estadias/${rival}/aceptar`), 409, 'las fechas se cruzan');
  mal(await otroHuesped('POST', '/estadias', pedido), 409, 'fechas tomadas');
  mal(await huesped('POST', `/estadias/${id}/pagar`, { canal: 'qr' }), 409, 'sin banco no hay QR');
  bien(await huesped('POST', `/estadias/${id}/pagar`, { canal: 'transferencia' }));
  mal(await gestor('POST', `/estadias/${id}/entrada`), 409, 'falta confirmar el pago');
  mal(await gestor('POST', `/estadias/${id}/confirmar`), 403);
  bien(await admin('POST', `/estadias/${id}/confirmar`));
  bien(await gestor('POST', `/estadias/${id}/entrada`));
  mal(await huesped('POST', `/estadias/${id}/cancelar`, { motivo: 'x' }), 409, 'ya entró');
  const { preparacion } = bien(await gestor('POST', `/estadias/${id}/salida`)).resultado;

  const r = await ver(gestor);
  const l = r.datos.preparaciones[preparacion];
  assert.equal(l.responsable, 'g2');
  const insumos = r.datos.insumos.p01;
  const llenos = Object.fromEntries(insumos.map((x) => [x.id, x.minimo]));
  mal(await gestor('POST', `/preparaciones/${l.id}/terminar`, { insumos: llenos }), 409, 'faltan tareas');
  bien(await gestor('PATCH', `/preparaciones/${l.id}`, { tareas: Object.fromEntries(l.tareas.map((t) => [t.id, true])) }));
  mal(await gestor('POST', `/preparaciones/${l.id}/terminar`, { insumos: {} }), 409, 'falta material higiénico');
  mal(await gestor('POST', `/preparaciones/${l.id}/terminar`, { insumos: llenos, danos: 900, nota: 'x' }), 400, 'más que el depósito');
  mal(await gestor('POST', `/preparaciones/${l.id}/terminar`, { insumos: llenos, danos: 50, nota: 'Vaso roto' }), 400, 'el daño lleva foto');
  bien(await gestor('POST', `/preparaciones/${l.id}/terminar`, { insumos: llenos, gastos: 45 }));

  const { datos } = await ver(dueno);
  const suyas = Object.values(datos.comisiones).filter((c) => c.inm === 'p01').map((c) => [c.origen, c.monto]);
  assert.deepEqual(suyas, [['estadia', 90], ['preparacion', 72], ['gastos', 45]]); // 3 noches de Bs 300: 10% y 8%
  assert.equal(datos.estadias[id].devolucion, 400);
  mal(await gestor('POST', `/estadias/${id}/devolucion`), 403);
  bien(await admin('POST', `/estadias/${id}/devolucion`));
  mal(await admin('POST', `/estadias/${id}/devolucion`), 409, 'no se devuelve dos veces');
  mal(await gestor('POST', '/gestores/g2/pagar'), 403);
  assert.equal(bien(await admin('POST', '/gestores/g2/pagar')).resultado.total, 207);
  mal(await admin('POST', '/gestores/g2/pagar'), 404, 'ya está pagado');
});

test('no entra nadie si el inmueble no está listo', async () => {
  const gestor = await como('g1');
  mal(await gestor('POST', '/estadias/r5/entrada'), 409);
  const { datos } = await ver(gestor);
  bien(await gestor('PATCH', '/preparaciones/l2', { tareas: Object.fromEntries(datos.preparaciones.l2.tareas.map((t) => [t.id, true])) }));
  bien(await gestor('POST', '/preparaciones/l2/terminar', { insumos: Object.fromEntries(datos.insumos.p17.map((x) => [x.id, x.minimo + 1])) }));
  assert.equal(bien(await gestor('POST', '/estadias/r5/entrada')).estado.datos.estadias.r5.estado, 'encurso');
});

test('cancelar libera las fechas y calcula la devolución', async () => {
  const [huesped, dueno] = await Promise.all(['u3', 'd3'].map(como));
  mal(await huesped('POST', '/estadias/r7/cancelar', { motivo: 'x' }), 409, 'pago por confirmar');
  bien(await (await como('a1'))('POST', '/estadias/r7/confirmar'));
  const e = bien(await dueno('POST', '/estadias/r7/cancelar', { motivo: 'Reparación urgente' })).estado.datos.estadias.r7;
  assert.equal(e.devolucion, e.alquiler + e.servicio + e.deposito);
});

test('los porcentajes y la cancelación se ajustan, sin tocar lo ya acordado', async () => {
  const [admin, dueno, gestor, otro, huesped] = await Promise.all(['a1', 'd1', 'g2', 'd2', 'u5'].map(como));
  const { hoy, datos } = await ver(admin);
  const e = Object.values(datos.encargos).find((x) => x.inm === 'p01' && x.estado === 'activo');
  mal(await gestor('PUT', `/encargos/${e.id}`, { comision: 20, preparacion: 20 }), 403);
  mal(await dueno('PUT', `/encargos/${e.id}`, { comision: 1, preparacion: 1 }), 409, 'ya aceptado: lo cambia Administración');
  mal(await admin('PUT', `/encargos/${e.id}`, { comision: 60, preparacion: 5 }), 400);
  const r = bien(await admin('PUT', `/encargos/${e.id}`, { comision: 12, preparacion: 6.5 })).estado.datos;
  assert.deepEqual([r.encargos[e.id].comision, r.encargos[e.id].preparacion], [12, 6.5]);
  assert.equal(r.comisiones && Object.values(r.comisiones).find((c) => c.inm === 'p01' && c.origen === 'estadia').monto, 90, 'lo ganado no cambia');

  mal(await otro('PUT', '/inmuebles/p01/cancelacion', { dias: 1, noches: 1 }), 403);
  mal(await gestor('PUT', '/inmuebles/p01/cancelacion', { dias: 1, noches: 1 }), 403);
  bien(await dueno('PUT', '/inmuebles/p01/cancelacion', { dias: 7, noches: 2 }));
  const pedido = { inmueble: 'p01', entrada: sumaDias(hoy, 5), salida: sumaDias(hoy, 9), personas: 2 };
  const { id } = bien(await huesped('POST', '/estadias', pedido)).resultado;
  bien(await admin('PUT', '/inmuebles/p01/cancelacion', { dias: null, noches: 0 }));
  bien(await dueno('POST', `/estadias/${id}/aceptar`));
  bien(await huesped('POST', `/estadias/${id}/pagar`, { canal: 'transferencia' }));
  bien(await admin('POST', `/estadias/${id}/confirmar`));
  const x = bien(await huesped('POST', `/estadias/${id}/cancelar`, { motivo: 'Cambio de planes' })).estado.datos.estadias[id];
  assert.equal(x.devolucion, x.deposito + (x.alquiler + x.servicio) / 2, 'se aplican las 2 noches de cuando reservó');
});

test('con reservas vigentes no se alquila por meses', async () => {
  const [inquilino, dueno] = await Promise.all(['u25', 'd3'].map(como));
  const { hoy } = await ver(inquilino);
  const s = bien(await inquilino('POST', '/solicitudes', { inmueble: 'p10', modalidad: (await ver(dueno)).datos.inmuebles.p10.mods[0], desde: hoy, meses: 12, personas: 1, mensaje: 'Hola' })).resultado.id;
  mal(await dueno('POST', `/solicitudes/${s}/aprobar`), 409);
  mal(await inquilino('POST', '/solicitudes', { inmueble: 'p04', modalidad: 'dia', desde: hoy, meses: 12, personas: 1, mensaje: 'Hola' }), 400);
});

test('al cerrar un contrato con gestor, el inmueble se prepara antes de volver a ofrecerse', async () => {
  const [inquilino, dueno, gestor, admin] = await Promise.all(['u22', 'd4', 'g1', 'a1'].map(como));
  const { datos } = await ver(gestor);
  const k = Object.values(datos.contratos).find((c) => c.inm === 'p40');
  const p = datos.inmuebles.p40;
  const objetos = Object.fromEntries(p.inventario.map((o) => [o.id, { estado: o.estado }]));
  bien(await gestor('PATCH', `/contratos/${k.id}/acta`, { objetos }));
  mal(await gestor('POST', `/contratos/${k.id}/acta/conformidad`), 403, 'la conformidad es del propietario');
  bien(await inquilino('POST', `/contratos/${k.id}/acta/conformidad`));
  bien(await dueno('POST', `/contratos/${k.id}/acta/conformidad`));
  let e = await ver(gestor);
  assert.equal(e.datos.inmuebles.p40.estado, 'mantenimiento');
  const l = Object.values(e.datos.preparaciones).find((x) => x.contrato === k.id);
  bien(await gestor('PATCH', `/preparaciones/${l.id}`, { tareas: Object.fromEntries(l.tareas.map((t) => [t.id, true])) }));
  e = bien(await gestor('POST', `/preparaciones/${l.id}/terminar`, {})).estado;
  assert.equal(e.datos.inmuebles.p40.estado, 'publicado');
  assert.equal(e.datos.preparaciones[l.id].honorario, p.canon * 0.1);
  bien(await admin('POST', `/contratos/${k.id}/devolucion`));
  mal(await admin('POST', `/contratos/${k.id}/devolucion`), 409);
});

test('un alquiler mensual cobrado paga comisión al gestor', async () => {
  const [dueno, gestor, admin] = await Promise.all(['d5', 'g2', 'a1'].map(como));
  const c = (await app.bd.query(`select id, inquilino_id, inmueble_id, canon from contratos where estado = 'activo' and dueno_id = 'd5' order by serie limit 1`)).rows[0];
  const { id } = bien(await dueno('POST', '/encargos', { inmueble: c.inmueble_id, gestor: 'g2', comision: 5, preparacion: 5 })).resultado;
  bien(await gestor('POST', `/encargos/${id}/respuesta`, { acepta: true }));
  const inquilino = await como(c.inquilino_id);
  const { cobrosDeContrato } = await import('@alquiler360/compartido/cobros.js');
  const { datos, hoy } = await ver(inquilino);
  const n = cobrosDeContrato(datos.contratos[c.id], datos.cobros, datos.config.c.tarifas, sumaDias(hoy, 40)).find((x) => x.estado === 'pendiente').n;
  await app.bd.query(`insert into cobros (id, contrato_id, numero, estado, canal, aviso) values ($1, $2, $3, 'confirmar', 'transferencia', $4)`, [`${c.id}-${n}`, c.id, n, hoy]);
  const r = await admin('POST', `/cobros/${c.id}-${n}/confirmar`);
  bien(r);
  const suya = Object.values((await ver(gestor)).datos.comisiones).find((x) => x.origenId === `${c.id}-${n}`);
  assert.equal(suya.monto, c.canon * 0.05);
});

test('las notificaciones llegan al celular, abren la pantalla y dejan de llegar al cerrar sesión', async () => {
  const movil = (token) => async (metodo, ruta, cuerpo) => {
    const r = await fetch(`${app.base}/v1${ruta}`, { method: metodo, headers: { 'Content-Type': 'application/json', 'X-Cliente': 'movil', ...(token && { Authorization: `Bearer ${token}` }) }, body: cuerpo && JSON.stringify(cuerpo) });
    return { codigo: r.status, ...(await r.json()) };
  };
  const { correo } = (await app.bd.query(`select correo from usuarios where id = 'g1'`)).rows[0];
  const { token } = await movil()('POST', '/acceso/ingresar', { correo, clave: 'clave-demo-1' });
  const gestor = movil(token);
  const celular = 'ExponentPushToken[abcdefghijklmnopqrstuv]';
  mal(await movil()('PUT', '/dispositivos', { token: celular, plataforma: 'android' }), 401);
  mal(await gestor('PUT', '/dispositivos', { token: 'cualquiera', plataforma: 'android' }), 400);
  bien(await gestor('PUT', '/dispositivos', { token: celular, plataforma: 'android' }));

  const huesped = await como('u1');
  const { hoy } = await ver(huesped);
  const esperar = () => new Promise((listo) => setTimeout(listo, 300));
  await esperar();
  enviados.length = 0;
  const reservar = (dia) => huesped('POST', '/estadias', { inmueble: 'p17', entrada: sumaDias(hoy, dia), salida: sumaDias(hoy, dia + 2), personas: 1, mensaje: 'Viaje de trabajo' });
  const { id } = bien(await reservar(30)).resultado;
  await esperar();
  assert.equal(enviados.length, 1);
  assert.deepEqual([enviados[0].to, enviados[0].data.ruta, enviados[0].title], [celular, `chat-${id}`, 'Camila Rojas']);
  assert.ok((await ver(gestor)).datos.avisos.some((a) => a.ruta === `chat-${id}` && !a.leida));
  bien(await gestor('POST', '/avisos/leer'));
  assert.ok((await ver(gestor)).datos.avisos.every((a) => a.leida));

  bien(await gestor('POST', '/acceso/salir'));
  bien(await reservar(40));
  await esperar();
  assert.equal(enviados.length, 1, 'sin sesión no recibe nada');
});

test('si la app se desinstaló, el celular se olvida', async () => {
  const gestor = await como('g2');
  bien(await gestor('PUT', '/dispositivos', { token: 'ExponentPushToken[zzzzzzzzzzzzzzzzzzzzzz]', plataforma: 'ios' }));
  respuestaExpo = () => ({ status: 'error', message: 'no registrado', details: { error: 'DeviceNotRegistered' } });
  const huesped = await como('u4');
  const { hoy } = await ver(huesped);
  bien(await huesped('POST', '/estadias', { inmueble: 'p01', entrada: sumaDias(hoy, 50), salida: sumaDias(hoy, 52), personas: 1 }));
  await new Promise((listo) => setTimeout(listo, 300));
  assert.equal((await app.bd.query('select count(*)::int as n from dispositivos')).rows[0].n, 0);
});

test('los recordatorios no se repiten y vencen las reservas sin pagar', async () => {
  const { recordar } = await import('../src/servicios/recordatorios.js');
  await app.bd.query(`update estadias set vence = fecha - 1 where id = 'r6'`);
  const primera = await app.bd.transaccion(recordar);
  assert.ok(primera > 0);
  assert.equal((await app.bd.query(`select estado from estadias where id = 'r6'`)).rows[0].estado, 'cancelada');
  assert.equal(await app.bd.transaccion(recordar), 0);
});
