import { TARIFAS_BASE } from '@alquiler360/compartido/catalogos.js';
import { hoyEnBolivia } from '@alquiler360/compartido/fechas.js';
import { configuracion } from '../configuracion.js';
import { cargarBaseDePrueba } from '../datos-demo/cargar.js';
import { buscarUsuario, leerCuentas } from '../repositorios/usuarios.js';
import { crearInteresado, guardarConfiguracion, guardarPrueba, leerInteresados } from '../repositorios/varios.js';
import { exigirExiste, exigirPermiso } from '../utiles/errores.js';
import { actualizar } from '../utiles/sql.js';
import { avisar } from './avisos.js';
import { recordar } from './recordatorios.js';

const soloAdmin = ({ usuario }) => exigirPermiso(usuario?.rol === 'admin', 'Esta acción es solo de Administración.');
const soloDemo = () => exigirPermiso(configuracion.accesoDemo, 'Esta función existe solo en la demo.');

/** Afecta fichas y cobros pendientes; lo ya pagado conserva su tarifa. */
export async function guardarTarifas(ctx, tarifas) {
  soloAdmin(ctx);
  await guardarConfiguracion(ctx.bd, { ...ctx.config, tarifas });
}
export const restaurarTarifas = (ctx) => guardarTarifas(ctx, { ...TARIFAS_BASE });

export async function verificarIdentidad(ctx, { id }) {
  soloAdmin(ctx);
  exigirExiste(await buscarUsuario(ctx.bd, id), 'Esa persona ya no existe.');
  await actualizar(ctx.bd, 'usuarios', id, { verificado: true });
  await avisar(ctx.bd, [id], { titulo: 'Identidad verificada', texto: 'Tu perfil ya muestra la verificación.', ruta: 'cuenta' });
}

// ---------- Interesados: son personas reales, por eso se exige haber entrado con clave
export const registrarInteresado = ({ bd }, datos) => crearInteresado(bd, { ...datos, fecha: hoyEnBolivia() });
export async function listarInteresados(ctx) {
  soloAdmin(ctx);
  exigirPermiso(ctx.usuario.con_clave, 'Para ver a los interesados, entra como Administración con correo y clave.');
  return leerInteresados(ctx.bd);
}

export async function listarCuentas(ctx) {
  soloAdmin(ctx);
  exigirPermiso(ctx.usuario.con_clave, 'Para ver las cuentas, entra como Administración con correo y clave.');
  return leerCuentas(ctx.bd);
}

// ---------- Solo en la demo
/** Adelanta la fecha para probar vencimientos y mora; con 0 vuelve a hoy. */
export async function moverFecha(ctx, { dias }) {
  soloDemo();
  soloAdmin(ctx);
  await guardarConfiguracion(ctx.bd, { ...ctx.config, dias: dias ? ctx.config.dias + dias : 0 });
  if (dias) await recordar(ctx.bd);
}
export async function anotarPrueba({ bd }, { id, resultado, nota }) {
  soloDemo();
  await guardarPrueba(bd, { id, res: resultado, nota, fecha: hoyEnBolivia() });
}
/** Vuelve a los datos de ejemplo. No borra a los interesados. */
export async function reiniciarDemo({ bd }) {
  soloDemo();
  await cargarBaseDePrueba(bd);
}
