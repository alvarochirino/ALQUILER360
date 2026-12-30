// Color promedio de una foto en el navegador
const LADO = 8;

/** [r, g, b] */
export async function medirColor(url) {
  const imagen = new Image();
  imagen.crossOrigin = 'anonymous';
  imagen.src = url;
  await imagen.decode();
  const lienzo = document.createElement('canvas');
  lienzo.width = lienzo.height = LADO;
  const pincel = lienzo.getContext('2d');
  pincel.drawImage(imagen, 0, 0, LADO, LADO);
  const { data } = pincel.getImageData(0, 0, LADO, LADO);
  const suma = [0, 0, 0];
  for (let i = 0; i < data.length; i += 4) for (let c = 0; c < 3; c++) suma[c] += data[i + c];
  return suma.map((x) => x / (LADO * LADO));
}
