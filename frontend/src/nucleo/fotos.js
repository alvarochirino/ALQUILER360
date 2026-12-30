import { PATRON_FOTO, fotoLiviana } from '@alquiler360/compartido/catalogos.js';
import { subirImagen } from './api.js';

const LADO_MAXIMO = 1600; // px del lado más largo
const CALIDAD = 0.8;

/** Reduce la foto en el dispositivo antes de subirla. Al redibujarla también se quitan los datos de ubicación. */
function reducir(archivo) {
  return new Promise((listo, fallo) => {
    const direccion = URL.createObjectURL(archivo);
    const imagen = new Image();
    imagen.onload = () => {
      const escala = Math.min(1, LADO_MAXIMO / Math.max(imagen.width, imagen.height));
      const lienzo = document.createElement('canvas');
      lienzo.width = imagen.width * escala;
      lienzo.height = imagen.height * escala;
      lienzo.getContext('2d').drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
      URL.revokeObjectURL(direccion);
      lienzo.toBlob((blob) => (blob ? listo(blob) : fallo(new Error('imagen no válida'))), 'image/jpeg', CALIDAD);
    };
    imagen.onerror = () => {
      URL.revokeObjectURL(direccion);
      fallo(new Error('imagen no válida'));
    };
    imagen.src = direccion;
  });
}
export const subirFoto = async (archivo) => subirImagen(await reducir(archivo));

/** Dirección de la foto, o un dibujo neutro si no es válida. */
export const fotoOk = (direccion) => (PATRON_FOTO.test(direccion || '') ? direccion : 'img/sin-foto.svg');
/** La misma, liviana: para tarjetas, listas y miniaturas. */
export const fotoMini = (direccion) => (PATRON_FOTO.test(direccion || '') ? fotoLiviana(direccion) : 'img/sin-foto.svg');
