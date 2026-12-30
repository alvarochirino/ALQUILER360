// Inmuebles guardados: quedan en el teléfono, como en la web quedan en el navegador.
import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

const CLAVE = 'a360_guardados';
const MAXIMO = 60; // el almacén admite textos cortos
const enWeb = Platform.OS === 'web';
const oyentes = new Set();
let lista = [];
try {
  lista = JSON.parse((enWeb ? globalThis.localStorage?.getItem(CLAVE) : SecureStore.getItem(CLAVE)) || '[]');
} catch {
  lista = [];
}

export function alternarFavorito(id) {
  lista = lista.includes(id) ? lista.filter((x) => x !== id) : [id, ...lista].slice(0, MAXIMO);
  oyentes.forEach((avisar) => avisar());
  const texto = JSON.stringify(lista);
  if (enWeb) localStorage.setItem(CLAVE, texto);
  else SecureStore.setItemAsync(CLAVE, texto).catch(() => {});
}
const escuchar = (avisar) => {
  oyentes.add(avisar);
  return () => oyentes.delete(avisar);
};
export const useFavoritos = () =>
  useSyncExternalStore(
    escuchar,
    () => lista,
    () => lista,
  );
