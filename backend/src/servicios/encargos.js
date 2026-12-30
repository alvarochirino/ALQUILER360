// Un propietario encarga su inmueble a un gestor, que lo ofrece, recibe a los huéspedes y lo prepara.
import { porcentaje } from '@alquiler360/compartido/formato.js';
import * as repo from '../repositorios/encargos.js';
import { actualizarPreparacion, preparacionAbierta } from '../repositorios/estadias.js';
import { tomarInmueble } from '../repositorios/inmuebles.js';
import { buscarUsuario } from '../repositorios/usuarios.js';
import { nuevoId } from '../utiles/claves.js';
import { exigir, exigirExiste, exigirPermiso } from '../utiles/errores.js';
import { crearMensaje } from './avisos.js';

/** El propietario propone; el encargo empieza cuando el gestor acepta. */
export async function proponer({ bd, usuario, hoy }, { inmueble, gestor, comision, preparacion, mensaje }) {
  const p = exigirExiste(await tomarInmueble(bd, inmueble), 'Ese inmueble ya no existe.');
  exigirPermiso(p.dueno === usuario.id, 'Solo el propietario puede encargar su inmueble.');
  const persona = exigirExiste(await buscarUsuario(bd, gestor), 'Ese gestor ya no existe.');
  exigir(persona.rol === 'gestor', 'Esa persona no es gestora de alquiler.', 400);
  exigir(!(await repo.hayEncargoVigente(bd, p.id)), 'Este inmueble ya tiene un gestor o una propuesta sin responder.');
  const id = nuevoId('e');
  await repo.crearEncargo(bd, { id, inm: p.id, gestor, comision, preparacion, mensaje, estado: 'propuesto', fecha: hoy });
  await crearMensaje(bd, { encargo: id }, usuario.id, hoy, `Te propongo gestionar "${p.titulo}": ${porcentaje(comision)} por alquilarlo y ${porcentaje(preparacion)} por dejarlo listo. ${mensaje}`.trim());
  return { id };
}

/** El propietario corrige su propuesta; Administración también puede ajustar un encargo activo. Vale para lo que se cobre desde ahora. */
export async function cambiarPorcentajes({ bd, usuario, hoy }, { id, comision, preparacion }) {
  const e = exigirExiste(await repo.tomarEncargo(bd, id), 'Ese encargo ya no existe.');
  const p = await tomarInmueble(bd, e.inm);
  const admin = usuario.rol === 'admin';
  exigirPermiso(admin || p.dueno === usuario.id, 'Los porcentajes los cambia el propietario o Administración.');
  exigir(e.estado === 'propuesto' || (admin && e.estado === 'activo'), e.estado === 'activo' ? 'El encargo ya está aceptado: pide el cambio a Administración.' : 'Este encargo ya terminó.');
  await repo.actualizarEncargo(bd, id, { comision, preparacion });
  await crearMensaje(bd, { encargo: id }, usuario.id, hoy, `Porcentajes actualizados: ${porcentaje(comision)} por alquilarlo y ${porcentaje(preparacion)} por dejarlo listo.`);
}

async function tomar({ bd, usuario }, id) {
  const e = exigirExiste(await repo.tomarEncargo(bd, id), 'Ese encargo ya no existe.');
  const p = await tomarInmueble(bd, e.inm);
  exigirPermiso([e.gestor, p.dueno].includes(usuario.id), 'Este encargo es de otras personas.');
  return { e, p };
}
export async function responder(ctx, { id, acepta }) {
  const { bd, usuario, hoy } = ctx;
  const { e, p } = await tomar(ctx, id);
  exigirPermiso(e.gestor === usuario.id, 'Debe responder el gestor.');
  exigir(e.estado === 'propuesto', 'Esta propuesta ya fue respondida.');
  await repo.actualizarEncargo(bd, id, acepta ? { estado: 'activo', fecha: hoy } : { estado: 'rechazado', fin: hoy });
  await crearMensaje(bd, { encargo: id }, usuario.id, hoy, acepta ? `Acepto gestionar "${p.titulo}".` : 'Gracias, pero esta vez no puedo tomar el encargo.');
  const abierta = acepta && (await preparacionAbierta(bd, p.id));
  if (abierta) await actualizarPreparacion(bd, abierta.id, { responsable_id: e.gestor });
}
/** Cualquiera de los dos puede terminar. Lo ya ganado por el gestor se mantiene. */
export async function terminar(ctx, { id }) {
  const { bd, usuario, hoy } = ctx;
  const { e, p } = await tomar(ctx, id);
  exigir(['propuesto', 'activo'].includes(e.estado), 'Este encargo ya terminó.');
  await repo.actualizarEncargo(bd, id, { estado: 'terminado', fin: hoy });
  const abierta = await preparacionAbierta(bd, p.id);
  if (abierta) await actualizarPreparacion(bd, abierta.id, { responsable_id: p.dueno }); // el inmueble vuelve a manos del propietario
  await crearMensaje(bd, { encargo: id }, usuario.id, hoy, e.estado === 'activo' ? 'Terminé el encargo de este inmueble.' : 'Retiré la propuesta.');
}
