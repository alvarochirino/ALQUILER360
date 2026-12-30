// Modo demo (ACCESO_DEMO=true): recorre un alquiler de punta a punta.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { fotoLiviana } from '@alquiler360/compartido/catalogos.js';
import { encender } from './ayuda.js';

let app;
before(async () => (app = await encender({ ACCESO_DEMO: 'true' })));
after(() => app.apagar());

const bien = (r) => {
  assert.equal(r.codigo, 200, r.error);
  return r;
};
async function como(id) {
  const pedir = app.cliente();
  bien(await pedir('POST', '/acceso/perfil-demo', { id }));
  return pedir;
}

test('carga 50 unidades, 43 usuarios y el caso completo', async () => {
  const { datos } = bien(await app.cliente()('GET', '/estado'));
  const cantidad = Object.fromEntries(Object.entries(datos).map(([k, v]) => [k, Object.keys(v).length]));
  assert.deepEqual(
    {
      usuarios: cantidad.usuarios,
      inmuebles: cantidad.inmuebles,
      contratos: cantidad.contratos,
      cobros: cantidad.cobros,
      solicitudes: cantidad.solicitudes,
    },
    { usuarios: 43, inmuebles: 50, contratos: 23, cobros: 141, solicitudes: 29 },
  );
});

test('solicitud, contrato, firma, garantía, entrega, pago, salida y cierre', async () => {
  const { datos, hoy } = await app.cliente()('GET', '/estado');
  const p = Object.values(datos.inmuebles).find((x) => x.estado === 'publicado' && x.inventario.length && x.disponible <= hoy);
  const inq = Object.values(datos.usuarios).find((u) => u.rol === 'inquilino');
  const inquilino = await como(inq.id);
  const dueno = await como(p.dueno);

  const solicitud = { inmueble: p.id, modalidad: p.mods[0], desde: hoy, meses: Math.max(12, p.minMeses), personas: 1, mensaje: 'Hola' };
  const s = bien(await inquilino('POST', '/solicitudes', solicitud)).resultado.id;
  assert.equal((await inquilino('POST', '/solicitudes', solicitud)).codigo, 409, 'no se repite la solicitud');
  assert.equal((await inquilino('POST', `/solicitudes/${s}/aprobar`)).codigo, 403, 'solo aprueba el propietario');
  const c = bien(await dueno('POST', `/solicitudes/${s}/aprobar`)).resultado.id;

  assert.equal((await dueno('POST', `/contratos/${c}/firmar`, { nombre: 'Otra persona' })).codigo, 400);
  bien(await dueno('POST', `/contratos/${c}/firmar`, { nombre: datos.usuarios[p.dueno].nombre }));
  assert.equal(bien(await inquilino('POST', `/contratos/${c}/firmar`, { nombre: inq.nombre })).resultado.estado, 'entrega');

  assert.equal((await inquilino('POST', `/contratos/${c}/acta/conformidad`)).codigo, 409, 'falta revisar el inventario');
  const objetos = Object.fromEntries(p.inventario.map((o) => [o.id, { estado: 0 }]));
  bien(await inquilino('PATCH', `/contratos/${c}/acta`, { objetos }));
  assert.equal((await inquilino('POST', `/contratos/${c}/acta/conformidad`)).codigo, 409, 'falta la garantía');
  bien(await inquilino('POST', `/contratos/${c}/garantia`));
  bien(await inquilino('POST', `/contratos/${c}/acta/conformidad`));
  const activo = bien(await dueno('POST', `/contratos/${c}/acta/conformidad`));
  assert.equal(activo.resultado.estado, 'activo');
  assert.equal(activo.estado.datos.inmuebles[p.id].estado, 'alquilado');

  assert.equal(bien(await inquilino('POST', `/cobros/${c}-1/pagar`, { canal: 'transferencia' })).resultado.estado, 'confirmar');
  assert.equal((await inquilino('POST', `/cobros/${c}-1/confirmar`)).codigo, 403, 'solo confirma Administración');
  bien(await (await como('a1'))('POST', `/cobros/${c}-1/confirmar`));
  assert.equal((await inquilino('POST', `/cobros/${c}-1/pagar`, { canal: 'qr' })).codigo, 409, 'no se paga dos veces');

  bien(await inquilino('POST', `/contratos/${c}/salida`, {}));
  const [primero] = p.inventario;
  bien(await inquilino('PATCH', `/contratos/${c}/acta`, { objetos: { ...objetos, [primero.id]: { estado: 4 } } })); // falta
  bien(await inquilino('POST', `/contratos/${c}/acta/conformidad`));
  const { estado } = bien(await dueno('POST', `/contratos/${c}/acta/conformidad`));
  const cerrado = estado.datos.contratos[c];
  assert.equal(cerrado.estado, 'cerrado');
  const { danos, deuda, devuelto } = cerrado.liquidacion;
  assert.equal(danos, primero.valor * primero.cant);
  assert.ok(Math.abs(devuelto - Math.max(0, cerrado.garantia - danos - deuda)) < 0.02);
  assert.equal(estado.datos.inmuebles[p.id].estado, 'publicado');
});

test('dos personas no pueden quedarse con el mismo inmueble', async () => {
  const { datos } = await app.cliente()('GET', '/estado');
  const abiertas = Object.values(datos.solicitudes).filter((s) => s.estado === 'enviada' && datos.inmuebles[s.inm].estado === 'publicado');
  const [a, b] = abiertas.map((s) => [s, abiertas.find((x) => x.id !== s.id && x.inm === s.inm)]).find(([, otra]) => otra);
  const dueno = await como(datos.inmuebles[a.inm].dueno);
  const codigos = (await Promise.all([a, b].map((s) => dueno('POST', `/solicitudes/${s.id}/aprobar`)))).map((r) => r.codigo);
  assert.deepEqual(codigos.sort(), [200, 409]);
});

test('los interesados no se muestran a quien entró sin clave', async () => {
  const visitante = app.cliente();
  const datos = { nombre: 'Prueba', contacto: '70000000', perfil: 'otro', acepta: true };
  assert.equal((await visitante('POST', '/interesados', { ...datos, acepta: false })).codigo, 400);
  bien(await visitante('POST', '/interesados', datos));
  assert.equal((await (await como('a1'))('GET', '/interesados')).codigo, 403);
});

test('la demo no acepta cuentas reales y se puede reiniciar', async () => {
  const visitante = app.cliente();
  assert.equal(
    (await visitante('POST', '/acceso/registrarse', { nombre: 'Real', correo: 'real@ejemplo.test', clave: 'clave-larga', rol: 'inquilino' })).codigo,
    403,
  );
  bien(await visitante('POST', '/demo/reiniciar'));
  assert.equal(Object.keys((await visitante('GET', '/estado')).datos.contratos).length, 23);
});

test('cada foto de los datos de prueba existe, con su versión liviana', async () => {
  const { datos } = bien(await app.cliente()('GET', '/estado'));
  const publica = new URL('../../frontend/public/', import.meta.url);
  const fotos = new Set(Object.values(datos.inmuebles).flatMap((p) => p.fotos));
  const faltan = [...fotos].flatMap((f) => [f, fotoLiviana(f)]).filter((f) => !existsSync(new URL(f, publica)));
  assert.deepEqual(faltan, []);
});
