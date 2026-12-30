// Menús de cada perfil. En computadora van a la izquierda (#lado); en celular, abajo (#tabs).
import { avatar } from '../componentes/basicos.js';
import { estado } from '../estado/estado.js';
import { enDemo, esDemo, rol, yo } from '../estado/interfaz.js';
import { $, crudo, h, icono } from '../nucleo/dom.js';
import { temaActual } from '../nucleo/tema.js';

/** Por perfil: [pantalla, texto, ícono] */
export const NAV = {
  visita: [
    ['inicio', 'Inicio', 'house'],
    ['explorar', 'Explorar', 'search'],
    ['guardados', 'Guardados', 'heart'],
    ['calculadora', 'Mi neto', 'percent'],
  ],
  inquilino: [
    ['explorar', 'Explorar', 'search'],
    ['guardados', 'Guardados', 'heart'],
    ['alquiler', 'Alquileres', 'key-round'],
    ['mensajes', 'Mensajes', 'message-circle'],
    ['puntos', 'Puntos', 'trophy'],
  ],
  propietario: [
    ['resumen', 'Resumen', 'chart-column'],
    ['inmuebles', 'Inmuebles', 'building-2'],
    ['cobros', 'Cobros', 'wallet'],
    ['solicitudes', 'Solicitudes', 'users'],
    ['estadias', 'Reservas por días', 'calendar'],
    ['mensajes', 'Mensajes', 'message-circle'],
    ['mantenimiento', 'Mantenimiento', 'wrench'],
    ['comisiones', 'Gestores', 'handshake'],
    ['calculadora', 'Calculadora', 'percent'],
  ],
  gestor: [
    ['hoy', 'Hoy', 'sun'],
    ['estadias', 'Reservas', 'calendar'],
    ['preparaciones', 'Preparar', 'sparkles'],
    ['inmuebles', 'Inmuebles', 'building-2'],
    ['solicitudes', 'Solicitudes', 'users'],
    ['cobros', 'Alquileres', 'wallet'],
    ['comisiones', 'Comisiones', 'percent'],
    ['mensajes', 'Mensajes', 'message-circle'],
    ['mantenimiento', 'Mantenimiento', 'wrench'],
  ],
  admin: [
    ['panel', 'Operación', 'chart-column'],
    ['cobranza', 'Cobranza', 'landmark'],
    ['pagos', 'Pagos', 'wallet'],
    ['facturacion', 'Facturación', 'receipt'],
    ['verificacion', 'Verificación', 'shield-check'],
    ['contratos', 'Contratos', 'file-text'],
    ['estadias', 'Reservas por días', 'calendar'],
    ['comisiones', 'Gestores', 'handshake'],
    ['mantenimiento', 'Mantenimiento', 'wrench'],
    ['mensajes', 'Mensajes', 'message-circle'],
    ['ranking', 'Ranking', 'award'],
    ['cuentas', 'Cuentas', 'users'],
    ['tarifas', 'Tarifas', 'percent'],
    ['interesados', 'Interesados', 'megaphone'],
  ],
};
/** Pantalla a la que llega cada perfil al entrar. */
export const CASA = { visita: 'inicio', inquilino: 'alquiler', propietario: 'resumen', gestor: 'hoy', admin: 'panel' };

export const textoModo = () =>
  enDemo(
    'Demo compartida: los cambios se ven en todos los dispositivos.',
    yo() ? 'Tus cambios se guardan en tu cuenta.' : 'Entra con tu cuenta para solicitar o publicar.',
  );

/** Opción del menú que se marca cuando la pantalla no está en él. */
function opcionActiva(v, perfil) {
  if (NAV[perfil].some(([pantalla]) => pantalla === v)) return v;
  if (v === 'contrato' || v === 'acta') return { inquilino: 'alquiler', admin: 'contratos' }[perfil] || 'inmuebles';
  if (v === 'resumen' && perfil === 'admin') return 'panel';
  if (v === 'estadia' || v === 'estadias') return perfil === 'inquilino' ? 'alquiler' : 'estadias';
  if (v === 'preparacion') return perfil === 'gestor' ? 'preparaciones' : 'inmuebles';
  return { ficha: 'explorar', chat: 'mensajes', editar: 'inmuebles', inventario: 'inmuebles', encargo: perfil === 'admin' ? 'comisiones' : 'inmuebles' }[v];
}

/** Dibuja los menús y el botón de perfil. */
export function marco(v) {
  const perfil = rol();
  const opciones = NAV[perfil];
  const activa = opcionActiva(v, perfil);
  const actual = (si) => si && crudo('aria-current="page"');
  const opcion = ([pantalla, texto, i]) => h`<a href="#${pantalla}" ${actual(activa === pantalla)}>${icono(i)}<span>${texto}</span></a>`;
  const herramienta = ([pantalla, texto, i]) => h`<a href="#${pantalla}" ${actual(v === pantalla)}>${icono(i)}<span>${texto}</span></a>`;

  const herramientas = [
    ['manual', 'Manual dinámico', 'book-open'],
    ['datos', 'Base de datos', 'database'],
    ['pruebas', 'Guía de pruebas', 'list-checks'],
  ];
  $('#lado').innerHTML = String(h`
    ${opciones.map(opcion)}
    <hr>
    ${esDemo() && herramientas.map(herramienta)}
    ${perfil !== 'visita' && h`
      <a href="#explorar" class="${perfil === 'inquilino' ? 'oculto' : ''}">${icono('map')}<span>Ver el buscador</span></a>
      <a href="#inicio">${icono('house')}<span>Portada</span></a>
    `}
    <p class="nota">${textoModo()}</p>
  `);

  // Abajo entran cinco opciones; si hay más, la quinta es "Más"
  const cinco = opciones.length > 5 ? opciones.slice(0, 4) : opciones.slice(0, 5);
  const enMas = v === 'cuenta' || (!cinco.some(([pantalla]) => pantalla === activa) && perfil !== 'visita');
  $('#tabs').innerHTML = String(h`
    ${cinco.map(opcion)}
    ${(opciones.length > 5 || perfil === 'visita') && h`<a href="#cuenta" ${actual(enMas)}>${icono('ellipsis')}<span>Más</span></a>`}
  `);

  const oscuro = temaActual() === 'dark';
  $('#tema').innerHTML = String(icono(oscuro ? 'sun' : 'moon'));
  $('#tema').setAttribute('aria-label', oscuro ? 'Usar tema claro' : 'Usar tema oscuro');

  const u = yo();
  $('#perfil').innerHTML = String(h`${u ? avatar(u.nombre) : icono('user')}<span>${u ? u.nombre : enDemo('Entrar a la demo', 'Entrar')}</span>`);
  const sinLeer = estado.avisos.filter((a) => !a.leida).length;
  const campana = $('#campana');
  campana.hidden = !u;
  campana.setAttribute('aria-label', sinLeer ? `Avisos, ${sinLeer} sin leer` : 'Avisos');
  campana.innerHTML = String(h`${icono('bell')}${sinLeer > 0 && h`<b>${sinLeer > 9 ? '9+' : sinLeer}</b>`}`);
  $('.demo').textContent = enDemo('Demo con datos ficticios', '');
}
