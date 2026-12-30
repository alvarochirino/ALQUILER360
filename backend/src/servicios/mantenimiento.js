import { bs } from '@alquiler360/compartido/formato.js';
import { tomarContrato } from '../repositorios/contratos.js';
import * as repo from '../repositorios/tickets.js';
import { existenFotos } from '../repositorios/varios.js';
import { nuevoId } from '../utiles/claves.js';
import { exigir, exigirExiste, exigirPermiso } from '../utiles/errores.js';
import { avisar } from './avisos.js';

export async function reportar({ bd, usuario, hoy }, { contrato, titulo, detalle, area, urgencia, fotos }) {
  const c = exigirExiste(await tomarContrato(bd, contrato), 'Ese contrato ya no existe.');
  exigirPermiso([c.inq, c.dueno, c.gestor].includes(usuario.id), 'Este contrato es de otras personas.');
  exigir(c.estado === 'activo', 'Solo se reportan problemas en contratos activos.');
  exigir(await existenFotos(bd, fotos.map((f) => f.replace('/api/fotos/', ''))), 'La foto ya no existe. Vuelve a subirla.', 400);
  const id = nuevoId('t');
  await repo.crearTicket(bd, { id, con: c.id, titulo, detalle, area, urg: urgencia, estado: 'abierto', costo: 0, paga: 'propietario', fecha: hoy, fotos, hist: [[hoy, 'Reportado por ' + usuario.nombre]] });
  await avisar(bd, [c.inq, c.gestor || c.dueno].filter((x) => x !== usuario.id), { titulo: urgencia === 'alta' ? 'Reporte urgente' : 'Nuevo reporte', texto: titulo, ruta: 'mantenimiento' });
  return { id };
}

async function tomarParaAtender({ bd, usuario }, id, estado) {
  const t = exigirExiste(await repo.tomarTicket(bd, id), 'Ese reporte ya no existe.');
  const c = await tomarContrato(bd, t.con);
  exigirPermiso(usuario.rol === 'admin' || [c.dueno, c.gestor].includes(usuario.id), 'Atiende el propietario, su gestor o Administración.');
  exigir(t.estado === estado, 'El reporte cambió de estado. Actualiza la pantalla.');
  return { t, c };
}
export async function asignar(ctx, { id, tecnico, costo, paga }) {
  const { t, c } = await tomarParaAtender(ctx, id, 'abierto');
  await repo.actualizarTicket(ctx.bd, id, { estado: 'proceso', costo, paga });
  await repo.anotarTicket(ctx.bd, id, ctx.hoy, `${tecnico} asignado, costo estimado ${bs(costo)}`);
  await avisar(ctx.bd, [c.inq], { titulo: 'Reporte en proceso', texto: `${t.titulo}: ${tecnico} lo atenderá.`, ruta: 'mantenimiento' });
}
export async function resolver(ctx, { id, costo, nota }) {
  const { t, c } = await tomarParaAtender(ctx, id, 'proceso');
  await repo.actualizarTicket(ctx.bd, id, { estado: 'resuelto', costo });
  await repo.anotarTicket(ctx.bd, id, ctx.hoy, `Resuelto: ${nota}`);
  await avisar(ctx.bd, [c.inq, c.dueno].filter((x) => x !== ctx.usuario.id), { titulo: 'Reporte resuelto', texto: `${t.titulo}: ${nota}`, ruta: 'mantenimiento' });
}
