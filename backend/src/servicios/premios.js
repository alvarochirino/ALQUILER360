import { DESCUENTO_PREMIO, PREMIOS } from '@alquiler360/compartido/catalogos.js';
import { cobrosDeContrato } from '@alquiler360/compartido/cobros.js';
import { numero } from '@alquiler360/compartido/formato.js';
import { guardarCobro, leerRegistros } from '../repositorios/cobros.js';
import { leerContratos } from '../repositorios/contratos.js';
import { aUsuario } from '../repositorios/usuarios.js';
import { crearCanje, tomarCanje } from '../repositorios/varios.js';
import { nuevoId } from '../utiles/claves.js';
import { exigir, exigirExiste, exigirPermiso } from '../utiles/errores.js';
import { actualizar } from '../utiles/sql.js';
import { reputaciones } from './estado.js';

/** Los premios de descuento se aplican al primer cobro pendiente; los demás los entrega Administración. */
export async function canjear(ctx, { id }) {
  const { bd, usuario, hoy, tarifas } = ctx;
  exigirPermiso(usuario.rol === 'inquilino');
  const premio = exigirExiste(PREMIOS.find((x) => x.id === id), 'Ese premio ya no existe.');
  await bd.query('select 1 from usuarios where id = $1 for update', [usuario.id]); // evita gastar dos veces los mismos puntos
  const { puntos } = (await reputaciones(ctx, [aUsuario(usuario)]))[usuario.id];
  exigir(puntos >= premio.puntos, `Te faltan ${numero(premio.puntos - puntos)} puntos.`);

  const parte = DESCUENTO_PREMIO[premio.id];
  const contratos = Object.values(await leerContratos(bd, usuario.id)).filter((c) => c.estado === 'activo');
  const registros = await leerRegistros(bd, contratos.map((c) => c.id));
  // El primer cobro que todavía tiene cargo de servicio por descontar
  const pendiente = contratos
    .flatMap((c) => cobrosDeContrato(c, registros, tarifas, hoy))
    .filter((x) => x.estado === 'pendiente' && !x.abonado && (x.descuento || 0) < x.k.inq.servicio)
    .sort((a, b) => a.ini.localeCompare(b.ini))[0];
  exigir(!parte || pendiente, 'Este premio se descuenta de un cobro pendiente y ahora no tienes ninguno. Vuelve cuando aparezca el próximo: conservas tus puntos.');
  const usado = !!parte;
  await crearCanje(bd, { id: nuevoId('k'), inq: usuario.id, premio: premio.id, nombre: premio.nombre, puntos: premio.puntos, fecha: hoy, usado });
  if (usado) {
    const servicio = pendiente.k.inq.servicio;
    await guardarCobro(bd, pendiente, { descuento: Math.min(servicio, (pendiente.descuento || 0) + servicio * parte) });
  }
  return { usado };
}

/** Administración marca como entregado un premio que no es un descuento. */
export async function entregar({ bd, usuario }, { id }) {
  exigirPermiso(usuario.rol === 'admin');
  const canje = exigirExiste(await tomarCanje(bd, id), 'Ese canje ya no existe.');
  exigir(!canje.usado, 'Ese premio ya se entregó.');
  await actualizar(bd, 'canjes', id, { usado: true });
}
