/* global __dirname */
// Completa app.json con el archivo de Firebase, que no se guarda en Git (docs/7-APP-MOVIL.md, "Notificaciones").
// En Expo llega por la variable GOOGLE_SERVICES_JSON; en la computadora, por movil/google-services.json.
const { existsSync, readFileSync } = require('node:fs');
const path = require('node:path');

const local = path.join(__dirname, 'google-services.json');

module.exports = ({ config }) => {
  const archivo = process.env.GOOGLE_SERVICES_JSON || (existsSync(local) ? local : '');
  if (!archivo) return config; // sin Firebase la app funciona igual, pero no llegan notificaciones al teléfono
  const { package: app } = config.android;
  const apps = JSON.parse(readFileSync(archivo, 'utf8')).client.map((c) => c.client_info.android_client_info?.package_name);
  if (!apps.includes(app)) throw new Error(`google-services.json es de otra app (${apps.join(', ')}). Descarga el de ${app}.`);
  return { ...config, android: { ...config.android, googleServicesFile: archivo } };
};
