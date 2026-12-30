// Entrar, salir, crear cuenta y elegir perfil de prueba.
import { NOMBRE_ROL } from '@alquiler360/compartido/catalogos.js';
import { boton, avatar } from '../componentes/basicos.js';
import { abrirDialogo, aviso, cerrarDialogo } from '../componentes/dialogo.js';
import { campo, selector } from '../componentes/formulario.js';
import { cargarEstado, enviar, estado, sesion } from '../estado/estado.js';
import { esDemo, rol, ui, yo } from '../estado/interfaz.js';
import { CASA } from '../navegacion/menu.js';
import { ir } from '../navegacion/rutas.js';
import { pedir } from '../nucleo/api.js';
import { h, icono } from '../nucleo/dom.js';
import { situacionU } from '../pantallas/demo/situacion.js';
import { cantidad, hecho, valor } from './comunes.js';

/** Vuelve a pedir los datos: cada persona ve los suyos. */
async function actualizarPersona() {
  await cargarEstado();
  ui.usuario = sesion.yo;
}
/** Demo: cambia de persona ficticia. Con id vacío vuelve a visitante. */
export async function cambiarPerfil(id) {
  if (id === sesion.yo) return;
  await (id ? pedir('POST', '/acceso/perfil-demo', { id }) : pedir('POST', '/acceso/salir'));
  await actualizarPersona();
}

const GRUPOS = { admin: 'Administración', propietario: 'Propietarios', gestor: 'Gestores de alquiler', inquilino: 'Inquilinos' };
const URGENCIA = { mal: 0, esp: 1, '': 2, ok: 3 }; // primero quienes tienen algo por resolver

function elegirPerfil() {
  const linea = ({ u, s }) => h`
    <button type="button" class="linea" data-a="entrar" data-id="${u.id}" aria-pressed="${String(ui.usuario === u.id)}">
      ${avatar(u.nombre)}
      <div><b>${u.nombre}</b><small>${s[0]}</small></div>
      ${icono(ui.usuario === u.id ? 'check' : 'chevron-right')}
    </button>
  `;
  const grupo = ([perfil, titulo]) => {
    const personas = Object.values(estado.usuarios)
      .filter((u) => u.rol === perfil)
      .map((u) => ({ u, s: situacionU(u) }))
      .sort((a, b) => URGENCIA[a.s[1]] - URGENCIA[b.s[1]]);
    return h`<h3>${titulo}</h3>${personas.map(linea)}`;
  };
  abrirDialogo(
    'Elige un perfil de prueba',
    h`
      <p class="nota">Son personas ficticias y no hay contraseñas. Primero aparecen las que tienen algo por resolver.</p>
      <label class="busca" for="pf_q">
        ${icono('search')}
        <input id="pf_q" type="search" placeholder="Nombre o situación, por ejemplo mora" aria-label="Buscar perfil">
      </label>
      ${Object.entries(GRUPOS).map(grupo)}
      ${ui.usuario && boton('salir-sesion', 'Volver como visitante', 'txt')}
    `,
  );
}

function verCuenta() {
  abrirDialogo(
    'Mi cuenta',
    h`
      <div class="linea">
        ${avatar(yo().nombre)}
        <div>
          <b>${yo().nombre}</b>
          <small>${NOMBRE_ROL[rol()]}</small>
        </div>
      </div>
      ${rol() !== 'admin' &&
        h`
        <h3>Mis datos</h3>
        <form class="form" data-f="perfil">
          ${campo('pe_nombre', 'Nombre completo', 'text', yo().nombre, 'required maxlength="80" autocomplete="name"')}
          ${rol() === 'inquilino' && campo('pe_oficio', 'Ocupación', 'text', yo().oficio, 'maxlength="60"')}
          ${rol() === 'inquilino' && campo('pe_ingreso', 'Ingreso mensual (Bs)', 'number', yo().ingreso || '', 'min="0" step="any" inputmode="numeric"')}
          <p class="nota ancho">${yo().verif ? 'Identidad verificada. Si cambias tu nombre se vuelve a verificar.' : 'Identidad por verificar: el equipo te contactará.'}</p>
          <div class="ancho acciones"><button class="b pri">Guardar mis datos</button></div>
        </form>
        <h3>Cambiar mi clave</h3>
        <form class="form" data-f="clave">
          ${campo('cl_actual', 'Clave actual', 'password', '', 'required autocomplete="current-password"')}
          ${campo('cl_nueva', 'Clave nueva', 'password', '', 'required minlength="8" autocomplete="new-password"')}
          <div class="ancho acciones"><button class="b pri">Cambiar clave</button></div>
        </form>
      `}
      <div class="acciones">${boton('salir-sesion', 'Cerrar sesión', 'sec')}</div>
    `,
  );
}

function ingresar() {
  abrirDialogo(
    'Entrar',
    h`
      <form class="form" data-f="ingresar">
        ${campo('in_correo', 'Correo', 'email', '', 'required autocomplete="username"')}
        ${campo('in_clave', 'Clave', 'password', '', 'required autocomplete="current-password"')}
        <div class="ancho acciones">
          <button class="b pri">Entrar</button>
          ${!esDemo() && boton('registro', 'Crear una cuenta', 'txt')}
        </div>
        ${!esDemo() && h`<p class="nota ancho">¿Olvidaste tu clave? Pide una temporal a Administración y cámbiala al entrar.</p>`}
      </form>
    `,
  );
}

function registro() {
  abrirDialogo(
    'Crear una cuenta',
    h`
      <form class="form" data-f="registrarse">
        ${selector(
          're_rol',
          'Quiero',
          [
            ['inquilino', 'Alquilar un lugar'],
            ['propietario', 'Ofrecer mi inmueble'],
            ['gestor', 'Gestionar inmuebles de otros y ganar comisión'],
          ],
          'inquilino',
        )}
        ${campo('re_nombre', 'Nombre completo', 'text', '', 'required maxlength="80" autocomplete="name"')}
        ${campo('re_correo', 'Correo', 'email', '', 'required maxlength="120" autocomplete="username"')}
        ${campo('re_clave', 'Clave (8 caracteres o más)', 'password', '', 'required minlength="8" autocomplete="new-password"')}
        ${campo('re_oficio', 'Ocupación (si vas a alquilar)', 'text', '', 'maxlength="60"')}
        ${campo('re_ingreso', 'Ingreso mensual en Bs (si vas a alquilar)', 'number', '', 'min="0" step="100" inputmode="numeric"')}
        <p class="nota ancho">Tu ingreso solo lo ven el propietario al que envíes una solicitud, su gestor y Administración.</p>
        <div class="ancho acciones">
          <button class="b pri">Crear cuenta</button>
          ${boton('ingresar', 'Ya tengo cuenta', 'txt')}
        </div>
      </form>
    `,
  );
}

async function alEntrar(saludo) {
  await actualizarPersona();
  cerrarDialogo();
  ir(CASA[rol()]);
  aviso(saludo);
}

export const acciones = {
  perfiles: () => (esDemo() ? elegirPerfil() : yo() ? verCuenta() : ingresar()),
  ingresar,
  registro,
  async entrar({ id }) {
    await cambiarPerfil(id);
    cerrarDialogo();
    ir(CASA[rol()]);
  },
  async 'salir-sesion'() {
    await cambiarPerfil('');
    cerrarDialogo();
    ir('inicio');
  },
  /** Demo: abre un caso de prueba con la persona indicada. */
  async probar({ u, r }) {
    await cambiarPerfil(u);
    ir(r);
    aviso(`Ahora eres ${yo().nombre}`);
  },
};

export const formularios = {
  async ingresar(f) {
    await pedir('POST', '/acceso/ingresar', { correo: valor(f, 'in_correo'), clave: f.elements.in_clave.value });
    await alEntrar('Entraste a tu cuenta.');
  },
  async registrarse(f) {
    await pedir('POST', '/acceso/registrarse', {
      rol: valor(f, 're_rol'),
      nombre: valor(f, 're_nombre'),
      correo: valor(f, 're_correo'),
      clave: f.elements.re_clave.value,
      oficio: valor(f, 're_oficio'),
      ingreso: cantidad(f, 're_ingreso'),
    });
    await alEntrar('Tu cuenta está lista.');
  },
  async perfil(f) {
    await enviar('PUT', '/acceso/perfil', { nombre: valor(f, 'pe_nombre'), oficio: valor(f, 'pe_oficio'), ingreso: cantidad(f, 'pe_ingreso') });
    hecho('Tus datos quedaron guardados.');
  },
  async clave(f) {
    await pedir('POST', '/acceso/clave', { actual: f.elements.cl_actual.value, nueva: f.elements.cl_nueva.value });
    cerrarDialogo();
    aviso('Clave cambiada. Cerramos tus otras sesiones.');
  },
};
