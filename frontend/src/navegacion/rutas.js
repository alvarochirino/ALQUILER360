// La dirección tiene la forma #pantalla-id, por ejemplo #ficha-p01.
import { render } from './render.js';

export function ruta() {
  const texto = (location.hash || '#inicio').slice(1);
  const corte = texto.indexOf('-');
  return corte < 0 ? { v: texto, id: '' } : { v: texto.slice(0, corte), id: texto.slice(corte + 1) };
}
/** Va a otra pantalla. Si ya está en ella, la vuelve a dibujar. */
export const ir = (destino) => {
  if (location.hash === '#' + destino) render();
  else location.hash = destino;
};
