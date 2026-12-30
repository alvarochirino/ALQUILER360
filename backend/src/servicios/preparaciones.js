// Dejar listo un inmueble entre un alquiler y el siguiente: limpieza, revisión y reposición de insumos.
import { TAREAS_PREPARACION } from '@alquiler360/compartido/catalogos.js';
import { bs } from '@alquiler360/compartido/formato.js';
import { crearComision, encargoActivo } from '../repositorios/encargos.js';
import * as repo from '../repositorios/estadias.js';
import { actualizarInmueble, tomarInmueble } from '../repositorios/inmuebles.js';
import { existenFotos } from '../repositorios/varios.js';
import { nuevoId } from '../utiles/claves.js';
import { exigir, exigirExiste, exigirPermiso } from '../utiles/errores.js';
import { avisar, avisarAdministracion } from './avisos.js';

const centavos = (n) => Math.round(n * 100) / 100;

/** Abre la preparación. La hace el gestor y, si no hay, el propietario. */
export async function abrir({ bd, hoy }, p, { estadia, contrato, base = 0 }) {
  if (await repo.preparacionAbierta(bd, p.id)) return;
  const encargo = await encargoActivo(bd, p.id);
  const responsable = encargo?.gestor || p.dueno;
  const id = nuevoId('l');
  await repo.crearPreparacion(bd, { id, inm: p.id, estadia, contrato, responsable, base, fecha: hoy, tareas: TAREAS_PREPARACION.map((t) => ({ ...t, hecha: false })) });
  await avisar(bd, [responsable], { titulo: 'Inmueble por preparar', texto: `${p.titulo}: déjalo listo para el próximo alquiler.`, ruta: 'preparacion-' + id });
  return id;
}

/** Fuera de una salida, por ejemplo antes del primer huésped. No genera honorario. */
export async function crear(ctx, { inmueble }) {
  const p = exigirExiste(await tomarInmueble(ctx.bd, inmueble), 'Ese inmueble ya no existe.');
  exigirPermiso([p.dueno, p.gestor].includes(ctx.usuario.id), 'Este inmueble es de otra persona.');
  exigir(['publicado', 'mantenimiento', 'pausado'].includes(p.estado), 'El inmueble está en revisión o alquilado.');
  const abiertas = (await repo.estadiasAbiertas(ctx.bd, [p.id]))[p.id] || [];
  exigir(!abiertas.some((e) => e.estado === 'encurso'), 'Hay un huésped dentro.');
  const id = await abrir(ctx, p, {});
  exigir(id, 'Ya hay una preparación en curso.');
  return { id };
}

async function tomar({ bd, usuario }, id) {
  const l = exigirExiste(await repo.tomarPreparacion(bd, id), 'Esa preparación ya no existe.');
  const p = await tomarInmueble(bd, l.inm);
  exigirPermiso([l.responsable, p.dueno].includes(usuario.id), 'Esta preparación es de otra persona.');
  exigir(l.estado !== 'lista', 'Esta preparación ya terminó.');
  return { l, p };
}

/** Guarda el avance: tareas hechas, fotos y nota. */
export async function avanzar(ctx, { id, tareas = {}, fotos, nota }) {
  const { bd } = ctx;
  const { l } = await tomar(ctx, id);
  if (fotos) exigir(await existenFotos(bd, fotos.map((f) => f.replace('/api/fotos/', ''))), 'La foto ya no existe. Vuelve a subirla.', 400);
  await repo.actualizarPreparacion(bd, id, {
    estado: 'proceso',
    tareas: JSON.stringify(l.tareas.map((t) => ({ ...t, hecha: tareas[t.id] ?? t.hecha }))),
    ...(fotos && { fotos }),
    ...(nota != null && { nota }),
  });
}

/**
 * Cierra la preparación y habilita el inmueble. Exige todas las tareas y que los insumos lleguen al mínimo.
 * El honorario y las compras se suman a lo que cobra el gestor.
 */
export async function terminar(ctx, { id, insumos, gastos, danos, nota }) {
  const { bd, hoy, usuario } = ctx;
  const { l, p } = await tomar(ctx, id);
  const faltan = l.tareas.filter((t) => !t.hecha).length;
  exigir(!faltan, `Faltan ${faltan} ${faltan === 1 ? 'tarea' : 'tareas'} por marcar.`);
  const lista = ((await repo.leerInsumos(bd, [p.id]))[p.id] || []).map((x) => ({ ...x, stock: insumos[x.id] ?? x.stock }));
  const bajo = lista.find((x) => x.stock < x.minimo);
  exigir(!bajo, bajo && `Falta reponer ${bajo.nombre}: hay ${bajo.stock} y el mínimo es ${bajo.minimo}.`);
  const estadia = l.estadia ? await repo.tomarEstadia(bd, l.estadia) : null;
  exigir(!danos || estadia, 'Los daños de un contrato se registran en su acta de salida.', 400);
  exigir(!danos || danos <= estadia.deposito, `El descuento no puede pasar del depósito de ${bs(estadia?.deposito)}.`, 400);
  exigir(!danos || nota, 'Explica qué se dañó: lo verá el huésped.', 400);
  exigir(!danos || l.fotos.length, 'Agrega al menos una foto del daño.', 400);

  await repo.guardarInsumos(bd, p.id, lista);
  const encargo = await encargoActivo(bd, p.id);
  const esGestor = encargo?.gestor === l.responsable;
  const honorario = esGestor ? centavos((l.base * encargo.preparacion) / 100) : 0;
  await repo.actualizarPreparacion(bd, id, { estado: 'lista', terminada: hoy, honorario, gastos, nota });
  if (esGestor) {
    const datos = { gestor: encargo.gestor, inm: p.id, origenId: id, fecha: hoy };
    if (honorario) await crearComision(bd, { ...datos, id: nuevoId('m'), origen: 'preparacion', concepto: 'Preparación del inmueble', monto: honorario });
    if (gastos) await crearComision(bd, { ...datos, id: nuevoId('m'), origen: 'gastos', concepto: 'Reembolso de insumos', monto: gastos });
  }
  if (estadia) {
    const devolucion = centavos(estadia.deposito - danos);
    await repo.actualizarEstadia(bd, estadia.id, { danos, devolucion }, hoy, danos ? `Se descuentan ${bs(danos)} del depósito: ${nota}` : 'Inmueble revisado, sin daños');
    if (estadia.deposito) await avisar(bd, [estadia.inq], { titulo: 'Tu depósito', texto: danos ? `Se descontaron ${bs(danos)}: ${nota}. Se devolverán ${bs(devolucion)}.` : `Todo en orden. Se devolverán ${bs(devolucion)}.`, ruta: 'estadia-' + estadia.id });
    if (devolucion) await avisarAdministracion(bd, { titulo: 'Depósito por devolver', texto: `${bs(devolucion)} de la estadía en ${p.titulo}.`, ruta: 'pagos' });
  }
  // Tras un contrato el inmueble estaba en mantenimiento: ahora vuelve a ofrecerse
  if (l.contrato && p.estado === 'mantenimiento') await actualizarInmueble(bd, p.id, { estado: p.verificado ? 'publicado' : 'revision', disponible: hoy });
  await avisar(bd, [p.dueno, p.gestor].filter((x) => x !== usuario.id), { titulo: 'Inmueble listo', texto: `${p.titulo} ya puede recibir a la siguiente persona.`, ruta: 'preparacion-' + id });
}

/** Lista de insumos del inmueble, con lo que hay y el mínimo para recibir a alguien. */
export async function guardarInsumos({ bd, usuario }, { id, insumos }) {
  const p = exigirExiste(await tomarInmueble(bd, id), 'Ese inmueble ya no existe.');
  exigirPermiso([p.dueno, p.gestor].includes(usuario.id), 'Este inmueble es de otra persona.');
  await repo.guardarInsumos(bd, id, insumos.map((x) => ({ ...x, id: x.id || nuevoId('i') })));
}
