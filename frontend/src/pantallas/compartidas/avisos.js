// Avisos de la persona: los mismos que llegan como notificación al celular
import { fecha } from '@alquiler360/compartido/formato.js';
import { cabecera, vacio } from '../../componentes/basicos.js';
import { pideRol } from '../../componentes/permisos.js';
import { enviar, estado } from '../../estado/estado.js';
import { rol } from '../../estado/interfaz.js';
import { marco } from '../../navegacion/menu.js';
import { h, icono } from '../../nucleo/dom.js';

export const vista = () => {
  if (rol() === 'visita') return pideRol('inquilino');
  const l = estado.avisos;
  return h`
    ${cabecera('Avisos', 'También llegan como notificación a la app del celular.')}
    <div>
      ${l.map((a) => h`
        <a class="linea alto ${a.leida ? "" : "nuevo"}" href="#${a.ruta || 'avisos'}">
          ${icono('bell')}
          <div><b>${a.titulo}</b><p>${a.texto}</p></div>
          <time>${fecha(a.creada.slice(0, 10))}</time>
        </a>
      `)}
    </div>
    ${!l.length && vacio('bell', 'Sin avisos', 'Aquí aparecen reservas, pagos, mensajes y vencimientos.')}
  `;
};

/** Se marcan como leídos al abrir la pantalla, sin quitar el resaltado hasta la próxima visita. */
export const alMontar = async () => {
  if (!estado.avisos.some((a) => !a.leida)) return;
  await enviar('POST', '/avisos/leer');
  marco('avisos');
};
