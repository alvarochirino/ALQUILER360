import { hoyEnBolivia, sumaDias } from '@alquiler360/compartido/fechas.js';
import { configuracion } from '../configuracion.js';
import { leerConfiguracion } from '../repositorios/varios.js';
import { exigir } from '../utiles/errores.js';

/**
 * Lo que necesita cualquier acción: conexión, persona, fecha y tarifas vigentes.
 * En la demo la fecha se puede adelantar para probar vencimientos y mora.
 */
export async function crearContexto(bd, usuario = null) {
  const config = await leerConfiguracion(bd);
  exigir(config, 'La base de datos no está preparada. Reinicia el servidor.', 500);
  const hoy = configuracion.accesoDemo ? sumaDias(hoyEnBolivia(), config.dias) : hoyEnBolivia();
  return { bd, usuario, config, hoy, tarifas: config.tarifas };
}
