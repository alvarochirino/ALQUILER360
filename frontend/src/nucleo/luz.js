// Cada foto ilumina su alrededor con su propio color (ver superficies.css). Se calcula una vez por foto.
import { colorDeLuz } from '@alquiler360/compartido/luz.js';
import { $$ } from './dom.js';

const colores = new Map(); // dirección de la foto -> "r, g, b"
const lienzo = document.createElement('canvas');
lienzo.width = lienzo.height = 8;
const pincel = lienzo.getContext('2d', { willReadFrequently: true });

function medir(imagen) {
  pincel.clearRect(0, 0, 8, 8);
  pincel.drawImage(imagen, 0, 0, 8, 8);
  const { data } = pincel.getImageData(0, 0, 8, 8);
  const suma = [0, 0, 0];
  for (let i = 0; i < data.length; i += 4) for (let c = 0; c < 3; c++) suma[c] += data[i + c];
  return colorDeLuz(...suma.map((x) => x / 64));
}
/** La luz va en la foto o, si su marco la recorta, en el marco. */
function encender(imagen, color) {
  const lugar = imagen.closest('[data-marco]') || imagen;
  lugar.style.setProperty('--luz', color);
  lugar.dataset.luz = '';
}
const direccion = (imagen) => imagen.getAttribute('src');

function alCargar({ target: imagen }) {
  if (imagen.tagName !== 'IMG' || !imagen.closest('#vista, #dlg') || direccion(imagen).endsWith('.svg')) return;
  try {
    const clave = direccion(imagen);
    if (!colores.has(clave)) colores.set(clave, medir(imagen));
    encender(imagen, colores.get(clave));
  } catch {
    /* sin color la foto se muestra igual, sin luz */
  }
}
/** Al volver a dibujar una pantalla, las fotos ya vistas aparecen iluminadas desde el primer momento. */
export const iluminar = (raiz) => $$('img', raiz).forEach((n) => colores.has(direccion(n)) && encender(n, colores.get(direccion(n))));
export const conectarLuz = () => document.addEventListener('load', alCargar, true);
