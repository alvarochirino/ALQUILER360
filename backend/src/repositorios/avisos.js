import { huella } from '../utiles/claves.js';

const MAXIMO = 60; // avisos que se envían a la pantalla

export const leerAvisos = async (bd, usuarioId) =>
  (await bd.query('select * from notificaciones where usuario_id = $1 order by id desc limit $2', [usuarioId, MAXIMO])).rows.map((f) => ({
    id: f.id,
    titulo: f.titulo,
    texto: f.texto,
    ruta: f.ruta,
    leida: f.leida,
    creada: new Date(f.creada).toISOString(),
  }));
/** Devuelve true si se creó; con la misma clave no se repite. */
export const crearAviso = async (bd, usuarioId, { titulo, texto, ruta = '', clave = null }) =>
  (
    await bd.query(
      `insert into notificaciones (usuario_id, titulo, texto, ruta, clave) values ($1, $2, $3, $4, $5)
       on conflict (usuario_id, clave) do nothing returning id`,
      [usuarioId, titulo, texto, ruta, clave],
    )
  ).rows.length > 0;
export const marcarLeidos = (bd, usuarioId) => bd.query('update notificaciones set leida = true where usuario_id = $1 and not leida', [usuarioId]);
export const administradores = async (bd) => (await bd.query(`select id from usuarios where rol = 'admin'`)).rows.map((x) => x.id);

// ---------- Celulares
export const guardarDispositivo = (bd, { token, usuarioId, sesion, plataforma }) =>
  bd.query(
    `insert into dispositivos (token, usuario_id, sesion_hash, plataforma) values ($1, $2, $3, $4)
     on conflict (token) do update set usuario_id = excluded.usuario_id, sesion_hash = excluded.sesion_hash, plataforma = excluded.plataforma`,
    [token, usuarioId, huella(sesion), plataforma],
  );
export const borrarDispositivos = (bd, tokens) => bd.query('delete from dispositivos where token = any($1::text[])', [tokens]);

/** Toma los avisos por enviar y los marca, para que nadie los envíe dos veces. */
export const tomarPorEnviar = async (bd) =>
  (
    await bd.query(
      `with tomados as (
         update notificaciones set enviada = true
         where id in (select id from notificaciones where not enviada order by id limit 500 for update skip locked)
         returning *
       )
       select t.titulo, t.texto, t.ruta, d.token
       from tomados t join dispositivos d on d.usuario_id = t.usuario_id join sesiones s on s.token_hash = d.sesion_hash
       where s.expira > now() and t.creada > now() - interval '1 day'`,
    )
  ).rows;
export const guardarRecibos = (bd, recibos) =>
  bd.query('insert into push_recibos (id, token) select * from unnest($1::text[], $2::text[]) on conflict do nothing', [recibos.map((r) => r.id), recibos.map((r) => r.token)]);
/** Expo tiene el comprobante unos 15 minutos después del envío. */
export const recibosPorRevisar = async (bd) => (await bd.query(`select id, token from push_recibos where creado < now() - interval '15 minutes' limit 300`)).rows;
export const borrarRecibos = (bd, ids) => bd.query(`delete from push_recibos where id = any($1::text[]) or creado < now() - interval '1 day'`, [ids]);
