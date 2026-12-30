// Base de datos de prueba
import { NOMBRE_ROL, TIPOS } from '@alquiler360/compartido/catalogos.js';
import { bs, numero } from '@alquiler360/compartido/formato.js';
import { avatar, boton, cabecera, chip, enlace, vacio } from '../../componentes/basicos.js';
import { ESTADOS_INMUEBLE } from '../../componentes/estados.js';
import { nombreUsuario } from '../../estado/consultas.js';
import { estado } from '../../estado/estado.js';
import { ui } from '../../estado/interfaz.js';
import { h, icono } from '../../nucleo/dom.js';
import { contratoDe, situacion, situacionU } from './situacion.js';

export const TEXTO_ESTADO_INMUEBLE = {
  publicado: 'Visible en el buscador y recibe solicitudes',
  revision: 'El equipo revisa fotos, ubicación e inventario',
  observado: 'Vuelve al propietario para corregir',
  pausado: 'El propietario la ocultó por decisión propia',
  mantenimiento: 'Fuera de oferta mientras se repara',
  reservado: 'Con contrato por firmar o entrega en curso',
  alquilado: 'Con contrato activo o salida en curso',
};

export const TABLAS = [
  ['inmuebles', 'Unidades', 'Ficha, precio, ubicación, fotos, estado físico e inventario', 'Pertenece a un propietario'],
  ['usuarios', 'Usuarios', 'Perfil, ingreso declarado, verificación y reputación', 'Inquilino, propietario, gestor o administración'],
  ['solicitudes', 'Solicitudes', 'Modalidad, plazo, personas, mensaje y respuesta', 'Une inquilino con unidad'],
  ['visitas', 'Visitas', 'Fecha, hora y confirmación', 'Une inquilino con unidad'],
  ['contratos', 'Contratos', 'Plazo, precio, garantía, firmas, actas e historial', 'Une unidad, inquilino y propietario'],
  ['cobros', 'Pagos y gestiones de cobro', 'Canal, fecha, tarifa aplicada, facturas, acuerdo y gestiones', 'Un registro por mes de contrato'],
  ['encargos', 'Encargos', 'Porcentajes acordados, mensaje y estado', 'Une una unidad con un gestor'],
  ['estadias', 'Reservas por días', 'Fechas, precio, depósito, pago e historial', 'Une inquilino con unidad'],
  ['preparaciones', 'Preparaciones', 'Tareas, fotos, compras y honorario', 'De una reserva o un contrato'],
  ['comisiones', 'Comisiones', 'Concepto, monto y fecha de pago', 'Pertenece a un gestor'],
  ['tickets', 'Mantenimiento', 'Problema, urgencia, costo, a cargo de quién e historial', 'Pertenece a un contrato'],
  ['chats', 'Conversaciones', 'Mensajes con autor y fecha', 'De una solicitud o un contrato'],
  ['canjes', 'Premios canjeados', 'Premio, puntos y si ya se aplicó', 'Pertenece a un inquilino'],
];

export const BUSQUEDA0 = { t: 'unidades', e: '', q: '' };

export const filasUnidades = () => {
  const q = (ui.db || BUSQUEDA0).q.toLowerCase();
  const e = (ui.db || BUSQUEDA0).e;
  return Object.values(estado.inmuebles)
    .filter((p) => !e || p.estado === e)
    .map((p) => ({ p, c: contratoDe(p.id), s: situacion(p) }))
    .filter(
      ({ p, c, s }) =>
        !q ||
        `${p.id} ${p.titulo} ${p.zona} ${TIPOS[p.tipo]} ${nombreUsuario(p.dueno)} ${c ? nombreUsuario(c.inq) : ''} ${s[0]}`.toLowerCase().includes(q),
    );
};

export const filasUsuarios = () => {
  const q = (ui.db || BUSQUEDA0).q.toLowerCase();
  const o = { propietario: 0, gestor: 1, inquilino: 2, admin: 3 };
  return Object.values(estado.usuarios)
    .map((u) => ({ u, s: situacionU(u) }))
    .filter(({ u, s }) => !q || `${u.nombre} ${u.rol} ${u.oficio || ''} ${s[0]}`.toLowerCase().includes(q))
    .sort((a, b) => o[a.u.rol] - o[b.u.rol]);
};

export function tablaDatos() {
  const t = (ui.db || BUSQUEDA0).t;
  if (t === 'registros')
    return h`
      <div class="scroll">
        <table>
          <thead><tr><th>Tabla</th><th class="r">Registros</th><th>Qué guarda</th><th>Relación</th></tr></thead>
          <tbody>
            ${TABLAS.map(([k, n, d, r]) => h`
              <tr>
                <td class="name"><b>${n}</b></td>
                <td class="r">${numero(Object.keys(estado[k]).length)}</td>
                <td>${d}</td>
                <td>${r}</td>
              </tr>
            `)}
            <tr>
              <td class="name"><b>Objetos de inventario</b></td>
              <td class="r">${numero(Object.values(estado.inmuebles).reduce((a, p) => a + p.inventario.length, 0))}</td>
              <td>Ambiente, objeto, cantidad, estado y valor de reposición</td>
              <td>Pertenece a una unidad</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="nota">
        Todas las personas, teléfonos, direcciones e importes son ficticios. Los cambios que hagas se guardan aparte y se borran al reiniciar la demo.
      </p>
    `;
  if (t === 'usuarios') {
    const l = filasUsuarios();
    return l.length
      ? h`
        <div class="usus">
          ${l.map(({ u, s }) => h`
            <div class="linea">
              ${avatar(u.nombre)}
              <div>
                <b>${u.nombre}</b>
                <small>
                  ${NOMBRE_ROL[u.rol]}
                  ${u.oficio ? ', ' + u.oficio.toLowerCase() : ''}
                </small>
                <small class="${s[1] === 'mal' ? 'obs' : ''}">${s[0]}</small>
              </div>
              ${boton('entrar', 'Entrar', 'sec', { id: u.id })}
            </div>
          `)}
        </div>
      `
      : vacio('search', 'Ningún usuario coincide', 'Prueba con otro nombre o situación.');
  }
  const l = filasUnidades();
  if (!l.length) return vacio('search', 'Ninguna unidad coincide', 'Cambia el estado o el texto de búsqueda.');
  return h`
    <div class="scroll">
      <table class="uni">
        <thead>
          <tr>
            <th>N.º</th>
            <th>Unidad</th>
            <th>Propietario</th>
            <th>Inquilino</th>
            <th class="r">Alquiler</th>
            <th>Estado</th>
            <th>Situación</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          ${l.map(({ p, c, s }) => h`
            <tr>
              <td>${p.id.replace(/^p(\d\d)$/, '$1').slice(0, 5)}</td>
              <td class="name"><a href="#ficha-${p.id}">${p.titulo}</a><small>${TIPOS[p.tipo]}, ${p.zona}</small></td>
              <td>${nombreUsuario(p.dueno)}</td>
              <td>${c ? nombreUsuario(c.inq) : ''}</td>
              <td class="r">${bs(p.canon)}</td>
              <td>${chip(...ESTADOS_INMUEBLE[p.estado])}</td>
              <td class="${s[1] === 'mal' ? 'obs' : ''}">${s[0]}</td>
              <td>${boton('paso', 'Probar', 'txt', { u: s[2], r: s[3], s: s[4] })}</td>
            </tr>
          `)}
        </tbody>
      </table>
    </div>
  `;
}

export const vista = () => {
  const d = (ui.db ||= { ...BUSQUEDA0 });
  const todos = Object.values(estado.inmuebles);
  const n = (e) => todos.filter((p) => p.estado === e).length;
  return h`
    ${cabecera('Base de datos de prueba', `${todos.length} unidades y ${Object.keys(estado.usuarios).length} usuarios ficticios, siempre con su estado actual.`, enlace('manual', 'Manual dinámico', 'sec', 'book-open'))}
    <div class="seg pest">
      ${[
    ['unidades', 'Unidades'],
    ['usuarios', 'Usuarios'],
    ['registros', 'Tablas y registros'],
  ].map(([k, t]) => h`<button type="button" data-a="dbt" data-t="${k}" aria-pressed="${String(d.t === k)}">${t}</button>`)}
    </div>
    ${d.t !== 'registros' && h`
      <label class="busca" for="db_q">
        ${icono('search')}
        <input id="db_q" type="search" data-db="q" value="${d.q}" placeholder="${d.t === 'unidades' ? 'Unidad, zona, persona o situación' : 'Nombre, perfil o situación'}" aria-label="Buscar en la base de datos">
      </label>
    `}
    ${d.t === 'unidades' && h`
      <div class="estados">
        <button type="button" data-a="dbe" data-e="" aria-pressed="${String(!d.e)}">
          <b>${todos.length}</b>
          <span>Todas</span>
        </button>
        ${Object.entries(ESTADOS_INMUEBLE).map(([k, [t]]) => h`
          <button type="button" data-a="dbe" data-e="${k}" aria-pressed="${String(d.e === k)}">
            <b>${n(k)}</b>
            <span>${t}</span>
          </button>
        `)}
      </div>
      ${d.e && h`<p class="gris">${TEXTO_ESTADO_INMUEBLE[d.e]}.</p>`}
    `}
    <div id="db_t">${tablaDatos()}</div>
  `;
};
