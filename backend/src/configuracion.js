// Toda la configuración del servidor sale de variables de entorno (ver .env.example).
const { env } = process;
const si = (valor) => ['1', 'true', 'si', 'sí'].includes(String(valor ?? '').trim().toLowerCase());

const CLAVE_ADMIN_EJEMPLO = 'cambia-esta-clave';

export const configuracion = {
  produccion: env.NODE_ENV === 'production' || !!env.RAILWAY_ENVIRONMENT_ID,
  puerto: Number(env.PORT) || 3000,
  urlBaseDatos: env.DATABASE_URL || '',
  carpetaLocal: env.CARPETA_BD_LOCAL || '../.datos-locales',

  datosDemo: si(env.DATOS_DEMO), // carga las 50 unidades y 43 usuarios ficticios
  accesoDemo: si(env.ACCESO_DEMO), // se elige perfil sin clave; muestra manual y guía de pruebas
  claveDemo: env.CLAVE_DEMO || '',

  expoUrl: env.EXPO_URL || 'https://exp.host/--/api/v2/push', // las pruebas usan un servidor propio
  expoToken: env.EXPO_TOKEN || '', // opcional: protege el envío de notificaciones (ver docs/7-APP-MOVIL.md)

  adminCorreo: (env.ADMIN_CORREO || '').trim().toLowerCase(),
  adminClave: env.ADMIN_CLAVE || '',
};
// Sin pasarela de pago real, solo la demo puede dar por pagado un QR o una tarjeta
configuracion.pagosSimulados = configuracion.accesoDemo;

export function revisarConfiguracion() {
  const errores = [];
  if (configuracion.produccion) {
    if (!configuracion.urlBaseDatos) errores.push('Falta DATABASE_URL: agrega PostgreSQL y enlaza su variable.');
    if (configuracion.adminClave === CLAVE_ADMIN_EJEMPLO) errores.push('ADMIN_CLAVE todavía es la clave de ejemplo: cámbiala.');
  }
  if (configuracion.adminClave && configuracion.adminClave.length < 10) errores.push('ADMIN_CLAVE debe tener al menos 10 caracteres.');
  if (!configuracion.accesoDemo && !(configuracion.adminCorreo && configuracion.adminClave)) errores.push('Con ACCESO_DEMO=false hacen falta ADMIN_CORREO y ADMIN_CLAVE.');
  if (errores.length) throw new Error('Configuración incompleta:\n- ' + errores.join('\n- '));
}
