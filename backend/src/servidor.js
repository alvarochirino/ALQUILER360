import { crearAplicacion } from './aplicacion.js';
import { abrirBaseDatos } from './base-datos/conexion.js';
import { migrar } from './base-datos/migrar.js';
import { prepararDatos } from './base-datos/preparar.js';
import { configuracion, revisarConfiguracion } from './configuracion.js';
import { programarRecordatorios } from './servicios/recordatorios.js';

try {
  revisarConfiguracion();
  const bd = await abrirBaseDatos();
  await migrar(bd);
  await prepararDatos(bd);

  const servidor = crearAplicacion().listen(configuracion.puerto, (error) => {
    if (error) throw error;
    console.log(`ALQUILER 360 en http://localhost:${configuracion.puerto} · base de datos: ${configuracion.urlBaseDatos ? 'PostgreSQL' : 'local embebida'} · demo sin clave: ${configuracion.accesoDemo ? 'sí' : 'no'}`);
  });

  programarRecordatorios();

  // Railway avisa antes de reemplazar la versión: se terminan las respuestas en curso y se cierra
  const apagar = () => {
    servidor.close(() => bd.cerrar().finally(() => process.exit(0)));
    setTimeout(() => process.exit(0), 8000).unref(); // si algo quedó colgado, no espera más
  };
  process.on('SIGTERM', apagar);
  process.on('SIGINT', apagar);
} catch (error) {
  console.error(error.message.startsWith('Configuración') ? error.message : error);
  process.exit(1);
}
