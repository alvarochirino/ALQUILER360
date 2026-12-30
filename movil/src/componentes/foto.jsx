// Fotos. La principal de una ficha proyecta su propio color a su alrededor (useLuz)
import { fotoLiviana } from '@alquiler360/compartido/catalogos.js';
import { colorDeLuz } from '@alquiler360/compartido/luz.js';
import { Image } from 'expo-image';
import { useCallback, useEffect, useSyncExternalStore } from 'react';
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
/** Sombra del color de la foto principal de una ficha. */
export function useLuz(foto) {
  const url = urlFoto(fotoLiviana(foto));
  const leer = useCallback(() => colores.get(url) || '', [url]);
  const color = useSyncExternalStore(escuchar, leer, leer);
  useEffect(() => {
    medir(url);
  }, [url]);
  return color ? `0 8px 32px rgba(${color}, 0.45)` : undefined;
}

/** grande: la foto completa, para la galería. En tarjetas y miniaturas va la liviana. */
export function Foto({ foto, etiqueta, grande, style }) {
  const C = useColores();
  return (
    <Image
      source={urlFoto(grande ? foto : fotoLiviana(foto))}
      accessibilityLabel={etiqueta}
      accessible={!!etiqueta}
      contentFit="cover"
      transition={200}
      style={[{ backgroundColor: C.sup2 }, style]}
    />
  );
}
