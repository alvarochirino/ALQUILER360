import { hayContratoEnCurso, tieneContratos } from '../repositorios/contratos.js';
import { actualizarFicha, actualizarInmueble, agregarObjeto, crearInmueble, eliminarInmueble, quitarObjeto, tomarInmueble } from '../repositorios/inmuebles.js';
import { hayEstadias } from '../repositorios/estadias.js';
import { existenFotos } from '../repositorios/varios.js';
import { nuevoId } from '../utiles/claves.js';
import { exigir, exigirExiste, exigirPermiso } from '../utiles/errores.js';
import { avisar, avisarAdministracion } from './avisos.js';

const PLAZO_OPCION = 36; // meses, si el propietario no indica otro

const tomar = async (bd, id) => exigirExiste(await tomarInmueble(bd, id), 'Ese inmueble ya no existe.');
/** @param conGestor también puede hacerlo el gestor con encargo activo */
async function tomarPropio({ bd, usuario }, id, conGestor = true) {
  const inmueble = await tomar(bd, id);
  exigirPermiso(inmueble.dueno === usuario.id || (conGestor && inmueble.gestor === usuario.id), 'Este inmueble es de otra persona.');
  return inmueble;
}
async function revisarFicha(bd, ficha) {
  exigir(!ficha.mods.includes('opcion') || ficha.opcion?.precio > 0, 'Indica el precio de compra.', 400);
  exigir(!ficha.mods.includes('dia') || ficha.precioDia > 0, 'Indica el precio por noche.', 400);
  exigir(!ficha.mods.includes('dia') || !['oficina', 'local'].includes(ficha.tipo), 'Las oficinas y locales no se alquilan por días.', 400);
  const subidas = ficha.fotos.filter((f) => f.startsWith('/api/fotos/')).map((f) => f.slice('/api/fotos/'.length));
  exigir(await existenFotos(bd, subidas), 'Una de las fotos ya no existe. Quítala y vuelve a agregarla.', 400);
}
const PRECIOS = ['canon', 'expensas', 'garantia', 'precioDia', 'precioSemana', 'deposito'];
const conOpcion = (ficha, plazo) => ({ ...ficha, opcion: ficha.mods.includes('opcion') ? { ...ficha.opcion, plazo } : null });

/** Una ficha nueva entra en revisión: no se muestra hasta que el equipo la apruebe. */
export async function publicar(ctx, ficha) {
  const { bd, usuario, hoy } = ctx;
  exigirPermiso(usuario.rol === 'propietario', 'Para publicar, entra como propietario.');
  await revisarFicha(bd, ficha);
  const id = nuevoId('p');
  await crearInmueble(bd, { ...conOpcion(ficha, PLAZO_OPCION), id, dueno: usuario.id, estado: 'revision', verificado: false, disponible: hoy, inventario: [] });
  await avisarAdministracion(bd, { titulo: 'Ficha por revisar', texto: ficha.titulo, ruta: 'verificacion' });
  return { id };
}

/** Cancelación propia de este inmueble; con null usa la general. Las reservas ya hechas conservan la suya. */
export async function cambiarCancelacion({ bd, usuario }, { id, dias, noches }) {
  const p = await tomar(bd, id);
  exigirPermiso(p.dueno === usuario.id || usuario.rol === 'admin', 'La política la define el propietario o Administración.');
  await actualizarInmueble(bd, id, { cancel_dias: dias, cancel_noches: noches });
  await avisar(bd, [p.dueno, p.gestor].filter((x) => x !== usuario.id), { titulo: 'Cambió la cancelación', texto: `${p.titulo}: revisa la nueva política para reservas por días.`, ruta: 'ficha-' + id });
}

const UBICACION = ['tipo', 'zona', 'dir', 'lat', 'lng'];
const EN_CONTRATO = ['reservado', 'alquilado'];

/**
 * Una ficha observada vuelve sola a la cola de revisión. Una ya aprobada también vuelve si cambia
 * lo que el equipo verificó: ubicación, tipo o fotos nuevas. El precio y los textos se cambian libremente.
 */
export async function editar(ctx, { id, ...ficha }) {
  const { bd } = ctx;
  const actual = await tomarPropio(ctx, id);
  await revisarFicha(bd, ficha);
  const cambiaPrecio = PRECIOS.some((c) => (ficha[c] || 0) !== (actual[c] || 0)) || (ficha.opcion?.precio || 0) !== (actual.opcion?.precio || 0);
  exigirPermiso(actual.dueno === ctx.usuario.id || !cambiaPrecio, 'Los precios los cambia el propietario. Escríbele tu propuesta.');
  const mudada = UBICACION.some((c) => ficha[c] !== actual[c]);
  const enContrato = EN_CONTRATO.includes(actual.estado);
  exigir(!(mudada && enContrato), 'Hay un contrato en curso: no se puede cambiar el tipo ni la ubicación.');
  await actualizarFicha(bd, id, conOpcion(ficha, actual.opcion?.plazo || PLAZO_OPCION));

  const porRevisar = mudada || ficha.fotos.some((f) => !actual.fotos.includes(f));
  const aRevision = actual.estado === 'observado' || (porRevisar && !enContrato && actual.estado !== 'revision');
  if (aRevision) await actualizarInmueble(bd, id, { estado: 'revision', verificado: false });
  else if (porRevisar) await actualizarInmueble(bd, id, { verificado: false }); // se revisa al terminar el contrato
  if (aRevision) await avisarAdministracion(bd, { titulo: 'Ficha por revisar', texto: ficha.titulo, ruta: 'verificacion' });
  return { id, aRevision };
}

/** El propietario pausa, pone en mantenimiento o vuelve a publicar. */
export async function cambiarEstado(ctx, { id, estado }) {
  const { estado: actual, verificado } = await tomarPropio(ctx, id);
  const permitido = estado === 'publicado' ? ['pausado', 'mantenimiento'].includes(actual) && verificado : actual === 'publicado';
  exigir(permitido, 'El estado del inmueble cambió. Actualiza la pantalla e intenta otra vez.');
  await actualizarInmueble(ctx.bd, id, { estado });
}

/** Solo si nunca tuvo un contrato: el historial de alquileres no se borra. */
export async function eliminar(ctx, { id }) {
  const { estado } = await tomarPropio(ctx, id, false);
  exigir(['revision', 'observado', 'pausado'].includes(estado), 'Pausa la publicación antes de eliminarla.');
  exigir(!(await tieneContratos(ctx.bd, id)) && !(await hayEstadias(ctx.bd, id)), 'Este inmueble tiene alquileres registrados. Puedes dejarlo pausado.');
  await eliminarInmueble(ctx.bd, id);
}

export async function aprobar({ bd, usuario }, { id }) {
  exigirPermiso(usuario.rol === 'admin');
  const p = await tomar(bd, id);
  exigir(p.estado === 'revision', 'Esta ficha ya no está en revisión.');
  await actualizarInmueble(bd, id, { estado: 'publicado', verificado: true, observacion: '' });
  await avisar(bd, [p.dueno, p.gestor], { titulo: 'Ficha publicada', texto: `${p.titulo} ya se muestra en el buscador.`, ruta: 'inmuebles' });
}
export async function observar({ bd, usuario }, { id, observacion }) {
  exigirPermiso(usuario.rol === 'admin');
  const p = await tomar(bd, id);
  exigir(p.estado === 'revision', 'Esta ficha ya no está en revisión.');
  await actualizarInmueble(bd, id, { estado: 'observado', observacion });
  await avisar(bd, [p.dueno, p.gestor], { titulo: 'Ficha con observaciones', texto: observacion, ruta: 'inmuebles' });
}

async function exigirInventarioLibre(bd, id) {
  exigir(!(await hayContratoEnCurso(bd, id)), 'Hay un contrato en curso: el inventario no se puede cambiar.');
}
export async function agregarAlInventario(ctx, { id, ...objeto }) {
  await tomarPropio(ctx, id);
  await exigirInventarioLibre(ctx.bd, id);
  await agregarObjeto(ctx.bd, id, { id: nuevoId('o'), ...objeto });
}
export async function quitarDelInventario(ctx, { id, objetoId }) {
  await tomarPropio(ctx, id);
  await exigirInventarioLibre(ctx.bd, id);
  await quitarObjeto(ctx.bd, id, objetoId);
}

