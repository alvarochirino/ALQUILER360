import { bd } from '../base-datos/conexion.js';
import { buscarUsuario } from '../repositorios/usuarios.js';
import { marcarCambio } from '../repositorios/varios.js';
import { crearContexto } from '../servicios/contexto.js';
import { leerEstado } from '../servicios/estado.js';
import { despachar } from '../servicios/push.js';
import { exigir } from '../utiles/errores.js';

/**
 * Convierte un servicio en una ruta: valida los datos, lo ejecuta en una sola transacción
 * y responde { resultado, estado } para que la pantalla se actualice sin pedir nada más.
 */
export const accion = (servicio, esquema, { publica = false, releer = false } = {}) => async (req, res) => {
  exigir(publica || req.usuario, 'Entra con tu cuenta para continuar.', 401);
  const cuerpo = esquema ? esquema.parse(req.body) : {};
  const resultado = await bd.transaccion(async (t) => servicio(await crearContexto(t, req.usuario), { ...cuerpo, ...req.params }));
  await marcarCambio(bd);
  despachar(); // sin esperar: el aviso al celular no demora la respuesta
  // Si la acción cambió a la propia persona, su fila se vuelve a leer
  if (releer) Object.assign(req.usuario, await buscarUsuario(bd, req.usuario.id));
  res.json({ resultado: resultado ?? null, estado: await leerEstado(bd, req.usuario) });
};
