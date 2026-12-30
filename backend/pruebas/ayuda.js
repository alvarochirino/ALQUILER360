// Enciende el sistema completo con una base temporal y ofrece un cliente por persona.
// Por defecto usa una base en memoria. Para probar con un PostgreSQL vacío y descartable:
//   BD_PRUEBAS_URL=postgresql://... npm test      (¡borra todo lo que haya en esa base!)
export async function encender(variables) {
  Object.assign(process.env, {
    NODE_ENV: 'test',
    DATABASE_URL: process.env.BD_PRUEBAS_URL || '',
    CARPETA_BD_LOCAL: 'memory://',
    DATOS_DEMO: 'true',
    CLAVE_DEMO: 'clave-demo-1',
    ADMIN_CORREO: 'admin@alquiler360.test',
    ADMIN_CLAVE: 'clave-admin-1',
    ...variables,
  });
  // Se importa después de definir las variables, porque la configuración se lee al cargar
  const { abrirBaseDatos } = await import('../src/base-datos/conexion.js');
  const { migrar } = await import('../src/base-datos/migrar.js');
  const { prepararDatos } = await import('../src/base-datos/preparar.js');
  const { crearAplicacion } = await import('../src/aplicacion.js');

  const bd = await abrirBaseDatos();
  if (process.env.BD_PRUEBAS_URL) await bd.guion('drop schema public cascade; create schema public;');
  await migrar(bd);
  await prepararDatos(bd);
  const servidor = crearAplicacion().listen(0);
  await new Promise((listo) => servidor.once('listening', listo));
  const base = `http://localhost:${servidor.address().port}/api`;

  /** Navegador simulado: recuerda su cookie. Devuelve { codigo, ...respuesta }. */
  const cliente = () => {
    let cookie = '';
    return async (metodo, ruta, cuerpo) => {
      const r = await fetch(base + ruta, {
        method: metodo,
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: cuerpo && JSON.stringify(cuerpo),
      });
      const nueva = r.headers.get('set-cookie');
      if (nueva) cookie = nueva.split(';')[0];
      return { codigo: r.status, cookie: nueva, ...(await r.json()) };
    };
  };
  return {
    bd,
    base,
    cliente,
    async apagar() {
      servidor.closeAllConnections();
      await new Promise((listo) => servidor.close(listo));
      await bd.cerrar();
    },
  };
}
