// Fotos con retroiluminación: cada una proyecta su propio color a su alrededor
import { fotoLiviana } from '@alquiler360/compartido/catalogos.js';
import { colorDeLuz } from '@alquiler360/compartido/luz.js';
import { Image } from 'expo-image';
import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { StyleSheet, View } from 'react-native';
import { urlFoto } from '../datos/api';
import { medirColor } from '../datos/luz';
import { useColores } from './tema';

const colores = new Map(); // dirección -> "r, g, b". '' mientras se mide o si no se pudo
const oyentes = new Set();

async function medir(url) {
  if (!url || colores.has(url)) return;
  colores.set(url, '');
  try {
    colores.set(url, colorDeLuz(...(await medirColor(url))));
    oyentes.forEach((avisar) => avisar());
  } catch {
    /* sin color la foto se muestra igual, sin luz */
  }
}
const escuchar = (avisar) => {
  oyentes.add(avisar);
  return () => oyentes.delete(avisar);
};
const LUZ = { m: ['0 8px 32px', 0.5], s: ['0 4px 12px', 0.4] };
/** Sombra del color de la foto. tam: 'm' para una foto principal, 's' para una miniatura. */
export function useLuz(foto, tam) {
  const url = tam ? urlFoto(fotoLiviana(foto)) : '';
  const leer = useCallback(() => colores.get(url) || '', [url]);
  const color = useSyncExternalStore(escuchar, leer, leer);
  useEffect(() => {
    medir(url);
  }, [url]);
  return color ? `${LUZ[tam][0]} rgba(${color}, ${LUZ[tam][1]})` : undefined;
}

/** grande: la foto completa, para la galería. En tarjetas y miniaturas va la liviana. */
export function Foto({ foto, etiqueta, luz, grande, style }) {
  const C = useColores();
  const boxShadow = useLuz(foto, luz);
  const imagen = (estilo) => (
    <Image
      source={urlFoto(grande ? foto : fotoLiviana(foto))}
      accessibilityLabel={etiqueta}
      accessible={!!etiqueta}
      contentFit="cover"
      transition={200}
      style={[{ backgroundColor: C.sup2 }, estilo]}
    />
  );
  if (!luz) return imagen(style);
  return (
    <View style={[style, { boxShadow }]}>{imagen([StyleSheet.absoluteFill, { borderRadius: StyleSheet.flatten(style).borderRadius || 0 }])}</View>
  );
}
