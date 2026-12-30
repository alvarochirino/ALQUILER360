import { areaTexto, campo, selector } from './formulario.js';
import { h } from '../nucleo/dom.js';

export const formInteres = () =>
  h`
    <form class="form" data-f="interes">
      ${campo('i_nombre', 'Nombre', 'text', '', 'required maxlength="80" autocomplete="name"')}
      ${campo('i_contacto', 'Teléfono o correo', 'text', '', 'required maxlength="100"')}
      ${selector(
    'i_perfil',
    'Me interesa como',
    [
      ['inquilino', 'Inquilino'],
      ['propietario', 'Propietario'],
      ['gestor', 'Gestor de alquiler'],
      ['inmobiliaria', 'Inmobiliaria'],
      ['otro', 'Otro'],
    ],
    'propietario',
  )}
      ${campo('i_zona', 'Zona', 'text', '', 'maxlength="80" placeholder="Barrio o anillo"')}
      ${areaTexto('i_msg', '¿Qué es lo más difícil de alquilar hoy?', '', 'maxlength="600"')}
      <label class="tick ancho">
        <input type="checkbox" id="i_ok" name="i_ok" required>
        <span>Acepto que el equipo de ALQUILER 360 use estos datos para contactarme.</span>
      </label>
      <button class="b pri">Enviar mi interés</button>
    </form>
  `;
