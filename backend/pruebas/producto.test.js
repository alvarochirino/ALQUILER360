// Modo producto (ACCESO_DEMO=false): cuentas con clave y cada persona ve solo lo suyo.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { cobrosDeContrato } from '@alquiler360/compartido/cobros.js';
import { encender } from './ayuda.js';

let app;
before(async () => (app = await encender({ ACCESO_DEMO: 'false' })));
after(() => app.apagar());

async function entrar(correo, clave) {
  const pedir = app.cliente();
  const r = await pedir('POST', '/acceso/ingresar', { correo, clave });
  assert.equal(r.codigo, 200, r.error);
  assert.match(r.cookie, /HttpOnly/);
  return pedir;
}
const correoDe = async (id) => (await app.bd.query('select correo from usuarios where id = $1', [id])).rows[0].correo;

test('el visitante ve solo fichas publicadas y datos públicos de sus dueños', async () => {
  const { datos, yo } = await app.cliente()('GET', '/estado');
  assert.equal(yo, '');
  assert.ok(Object.values(datos.inmuebles).length > 0);
  assert.ok(Object.values(datos.inmuebles).every((p) => p.estado === 'publicado'));
  for (const privado of ['contratos', 'cobros', 'solicitudes', 'visitas', 'tickets', 'chats', 'canjes']) assert.deepEqual(datos[privado], {});
  assert.ok(Object.values(datos.usuarios).every((u) => ['propietario', 'gestor'].includes(u.rol) && !u.ingreso && !u.correo && !u.rep));
});

test('las funciones de la demo quedan cerradas', async () => {
  const visitante = app.cliente();
  assert.equal((await visitante('POST', '/acceso/perfil-demo', { id: 'a1' })).codigo, 403);
  assert.equal((await visitante('POST', '/demo/reiniciar')).codigo, 403);
  assert.equal((await visitante('POST', '/tickets', {})).codigo, 401);
});

test('un inquilino ve solo sus contratos, cobros y conversaciones', async () => {
  const c = (await app.bd.query(`select id, inquilino_id, dueno_id from contratos where estado = 'activo' order by serie limit 1`)).rows[0];
  const inquilino = await entrar(await correoDe(c.inquilino_id), 'clave-demo-1');
  const { datos } = await inquilino('GET', '/estado');
  assert.ok(datos.contratos[c.id]);
  assert.ok(Object.values(datos.contratos).every((x) => x.inq === c.inquilino_id));
  assert.ok(Object.keys(datos.cobros).every((id) => datos.contratos[id.slice(0, id.lastIndexOf('-'))]));
  assert.ok(Object.values(datos.usuarios).every((u) => u.id === c.inquilino_id || u.ingreso === undefined));
  assert.doesNotMatch(JSON.stringify(datos), /clave_hash|scrypt|@demo\.test/);

  const ajeno = (await app.bd.query(`select id from contratos where estado = 'activo' and inquilino_id <> $1 limit 1`, [c.inquilino_id])).rows[0].id;
  assert.equal((await inquilino('POST', `/contratos/${ajeno}/salida`, {})).codigo, 403);
  assert.equal((await inquilino('POST', `/cobros/${ajeno}-1/pagar`, { canal: 'efectivo' })).codigo, 403);
  assert.equal((await inquilino('POST', `/conversaciones/${ajeno}/mensajes`, { texto: 'hola' })).codigo, 403);
  assert.equal((await inquilino('PUT', '/tarifas', {})).codigo, 400);
  assert.equal((await inquilino('GET', '/interesados')).codigo, 403);
});

test('sin pasarela de pago, QR y tarjeta no dan nada por pagado', async () => {
  const { datos, hoy } = await (await entrar('admin@alquiler360.test', 'clave-admin-1'))('GET', '/estado');
  const cobros = Object.values(datos.contratos).flatMap((c) => cobrosDeContrato(c, datos.cobros, datos.config.c.tarifas, hoy));
  const pendiente = cobros.find((x) => x.estado === 'pendiente');
  const inquilino = await entrar(await correoDe(pendiente.contrato.inq), 'clave-demo-1');
  const r = await inquilino('POST', `/cobros/${pendiente.id}/pagar`, { canal: 'qr' });
  assert.equal(r.codigo, 409);
  assert.match(r.error, /todavía no está conectado/);
  assert.equal((await inquilino('POST', `/cobros/${pendiente.id}/pagar`, { canal: 'transferencia' })).resultado.estado, 'confirmar');
});

test('registro, cambio de clave y permisos por rol', async () => {
  const persona = app.cliente();
  const cuenta = { nombre: 'Ana Prueba', correo: 'Ana@Ejemplo.test', clave: 'clave-larga', rol: 'propietario' };
  assert.equal((await persona('POST', '/acceso/registrarse', { ...cuenta, rol: 'admin' })).codigo, 400, 'nadie se registra como Administración');
  assert.equal((await persona('POST', '/acceso/registrarse', cuenta)).codigo, 200);
  assert.equal((await app.cliente()('POST', '/acceso/registrarse', cuenta)).codigo, 409);

  const { datos, yo } = await persona('GET', '/estado');
  assert.equal(datos.usuarios[yo].nombre, 'Ana Prueba');
  assert.deepEqual(datos.contratos, {});
  assert.equal((await persona('POST', '/acceso/clave', { actual: 'incorrecta', nueva: 'otra-clave-1' })).codigo, 401);
  assert.equal((await persona('POST', '/acceso/clave', { actual: 'clave-larga', nueva: 'otra-clave-1' })).codigo, 200);
  await entrar('ana@ejemplo.test', 'otra-clave-1');
});

test('Administración entra con clave, ve todo y verifica identidades', async () => {
  assert.equal((await app.cliente()('POST', '/acceso/ingresar', { correo: 'admin@alquiler360.test', clave: 'mala' })).codigo, 401);
  const admin = await entrar('admin@alquiler360.test', 'clave-admin-1');
  const { datos, conClave } = await admin('GET', '/estado');
  assert.equal(conClave, true);
  assert.equal(Object.keys(datos.inmuebles).length, 50);
  assert.equal((await admin('GET', '/interesados')).codigo, 200);
  const nueva = Object.values(datos.usuarios).find((u) => u.nombre === 'Ana Prueba');
  assert.equal((await admin('POST', `/usuarios/${nueva.id}/verificar`)).estado.datos.usuarios[nueva.id].verif, true);
});

test('la persona edita sus datos y Administración le da una clave temporal', async () => {
  const persona = await entrar('ana@ejemplo.test', 'otra-clave-1');
  const { yo } = await persona('GET', '/estado');
  const cambiada = await persona('PUT', '/acceso/perfil', { nombre: 'Ana Nueva' });
  assert.deepEqual([cambiada.estado.datos.usuarios[yo].nombre, cambiada.estado.datos.usuarios[yo].verif], ['Ana Nueva', false]);

  assert.equal((await persona('GET', '/usuarios')).codigo, 403);
  assert.equal((await persona('POST', `/usuarios/${yo}/clave`)).codigo, 403);
  const admin = await entrar('admin@alquiler360.test', 'clave-admin-1');
  assert.equal((await admin('POST', '/usuarios/a1/clave')).codigo, 403);
  const { clave } = (await admin('POST', `/usuarios/${yo}/clave`)).resultado;
  assert.equal((await persona('POST', '/tickets', {})).codigo, 401, 'se cierran sus sesiones');
  await entrar('ana@ejemplo.test', clave);
});

test('una app móvil entra con token en lugar de cookie', async () => {
  const pedir = (ruta, opciones) => fetch(`${app.base}/v1${ruta}`, opciones);
  const r = await pedir('/acceso/ingresar', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Cliente': 'movil' },
    body: JSON.stringify({ correo: 'admin@alquiler360.test', clave: 'clave-admin-1' }),
  });
  assert.equal(r.headers.get('set-cookie'), null);
  const { token } = await r.json();
  const con = (t) => pedir('/estado', { headers: { Authorization: `Bearer ${t}` } }).then((x) => x.json());
  assert.equal((await con(token)).yo, 'a1');
  assert.equal((await con('inventado')).yo, '');
});
