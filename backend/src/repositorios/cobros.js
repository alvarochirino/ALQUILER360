import { agrupar, insertar, porId } from '../utiles/sql.js';

const aRegistro = (f, acuerdo, gestiones) => {
  const g = {
    id: f.id,
    con: f.contrato_id,
    estado: f.estado,
    canal: f.canal,
    pagado: f.pagado || '',
    aviso: f.aviso || '',
    facServ: f.factura_servicio,
    facAlq: f.factura_alquiler,
    liquidado: f.liquidado,
    descuento: f.descuento,
    abonado: f.abonado,
    recargoAbonado: f.recargo_abonado,
  };
  if (f.tarifas) g.t = f.tarifas;
  if (f.nueva_fecha) g.nuevaFecha = f.nueva_fecha;
  if (acuerdo) g.acuerdo = { cuotas: acuerdo.cuotas, fecha: acuerdo.fecha, msg: acuerdo.mensaje, estado: acuerdo.estado, pagadas: acuerdo.pagadas };
  if (gestiones) g.gestion = gestiones.map((x) => [x.fecha, x.texto]);
  return g;
};

/** Lo registrado de cada cobro. El cobro completo lo arma cobrosDeContrato (compartido/cobros.js). */
export async function leerRegistros(bd, contratoIds) {
  const filas = (await bd.query('select * from cobros where contrato_id = any($1::text[]) order by contrato_id, numero', [contratoIds])).rows;
  const ids = filas.map((f) => f.id);
  const acuerdos = agrupar((await bd.query('select * from cobro_acuerdos where cobro_id = any($1::text[])', [ids])).rows, 'cobro_id');
  const gestiones = agrupar((await bd.query('select * from cobro_gestiones where cobro_id = any($1::text[]) order by id', [ids])).rows, 'cobro_id');
  return porId(filas.map((f) => aRegistro(f, acuerdos[f.id]?.[0], gestiones[f.id])));
}

/** Crea el registro la primera vez que ocurre algo con el cobro; luego lo actualiza. */
export async function guardarCobro(bd, cobro, cambios = {}) {
  await bd.query('insert into cobros (id, contrato_id, numero) values ($1, $2, $3) on conflict (id) do nothing', [cobro.id, cobro.con, cobro.n]);
  const columnas = Object.keys(cambios);
  if (columnas.length) await bd.query(`update cobros set ${columnas.map((c, i) => `${c} = $${i + 2}`).join(', ')} where id = $1`, [cobro.id, ...Object.values(cambios)]);
}
export const guardarAcuerdo = (bd, cobroId, a) =>
  bd.query(
    `insert into cobro_acuerdos (cobro_id, cuotas, fecha, mensaje, estado, pagadas) values ($1, $2, $3, $4, $5, $6)
     on conflict (cobro_id) do update set cuotas = excluded.cuotas, fecha = excluded.fecha, mensaje = excluded.mensaje, estado = excluded.estado, pagadas = excluded.pagadas`,
    [cobroId, a.cuotas, a.fecha, a.msg || '', a.estado, a.pagadas || 0],
  );
export const borrarAcuerdo = (bd, cobroId) => bd.query('delete from cobro_acuerdos where cobro_id = $1', [cobroId]);
export const anotarGestion = (bd, cobroId, fecha, texto) => insertar(bd, 'cobro_gestiones', { cobro_id: cobroId, fecha, texto });

/** Carga un registro completo; solo se usa para la base de prueba. */
export async function crearRegistro(bd, g) {
  const corte = g.id.lastIndexOf('-');
  await insertar(bd, 'cobros', {
    id: g.id,
    contrato_id: g.id.slice(0, corte),
    numero: Number(g.id.slice(corte + 1)),
    estado: g.estado,
    canal: g.canal || '',
    pagado: g.pagado || null,
    aviso: g.aviso || null,
    tarifas: g.t ? JSON.stringify(g.t) : null,
    factura_servicio: !!g.facServ,
    factura_alquiler: g.facAlq || '',
    liquidado: !!g.liquidado,
    descuento: g.descuento || 0,
    nueva_fecha: g.nuevaFecha || null,
  });
  if (g.acuerdo) await guardarAcuerdo(bd, g.id, g.acuerdo);
  for (const [fecha, texto] of g.gestion || []) await anotarGestion(bd, g.id, fecha, texto);
}
