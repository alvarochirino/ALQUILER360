// Lista de conversaciones
import { conversaciones } from '@alquiler360/compartido/tareas.js';
import { fecha } from '@alquiler360/compartido/formato.js';
import { avatar, cabecera, vacio } from '../../componentes/basicos.js';
import { pideRol } from '../../componentes/permisos.js';
import { estado } from '../../estado/estado.js';
import { rol, ui } from '../../estado/interfaz.js';
import { h } from '../../nucleo/dom.js';

export const misChats = () => conversaciones(estado, ui.usuario);

export const vista = () =>
  rol() === 'visita'
    ? pideRol('inquilino')
    : h`
      ${cabecera('Mensajes', 'Cada conversación queda junto a su contrato, solicitud o reserva.')}
      <div class="chats">
        ${misChats().map((x) => h`
          <a class="linea" href="#chat-${x.id}">
            ${avatar(x.con)}
            <div><b>${x.con}</b><small>${x.tipo}, ${x.t}</small><p>${x.msgs.at(-1)?.[2] || 'Sin mensajes todavía'}</p></div>
            <time>${fecha(x.msgs.at(-1)?.[1])}</time>
          </a>
        `)}
      </div>
      ${!misChats().length && vacio('message-circle', 'Sin conversaciones', 'Se abren al enviar una solicitud o una reserva.')}
    `;
