// Acceso a PostgreSQL. Con DATABASE_URL usa ese servidor. Sin ella (solo en desarrollo)
// usa PGlite, un PostgreSQL embebido que guarda los datos en la carpeta .datos-locales.
import { mkdirSync } from 'node:fs';
import { configuracion } from '../configuracion.js';

const TIPO = { FECHA: 1082, NUMERICO: 1700, ENTERO_LARGO: 20 };
const lectores = { [TIPO.FECHA]: (v) => v, [TIPO.NUMERICO]: Number, [TIPO.ENTERO_LARGO]: Number };

/** Al desplegar, la base puede tardar unos segundos en aceptar conexiones. */
async function esperarServidor(grupo, intentos = 10) {
  for (let i = 1; ; i++) {
    try {
      return await grupo.query('select 1');
    } catch (error) {
      const pasajero = ['ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN', 'ETIMEDOUT', 'ECONNRESET', '57P03'].includes(error.code);
      if (!pasajero || i === intentos) throw error;
      console.log(`La base de datos todavía no responde (${error.code}). Intento ${i} de ${intentos}.`);
      await new Promise((listo) => setTimeout(listo, 3000));
    }
  }
}

async function conectarServidor(url) {
  const { default: pg } = await import('pg');
  for (const [tipo, leer] of Object.entries(lectores)) pg.types.setTypeParser(Number(tipo), leer);
  const grupo = new pg.Pool({ connectionString: url, max: 10 });
  grupo.on('error', (e) => console.error('Conexión inactiva con error:', e.message));
  await esperarServidor(grupo);
  return {
    query: (sql, valores) => grupo.query(sql, valores),
    guion: (sql) => grupo.query(sql),
    async transaccion(tarea) {
      const cliente = await grupo.connect();
      try {
        await cliente.query('begin');
        const resultado = await tarea({ query: (s, v) => cliente.query(s, v), guion: (s) => cliente.query(s) });
        await cliente.query('commit');
        return resultado;
      } catch (error) {
        await cliente.query('rollback').catch(() => {});
        throw error;
      } finally {
        cliente.release();
      }
    },
    cerrar: () => grupo.end(),
  };
}

async function conectarEmbebida(carpeta) {
  const { PGlite } = await import('@electric-sql/pglite');
  if (!carpeta.startsWith('memory://')) mkdirSync(carpeta, { recursive: true });
  const base = await PGlite.create(carpeta, { parsers: lectores });
  return {
    query: (sql, valores) => base.query(sql, valores),
    guion: (sql) => base.exec(sql),
    transaccion: (tarea) => base.transaction((t) => tarea({ query: (s, v) => t.query(s, v), guion: (s) => t.exec(s) })),
    cerrar: () => base.close(),
  };
}

/** Base de datos abierta. Se asigna una vez, al iniciar. */
export let bd = null;

export async function abrirBaseDatos({ url = configuracion.urlBaseDatos, carpeta = configuracion.carpetaLocal } = {}) {
  bd = url ? await conectarServidor(url) : await conectarEmbebida(carpeta);
  return bd;
}
