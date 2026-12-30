// Una conversación
import { fecha } from '@alquiler360/compartido/formato.js';
import { cabecera, enlace, vacio } from '../../componentes/basicos.js';
import { nombreUsuario } from '../../estado/consultas.js';
import { estado } from '../../estado/estado.js';
import { ui } from '../../estado/interfaz.js';
import { h, icono } from '../../nucleo/dom.js';
import { misChats } from './mensajes.js';

export const vista = (id) => {
  const x = misChats().find((c) => c.id === id);
  if (!x) return vacio('message-circle', 'Conversación no disponible', 'Cambia de perfil para verla.', enlace('mensajes', 'Ver mensajes', 'sec'));
  return h`
    ${cabecera(x.con, x.t, null, 'mensajes')}
    <div class="hilo">
      ${x.msgs.map(([u, f, t]) => h`
        <div class="msj ${u === ui.usuario ? 'mio' : ''}">
          <small>${estado.usuarios[u]?.rol === 'admin' ? 'Mediación ALQUILER 360' : nombreUsuario(u)}, ${fecha(f)}</small>
          <p>${t}</p>
        </div>
      `)}
    </div>
    <form class="escribe" data-f="mensaje" data-id="${id}">
      <input id="m_txt" name="m_txt" aria-label="Mensaje" placeholder="Escribe un mensaje" maxlength="600" autocomplete="off" required>
      <button class="b pri" aria-label="Enviar">${icono('send')}</button>
    </form>
  `;
};
