// npm run bd:reiniciar → borra TODO lo que hay en la base y vuelve a cargar los datos iniciales.
import { configuracion } from '../configuracion.js';
import { abrirBaseDatos } from './conexion.js';
import { migrar } from './migrar.js';
import { prepararDatos } from './preparar.js';

if (configuracion.produccion || (configuracion.urlBaseDatos && !process.argv.includes('--si'))) {
  console.error('Por seguridad esto solo borra la base local. Para borrar la de DATABASE_URL en tu computadora: npm run bd:reiniciar -- -- --si');
  process.exit(1);
}
const bd = await abrirBaseDatos();
await bd.guion('drop schema public cascade; create schema public;');
await migrar(bd);
await prepararDatos(bd);
await bd.cerrar();
console.log('Base de datos reiniciada.');
