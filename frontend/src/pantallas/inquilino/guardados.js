// Inmuebles guardados
import { cabecera, enlace, vacio } from '../../componentes/basicos.js';
import { tarjetaInmueble } from '../../componentes/tarjeta-inmueble.js';
import { estado } from '../../estado/estado.js';
import { ui } from '../../estado/interfaz.js';
import { h } from '../../nucleo/dom.js';

export const vista = () => {
  const l = ui.fav.map((i) => estado.inmuebles[i]).filter(Boolean);
  return h`
    ${cabecera('Guardados', 'Compara el total mensual lado a lado.')}
    ${l.length ? h`<div class="cards">${l.map(tarjetaInmueble)}</div>` : vacio('heart', 'Aún no guardaste inmuebles', 'Toca el corazón en cualquier ficha.', enlace('explorar', 'Explorar', 'pri'))}
  `;
};
