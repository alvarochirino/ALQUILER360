// Deja lista la base al iniciar: configuración, administrador y, si se pide, los datos de prueba.
import { TARIFAS_BASE } from '@alquiler360/compartido/catalogos.js';
import { hoyEnBolivia } from '@alquiler360/compartido/fechas.js';
import { configuracion } from '../configuracion.js';
import { cargarBaseDePrueba } from '../datos-demo/cargar.js';
import { crearUsuario } from '../repositorios/usuarios.js';
import { guardarConfiguracion, leerConfiguracion } from '../repositorios/varios.js';
import { cifrarClave, verificarClave } from '../utiles/claves.js';
import { borrarSesionesDe } from '../repositorios/sesiones.js';

const ADMIN = { id: 'a1', rol: 'admin', nombre: 'Equipo ALQUILER 360', verif: true };

export async function prepararDatos(bd) {
  await bd.transaccion(async (t) => {
    if (!(await leerConfiguracion(t))) {
      if (configuracion.datosDemo) {
        await cargarBaseDePrueba(t);
        console.log('Base de prueba cargada: 50 unidades y 43 usuarios ficticios.');
      } else {
        await guardarConfiguracion(t, { ancla: hoyEnBolivia(), dias: 0, tarifas: { ...TARIFAS_BASE } });
        await crearUsuario(t, { ...ADMIN, desde: hoyEnBolivia() });
      }
    }
    await impedirDemoConPersonasReales(t);
    await sincronizarAdministrador(t);
    await sincronizarClavesDemo(t);
  });
}

/** Con ACCESO_DEMO cualquiera entra sin clave y ve todo: nunca debe convivir con cuentas reales. */
async function impedirDemoConPersonasReales(bd) {
  if (!configuracion.accesoDemo) return;
  const { rows } = await bd.query(`select count(*)::int as n from usuarios where not es_demo and rol <> 'admin'`);
  if (rows[0].n) throw new Error(`Configuración insegura: hay ${rows[0].n} cuentas reales en la base. Usa ACCESO_DEMO=false, o una base de datos aparte para la demo.`);
}

/** El correo y la clave de Administración son los de las variables; al cambiarlas se cierran sus sesiones. */
async function sincronizarAdministrador(bd) {
  const { adminCorreo, adminClave } = configuracion;
  const actual = (await bd.query('select correo, clave_hash from usuarios where id = $1', [ADMIN.id])).rows[0];
  const igual = adminClave ? actual.clave_hash && (await verificarClave(adminClave, actual.clave_hash)) : !actual.clave_hash;
  if (igual && (actual.correo || '') === adminCorreo) return;
  await bd.query('update usuarios set correo = $2, clave_hash = $3 where id = $1', [ADMIN.id, adminCorreo || null, adminClave ? await cifrarClave(adminClave) : null]);
  await borrarSesionesDe(bd, ADMIN.id);
}

/** CLAVE_DEMO es la clave común de las personas ficticias. Vacía = no pueden entrar con clave. */
async function sincronizarClavesDemo(bd) {
  const { claveDemo } = configuracion;
  const { rows } = await bd.query('select clave_hash from usuarios where es_demo limit 1');
  if (!rows.length) return;
  const igual = claveDemo ? rows[0].clave_hash && (await verificarClave(claveDemo, rows[0].clave_hash)) : !rows[0].clave_hash;
  if (!igual) await bd.query('update usuarios set clave_hash = $1 where es_demo', [claveDemo ? await cifrarClave(claveDemo) : null]);
}
