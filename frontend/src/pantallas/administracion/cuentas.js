// Cuentas registradas: identidad y clave temporal
import { NOMBRE_ROL } from '@alquiler360/compartido/catalogos.js';
import { fecha } from '@alquiler360/compartido/formato.js';
import { avatar, boton, cabecera, chip } from '../../componentes/basicos.js';
import { soloAdmin } from '../../componentes/permisos.js';
import { sesion } from '../../estado/estado.js';
import { rol } from '../../estado/interfaz.js';
import { render } from '../../navegacion/render.js';
import { ruta } from '../../navegacion/rutas.js';
import { pedir } from '../../nucleo/api.js';
import { h, icono } from '../../nucleo/dom.js';

let cuentas = null;

export const vista = soloAdmin(
  () =>
    h`
      ${cabecera('Cuentas', 'Verifica identidades y ayuda a quien olvidó su clave.')}
      ${!sesion.conClave && h`
        <p class="aviso">Aquí se ven correos. Para abrir la lista, entra como Administración con correo y clave.</p>
        ${boton('ingresar', 'Entrar con correo y clave', 'pri')}
      `}
      ${sesion.conClave && cuentas && h`
        <label class="busca" for="cu_q">
          ${icono('search')}
          <input id="cu_q" type="search" data-filtra=".cuentas .linea" placeholder="Nombre, correo o perfil" aria-label="Buscar cuenta">
        </label>
        <div class="cuentas">
          ${cuentas.map((u) => h`
            <div class="linea">
              ${avatar(u.nombre)}
              <div><b>${u.nombre}</b><small>${NOMBRE_ROL[u.rol]}, desde ${fecha(u.desde)}</small><small>${u.correo || 'Sin correo'}</small></div>
              ${u.verif ? chip('Verificada', 'ok') : boton('verusuario', 'Verificar', 'sec', { id: u.id }, 'shield-check')}
              ${u.rol !== 'admin' && !u.correo.endsWith('@demo.test') && boton('clavetemporal', 'Clave temporal', 'txt', { id: u.id, n: u.nombre })}
            </div>
          `)}
        </div>
      `}
    `,
);

export const alMontar = async () => {
  if (rol() !== 'admin' || !sesion.conClave) return;
  const lista = await pedir('GET', '/usuarios');
  if (JSON.stringify(lista) === JSON.stringify(cuentas)) return;
  cuentas = lista;
  if (ruta().v === 'cuentas') render();
};
