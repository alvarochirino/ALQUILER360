// Color promedio de una foto en el teléfono: el blurhash de un solo componente es justo ese color.
import { Image } from 'expo-image';

const BASE83 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz#$%*+,-.:;=?@[]^_{|}~';

/** [r, g, b] */
export async function medirColor(url) {
  const hash = await Image.generateBlurhashAsync(url, [1, 1]);
  const n = [...hash.slice(2, 6)].reduce((a, x) => a * 83 + BASE83.indexOf(x), 0); // los caracteres 3 a 6 guardan el promedio
  return [n >> 16, (n >> 8) & 255, n & 255];
}
