// Aplica en orden los archivos .sql de la carpeta migraciones que aún no se aplicaron.
// Para cambiar la base: agrega un archivo nuevo (005_...sql); no edites los ya aplicados.
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { abrirBaseDatos } from './conexion.js';

const CARPETA = new URL('./migraciones/', import.meta.url);
const BLOQUEO = 360360; // evita que dos servidores migren a la vez

export async function migrar(bd) {
  await bd.transaccion(async (t) => {
    await t.query('select pg_advisory_xact_lock($1)', [BLOQUEO]);
    await t.query('create table if not exists migraciones (nombre text primary key, aplicada timestamptz not null default now())');
    const hechas = new Set((await t.query('select nombre from migraciones')).rows.map((x) => x.nombre));
    for (const nombre of (await readdir(CARPETA)).filter((x) => x.endsWith('.sql')).sort()) {
      if (hechas.has(nombre)) continue;
      await t.guion(await readFile(new URL(nombre, CARPETA), 'utf8'));
      await t.query('insert into migraciones (nombre) values ($1)', [nombre]);
      console.log('Migración aplicada:', nombre);
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const bd = await abrirBaseDatos();
  await migrar(bd);
  await bd.cerrar();
}
