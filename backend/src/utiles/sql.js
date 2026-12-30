// Ayudas mínimas para escribir SQL. Los nombres de tabla y columna salen siempre del código,
// nunca de datos recibidos; los valores van como parámetros.

/** Inserta una fila. */
export function insertar(bd, tabla, fila) {
  const columnas = Object.keys(fila);
  const marcas = columnas.map((_, i) => `$${i + 1}`);
  return bd.query(`insert into ${tabla} (${columnas.join(', ')}) values (${marcas.join(', ')})`, Object.values(fila));
}

/** Actualiza la fila con ese id. */
export function actualizar(bd, tabla, id, cambios) {
  const columnas = Object.keys(cambios);
  const pares = columnas.map((c, i) => `${c} = $${i + 2}`);
  return bd.query(`update ${tabla} set ${pares.join(', ')} where id = $1`, [id, ...Object.values(cambios)]);
}

/** Filtro por lista de ids; con null devuelve todas las filas. */
export const filtroIds = (columna, n = 1) => `($${n}::text[] is null or ${columna} = any($${n}::text[]))`;

/** { clave: [filas...] } */
export function agrupar(filas, clave) {
  const grupos = {};
  for (const fila of filas) (grupos[fila[clave]] ||= []).push(fila);
  return grupos;
}

/** Lista con id -> { [id]: elemento } */
export const porId = (lista) => Object.fromEntries(lista.map((x) => [x.id, x]));
