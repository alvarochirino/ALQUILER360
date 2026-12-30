// Línea gráfica de la app: los mismos colores, letra y profundidad de la web (frontend/src/estilos/variables.css).
// La guía completa está en docs/8-DISENO.md
import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';
import { Appearance, Platform, StyleSheet, useColorScheme } from 'react-native';

export const LETRA = { 400: 'Figtree_400Regular', 600: 'Figtree_600SemiBold', 700: 'Figtree_700Bold' };
export const RADIO = 16;

/** Relieve: la luz viene de arriba a la izquierda. */
const profundidad = (sombra, brillo) => ({
  relieve: `6px 6px 16px ${sombra}, -6px -6px 16px ${brillo}`,
  relieveS: `2px 2px 6px ${sombra}, -2px -2px 6px ${brillo}`,
  hundido: `inset 2px 2px 6px ${sombra}, inset -2px -2px 6px ${brillo}`,
});
/** tono: color de texto y de fondo por estado (compartido/estados.js). */
const conTonos = (c) => ({
  ...c,
  tono: { ok: [c.ok, c.okF], esp: [c.esp, c.espF], mal: [c.mal, c.malF], neu: [c.gris, c.sup2], '': [c.pri, c.sup2] },
});
const PALETAS = {
  light: conTonos({
    fondo: '#e9eff0', // fondo de la pantalla
    sup: '#f3f7f7', // paneles y tarjetas
    sup2: '#dae5e7', // etiquetas y avisos
    campo: '#e3ebec', // donde se escribe
    tinta: '#10272e',
    gris: '#4b6066',
    linea: '#cfdcde',
    borde: '#7d959b',
    pri: '#0f4c5c',
    priT: '#ffffff',
    marca: '#0f4c5c', // bloques de marca, siempre con letra blanca
    ac: '#b5391a',
    acT: '#ffffff',
    acF: '#ff7a59',
    ok: '#17603f',
    okF: '#d5ecdf',
    esp: '#704a00',
    espF: '#faeac4',
    mal: '#a02616',
    malF: '#fbddd6',
    vidrio: 'rgba(243, 247, 247, 0.8)',
    vidrioFirme: 'rgba(243, 247, 247, 0.95)',
    vidrioB: 'rgba(255, 255, 255, 0.8)',
    flota: '0 8px 32px rgba(15, 76, 92, 0.18)',
    ...profundidad('rgba(185, 200, 203, 0.6)', '#ffffff'),
  }),
  dark: conTonos({
    fondo: '#0f1d22',
    sup: '#16282f',
    sup2: '#1f3740',
    campo: '#0b171b',
    tinta: '#eaf3f3',
    gris: '#a5bbbf',
    linea: '#29424a',
    borde: '#56757e',
    pri: '#7fd0dd',
    priT: '#08222a',
    marca: '#12404d',
    ac: '#ff8f70',
    acT: '#08222a',
    acF: '#ff7a59',
    ok: '#7ed6ac',
    okF: '#17402f',
    esp: '#f2c469',
    espF: '#43340f',
    mal: '#ff9f90',
    malF: '#4b1f19',
    vidrio: 'rgba(18, 35, 42, 0.8)',
    vidrioFirme: 'rgba(18, 35, 42, 0.96)',
    vidrioB: 'rgba(255, 255, 255, 0.12)',
    flota: '0 8px 32px rgba(0, 0, 0, 0.5)',
    ...profundidad('rgba(5, 13, 16, 0.7)', 'rgba(31, 54, 63, 0.5)'),
  }),
};

/* ---------- Tema elegido: queda en el teléfono. '' sigue al sistema. */
const CLAVE = 'a360_tema';
const enWeb = Platform.OS === 'web';
const oyentes = new Set();
let elegido = '';
try {
  elegido = (enWeb ? globalThis.localStorage?.getItem(CLAVE) : SecureStore.getItem(CLAVE)) || '';
} catch {
  elegido = '';
}
/** El teclado y los cuadros del sistema siguen el mismo tema. La web no tiene esa función. */
const avisarSistema = () => Appearance.setColorScheme?.(elegido || 'unspecified');
if (elegido) avisarSistema();

export function elegirTema(tema) {
  elegido = tema;
  avisarSistema();
  oyentes.forEach((avisar) => avisar());
  if (enWeb) localStorage.setItem(CLAVE, tema);
  else SecureStore.setItemAsync(CLAVE, tema).catch(() => {});
}
const escuchar = (avisar) => {
  oyentes.add(avisar);
  return () => oyentes.delete(avisar);
};
export const useTemaElegido = () =>
  useSyncExternalStore(
    escuchar,
    () => elegido,
    () => elegido,
  );
export function useEsOscuro() {
  const sistema = useColorScheme();
  return (useTemaElegido() || sistema) === 'dark';
}
/** const C = useColores(); los colores del tema activo. */
export const useColores = () => PALETAS[useEsOscuro() ? 'dark' : 'light'];

/** const estilos = porTema((C) => ({ ... })); y dentro del componente: const e = estilos(C). Se arma una vez por tema. */
export function porTema(fabrica) {
  const hechos = new Map();
  return (C) => {
    if (!hechos.has(C)) hechos.set(C, StyleSheet.create(fabrica(C)));
    return hechos.get(C);
  };
}
