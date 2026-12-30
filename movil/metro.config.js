// Metro es el empaquetador de Expo. compartido/ está fuera de esta carpeta: hay que decirle que también la vigile.
const { getDefaultConfig } = require('expo/metro-config');
const path = require('node:path');

const config = getDefaultConfig(__dirname);
config.watchFolders = [path.resolve(__dirname, '../compartido')];

module.exports = config;
