// Todas las rutas de la API en un solo lugar. Descripción completa en docs/5-API.md.
import express, { Router } from 'express';
import { bd } from '../base-datos/conexion.js';
import { limiteAcceso, limiteAcciones, limiteFotos, limiteInteresados, limiteRegistro } from '../intermedios/limites.js';
import { ponerCookie, quitarCookie } from '../intermedios/sesion.js';
import { borrarSesion } from '../repositorios/sesiones.js';
import { crearFoto, leerFoto, leerVersion } from '../repositorios/varios.js';
import * as administracion from '../servicios/administracion.js';
import * as acceso from '../servicios/autenticacion.js';
import * as avisos from '../servicios/avisos.js';
import * as cobros from '../servicios/cobros.js';
import * as comisiones from '../servicios/comisiones.js';
import { crearContexto } from '../servicios/contexto.js';
import * as contratos from '../servicios/contratos.js';
import * as encargos from '../servicios/encargos.js';
import * as estadias from '../servicios/estadias.js';
import { leerEstado } from '../servicios/estado.js';
import * as inmuebles from '../servicios/inmuebles.js';
import * as mantenimiento from '../servicios/mantenimiento.js';
import * as mensajes from '../servicios/mensajes.js';
import * as premios from '../servicios/premios.js';
import * as preparaciones from '../servicios/preparaciones.js';
import * as solicitudes from '../servicios/solicitudes.js';
import { nuevoToken } from '../utiles/claves.js';
import { exigir, exigirExiste } from '../utiles/errores.js';
import { esquemas } from '../utiles/validar.js';
import { accion } from './accion.js';

export const api = Router();
const TAMANO_FOTO = '3mb'; // la app ya las reduce antes de subirlas

api.get('/salud', async (req, res) => {
  await bd.query('select 1');
  res.json({ ok: true });
});

// ---------- Fotos (antes de leer JSON, porque llegan como imagen)
const conCuenta = (req, res, siguiente) => {
  exigir(req.usuario, 'Entra con tu cuenta para continuar.', 401);
  siguiente();
};
api.post('/fotos', conCuenta, limiteFotos, express.raw({ type: 'image/jpeg', limit: TAMANO_FOTO }), async (req, res) => {
  const esJpeg = Buffer.isBuffer(req.body) && req.body.length > 100 && req.body[0] === 0xff && req.body[1] === 0xd8;
  exigir(esJpeg, 'Sube la foto en formato JPG.', 400);
  const id = nuevoToken(); // imposible de adivinar
  await crearFoto(bd, { id, usuarioId: req.usuario.id, contenido: req.body });
  res.json({ url: '/api/fotos/' + id });
});
api.get('/fotos/:id', async (req, res) => {
  const contenido = exigirExiste(await leerFoto(bd, req.params.id), 'Esa foto ya no existe.');
  res.set({ 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=31536000, immutable' }).send(Buffer.from(contenido));
});

api.use(express.json({ limit: '200kb' }));

// ---------- Lo que ve cada persona
api.get('/estado', async (req, res) => {
  const conocida = req.query.version;
  if (conocida) {
    const version = await leerVersion(bd);
    const { hoy } = await crearContexto(bd);
    if (conocida === `${version}|${hoy}`) return res.json({ sinCambios: true });
  }
  res.json(await leerEstado(bd, req.usuario));
});

// ---------- Acceso
const abrirSesion = (servicio, esquema) => async (req, res) => {
  const token = await servicio({ bd }, esquema.parse(req.body));
  if (req.token) await borrarSesion(bd, req.token);
  // Una app móvil no usa cookies: pide el token y lo manda después en "Authorization: Bearer ..."
  if (req.get('X-Cliente') === 'movil') return res.json({ ok: true, token });
  ponerCookie(res, token);
  res.json({ ok: true });
};
api.post('/acceso/ingresar', limiteAcceso, abrirSesion(acceso.ingresar, esquemas.ingresar));
api.post('/acceso/registrarse', limiteRegistro, abrirSesion(acceso.registrarse, esquemas.registrarse));
api.post('/acceso/perfil-demo', abrirSesion(acceso.entrarComoPerfil, esquemas.entrarComoPerfil));
api.post('/acceso/salir', async (req, res) => {
  if (req.token) await borrarSesion(bd, req.token);
  quitarCookie(res);
  res.json({ ok: true });
});
api.post('/acceso/clave', limiteAcceso, async (req, res) => {
  exigir(req.usuario, 'Entra con tu cuenta para continuar.', 401);
  await acceso.cambiarClave({ bd, usuario: req.usuario, token: req.token }, esquemas.cambiarClave.parse(req.body));
  res.json({ ok: true });
});

api.put('/acceso/perfil', accion(acceso.editarPerfil, esquemas.perfil, { releer: true }));

api.post('/interesados', limiteInteresados, accion(administracion.registrarInteresado, esquemas.interesado, { publica: true }));

api.use(limiteAcciones);

// ---------- Inmuebles e inventario
api.post('/inmuebles', accion(inmuebles.publicar, esquemas.ficha));
api.put('/inmuebles/:id', accion(inmuebles.editar, esquemas.ficha));
api.delete('/inmuebles/:id', accion(inmuebles.eliminar));
api.post('/inmuebles/:id/estado', accion(inmuebles.cambiarEstado, esquemas.estadoInmueble));
api.put('/inmuebles/:id/cancelacion', accion(inmuebles.cambiarCancelacion, esquemas.cancelacionInmueble));
api.post('/inmuebles/:id/aprobar', accion(inmuebles.aprobar));
api.post('/inmuebles/:id/observar', accion(inmuebles.observar, esquemas.observacion));
api.post('/inmuebles/:id/inventario', accion(inmuebles.agregarAlInventario, esquemas.objeto));
api.delete('/inmuebles/:id/inventario/:objetoId', accion(inmuebles.quitarDelInventario));

// ---------- Solicitudes y visitas
api.post('/solicitudes', accion(solicitudes.solicitar, esquemas.solicitud));
api.post('/solicitudes/:id/aprobar', accion(solicitudes.aprobar));
api.post('/solicitudes/:id/rechazar', accion(solicitudes.rechazar));
api.post('/solicitudes/:id/retirar', accion(solicitudes.retirar));
api.post('/visitas', accion(solicitudes.pedirVisita, esquemas.visita));
api.post('/visitas/:id/confirmar', accion(solicitudes.confirmarVisita));
api.post('/visitas/:id/cancelar', accion(solicitudes.cancelarVisita));

// ---------- Gestor de alquiler
api.post('/encargos', accion(encargos.proponer, esquemas.encargo));
api.put('/encargos/:id', accion(encargos.cambiarPorcentajes, esquemas.porcentajes));
api.post('/encargos/:id/respuesta', accion(encargos.responder, esquemas.respuestaEncargo));
api.post('/encargos/:id/terminar', accion(encargos.terminar));
api.post('/gestores/:id/pagar', accion(comisiones.pagar));

// ---------- Estadías por día o semana
api.post('/estadias', accion(estadias.reservar, esquemas.estadia));
api.post('/estadias/:id/aceptar', accion(estadias.aceptar));
api.post('/estadias/:id/rechazar', accion(estadias.rechazar, esquemas.motivoEstadia));
api.post('/estadias/:id/pagar', accion(estadias.pagar, esquemas.pago));
api.post('/estadias/:id/confirmar', accion(estadias.confirmarPago));
api.post('/estadias/:id/pago-rechazado', accion(estadias.rechazarPago, esquemas.motivoEstadia));
api.post('/estadias/:id/cancelar', accion(estadias.cancelar, esquemas.motivoEstadia));
api.post('/estadias/:id/no-llego', accion(estadias.noLlego));
api.post('/estadias/:id/entrada', accion(estadias.ingresar));
api.post('/estadias/:id/salida', accion(estadias.salir));
api.post('/estadias/:id/devolucion', accion(estadias.devolver));

// ---------- Preparación e insumos
api.post('/preparaciones', accion(preparaciones.crear, esquemas.preparacion));
api.patch('/preparaciones/:id', accion(preparaciones.avanzar, esquemas.avancePreparacion));
api.post('/preparaciones/:id/terminar', accion(preparaciones.terminar, esquemas.finPreparacion));
api.put('/inmuebles/:id/insumos', accion(preparaciones.guardarInsumos, esquemas.insumos));

// ---------- Contratos y actas
api.post('/contratos/:id/firmar', accion(contratos.firmar, esquemas.firma));
api.post('/contratos/:id/garantia', accion(contratos.registrarGarantia));
api.post('/contratos/:id/cancelar', accion(contratos.cancelar, esquemas.cancelacion));
api.post('/contratos/:id/renovacion', accion(contratos.proponerRenovacion, esquemas.renovacion));
api.post('/contratos/:id/renovacion/respuesta', accion(contratos.responderRenovacion, esquemas.respuestaRenovacion));
api.post('/contratos/:id/salida', accion(contratos.iniciarSalida, esquemas.salida));
api.post('/contratos/:id/devolucion', accion(contratos.registrarDevolucion));
api.delete('/contratos/:id/salida', accion(contratos.anularSalida));
api.post('/contratos/:id/salida/mediar', accion(contratos.mediarSalida, esquemas.mediacion));
api.patch('/contratos/:id/acta', accion(contratos.revisarObjetos, esquemas.acta));
api.post('/contratos/:id/acta/conformidad', accion(contratos.aceptarActa));

// ---------- Cobros y mora
api.post('/cobros/:id/pagar', accion(cobros.pagar, esquemas.pago));
api.post('/cobros/:id/confirmar', accion(cobros.confirmarIngreso));
api.post('/cobros/:id/rechazar', accion(cobros.rechazarIngreso, esquemas.pagoRechazado));
api.post('/cobros/:id/acuerdo', accion(cobros.proponerAcuerdo, esquemas.acuerdo));
api.post('/cobros/:id/acuerdo/respuesta', accion(cobros.responderAcuerdo, esquemas.respuestaAcuerdo));
api.post('/cobros/:id/gestiones', accion(cobros.registrarGestion, esquemas.gestion));
api.post('/cobros/:id/factura', accion(cobros.registrarFactura, esquemas.factura));

// ---------- Mantenimiento, mensajes y premios
api.post('/tickets', accion(mantenimiento.reportar, esquemas.ticket));
api.post('/tickets/:id/asignar', accion(mantenimiento.asignar, esquemas.asignar));
api.post('/tickets/:id/resolver', accion(mantenimiento.resolver, esquemas.resolver));
api.post('/conversaciones/:id/mensajes', accion(mensajes.escribir, esquemas.mensaje));
api.post('/premios/:id/canjear', accion(premios.canjear));
api.post('/canjes/:id/entregar', accion(premios.entregar));

// ---------- Notificaciones
api.post('/avisos/leer', accion(avisos.marcarLeidos));
api.put('/dispositivos', conCuenta, async (req, res) => {
  await avisos.registrarDispositivo({ bd, usuario: req.usuario, token: req.token }, esquemas.dispositivo.parse(req.body));
  res.json({ ok: true });
});

// ---------- Administración
api.put('/tarifas', accion(administracion.guardarTarifas, esquemas.tarifas));
api.delete('/tarifas', accion(administracion.restaurarTarifas));
api.post('/usuarios/:id/verificar', accion(administracion.verificarIdentidad));
api.post('/usuarios/:id/clave', accion(acceso.restablecerClave));
api.get('/usuarios', conCuenta, async (req, res) => {
  res.json(await administracion.listarCuentas(await crearContexto(bd, req.usuario)));
});
api.get('/interesados', conCuenta, async (req, res) => {
  res.json(await administracion.listarInteresados(await crearContexto(bd, req.usuario)));
});

// ---------- Solo en la demo
api.post('/demo/tiempo', accion(administracion.moverFecha, esquemas.tiempo));
api.post('/demo/pruebas/:id', accion(administracion.anotarPrueba, esquemas.prueba, { publica: true }));
api.post('/demo/reiniciar', accion(administracion.reiniciarDemo, null, { publica: true }));
