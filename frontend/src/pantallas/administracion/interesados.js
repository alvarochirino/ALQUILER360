// Personas que dejaron sus datos
import { fecha } from '@alquiler360/compartido/formato.js';
import { boton, cabecera, vacio } from '../../componentes/basicos.js';
import { soloAdmin } from '../../componentes/permisos.js';
import { sesion } from '../../estado/estado.js';
import { rol } from '../../estado/interfaz.js';
import { render } from '../../navegacion/render.js';
import { ruta } from '../../navegacion/rutas.js';
import { pedir } from '../../nucleo/api.js';
import { h } from '../../nucleo/dom.js';

export let interesados = null;

export const vista = soloAdmin(
  () =>
    h`
      ${cabecera('Interesados', 'Personas que dejaron sus datos desde la portada o la calculadora.')}
      ${!sesion.conClave && h`
        <p class="aviso">Son datos de personas reales. Para verlos, entra como Administración con correo y clave.</p>
        ${boton('ingresar', 'Entrar con correo y clave', 'pri')}
      `}
      ${interesados?.length ? interesados.map((x) => h`
        <div class="linea alto">
          <div><b>${x.nombre}</b><small>${x.perfil}${x.zona ? ', ' + x.zona : ''} · ${fecha(x.fecha)}</small><p>${x.msg}</p></div>
          <b>${x.contacto}</b>
        </div>
      `) : vacio('megaphone', 'Todavía no hay registros', 'Llegan desde el formulario de la portada y de la calculadora.')}
    `,
);

export const alMontar = async () => {
  if (rol() !== 'admin' || !sesion.conClave) return;
  const l = await pedir('GET', '/interesados');
  if (JSON.stringify(l) !== JSON.stringify(interesados)) {
    interesados = l;
    if (ruta().v === 'interesados') render();
  }
};
