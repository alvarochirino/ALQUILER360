// Manual dinámico
import { numero } from '@alquiler360/compartido/formato.js';
import { boton, cabecera, enlace, fila, vacio } from '../../componentes/basicos.js';
import { ESTADOS_INMUEBLE } from '../../componentes/estados.js';
import { nombreUsuario } from '../../estado/consultas.js';
import { estado } from '../../estado/estado.js';
import { FILTROS0, ui, yo } from '../../estado/interfaz.js';
import { ruta } from '../../navegacion/rutas.js';
import { $, $$, crudo, h, icono } from '../../nucleo/dom.js';
import { CARRIL, FUNCIONES, MANUAL, inmueblesQue } from './procesos.js';

let PANTALLAS = {};
/** Recibe todas las pantallas para mostrarlas dentro del teléfono (así no se importan en círculo). */
export const conectarPantallas = (pantallas) => (PANTALLAS = pantallas);

/** Columnas del proceso: solo las partes que intervienen. */
const carriles = (P) => Object.keys(CARRIL).filter((k) => P.pasos.some((s) => s.l === k));
export const manual = { paso: 0, play: false, vel: 1, reloj: 0 };

export const procActual = () => MANUAL.find((x) => x.id === ruta().id) || MANUAL[0];

/** Dibuja la pantalla verdadera de la app con el usuario del paso, sin permitir acciones. */
export function pantalla(u, r) {
  const g = { ...ui };
  const i = r.indexOf('-');
  const v = i < 0 ? r : r.slice(0, i);
  try {
    Object.assign(ui, { usuario: u, borrador: null, foto: 0, vistaMapa: false, filtros: { ...FILTROS0 } });
    return String(PANTALLAS[v].vista(i < 0 ? '' : r.slice(i + 1))).replace(/\s(id|for|name|list)="/g, ' data-q$1="');
  } finally {
    Object.assign(ui, g);
  }
}

export const detallePaso = (P, s, i) => {
  const [a, b] = s.e;
  const n = s.n?.();
  const u = s.u?.();
  return h`
    <p class="gris">Paso ${i + 1} de ${P.pasos.length}. ${s.auto ? 'Lo hace el sistema, sin intervención' : CARRIL[s.l][0]}</p>
    <h2>${s.t}</h2>
    <p>${s.q}</p>
    <div class="cambio"><span>${a}</span>${icono('arrow-right')}<b>${b}</b></div>
    ${fila('Se guarda', s.g)}
    <p class="aviso">${s.r}</p>
    ${n != null && h`<p class="ahora"><b>${numero(n)}</b> ${n === 1 ? 'caso' : 'casos'} en este punto ahora mismo</p>`}
    ${u?.[0] ? boton('paso', 'Hacer este paso en la app', 'pri', { u: u[0], r: u[1], s: u[2], g: P.id + '|' + i }, 'arrow-right') : h`<p class="nota">Ya no queda un caso de ejemplo en este paso. Reinicia la demo para recuperarlo.</p>`}
  `;
};

export const vista = () => {
  const P = procActual();
  if (manual.id !== P.id) Object.assign(manual, { id: P.id, paso: 0, play: false });
  const n = (e) => inmueblesQue((p) => p.estado === e).length;
  const est = (e, pie) =>
    h`
      <button type="button" class="es ${ESTADOS_INMUEBLE[e][1]}" data-a="verestado" data-e="${e}">
        <b>${n(e)}</b>
        <span>${ESTADOS_INMUEBLE[e][0]}</span>
        <small>${pie}</small>
      </button>
    `;
  return h`
    ${cabecera('Manual dinámico', 'Elige un proceso y míralo avanzar entre las partes, con las pantallas reales de la app.', enlace('datos', 'Base de datos', 'sec', 'database'))}
    <nav class="procs" aria-label="Procesos">
      ${MANUAL.map((x) => h`<a href="#manual-${x.id}" ${x === P && crudo('aria-current="true"')}>${icono(x.i)}<span>${x.t}</span></a>`)}
    </nav>
    <section class="man">
      <div class="man-cab">
        <div><h2>${P.t}</h2><p class="gris">${P.d}</p></div>
        <div class="mando">
          <button type="button" class="b sec" data-a="mpaso" data-n="-1" aria-label="Paso anterior">
            ${icono('chevron-left')}
          </button>
          <button type="button" class="b pri" id="m_play" data-a="mplay"></button>
          <button type="button" class="b sec" data-a="mpaso" data-n="1" aria-label="Paso siguiente">
            ${icono('chevron-right')}
          </button>
          <button type="button" class="b txt" id="m_vel" data-a="mvel"></button>
        </div>
      </div>
      <div class="man-g">
        <div class="flujo" id="flujo" style="--n:${P.pasos.length};--c:${carriles(P).length}">
          <svg id="hilos" aria-hidden="true"></svg>
          ${carriles(P).map((k, c) => h`<div class="carril c-${k}" style="grid-column:${c + 1}"><span>${icono(CARRIL[k][1])}${CARRIL[k][0]}</span></div>`)}
          ${P.pasos.map((s, i) => h`
            <button type="button" class="nodo c-${s.l} ${s.auto ? 'auto' : ''}" style="grid-column:${carriles(P).indexOf(s.l) + 1};grid-row:${i + 2}" data-a="mpaso" data-i="${i}">
              <i>${i + 1}</i>
              <span>${s.t}</span>
              ${s.n && h`<small>${numero(s.n())} ahora</small>`}
            </button>
          `)}
        </div>
        <div class="det panel" id="m_det" aria-live="polite"></div>
        <figure class="tel">
          <div class="telefono"><div class="tv" id="m_tel" inert></div></div>
          <figcaption class="nota" id="m_pie"></figcaption>
        </figure>
      </div>
    </section>
    <section>
      <h2>Estados de una unidad</h2>
      <p class="gris">
        El número es cuántas de las ${Object.keys(estado.inmuebles).length} unidades están ahí ahora. Toca un estado para ver cuáles son.
      </p>
      <div class="ciclo">
        <div>${est('revision', 'Ficha enviada')}<em>↕ si falta algo</em>${est('observado', 'Corrige el propietario')}</div>
        <u>se aprueba</u>
        <div>
          ${est('publicado', 'Visible en el buscador')}
          <em>↕ decide el propietario</em>
          <div class="par">${est('pausado', 'Oculta')}${est('mantenimiento', 'En reparación')}</div>
        </div>
        <u>se acepta una solicitud</u>
        <div>${est('reservado', 'Firma y entrega')}</div>
        <u>se entregan llaves</u>
        <div>${est('alquilado', 'Contrato activo')}<em>al salir vuelve a Publicado</em></div>
      </div>
    </section>
    <section>
      <h2>Funciones de cada perfil</h2>
      <div class="funcs">
        ${Object.entries(FUNCIONES).map(([t, [i, l]]) => h`<div><h3>${icono(i)}${t}</h3>${l.map(([f, p]) => h`<a href="#manual-${p}">${f}${icono('chevron-right')}</a>`)}</div>`)}
      </div>
    </section>
  `;
};

/** Aplica dentro del teléfono las reglas de pantalla chica (max-width) de los estilos. */
export function reglasTelefono() {
  // las reglas de pantalla chica de app.css, aplicadas dentro del teléfono
  if ($('#css-tel')) return;
  let css = '';
  try {
    for (const hoja of document.styleSheets)
      for (const r of hoja.cssRules)
        if (r.media && /max-width/.test(r.media.mediaText) && !/min-width/.test(r.media.mediaText))
          css += [...r.cssRules].map((x) => x.cssText).join('\n');
  } catch {
    /* sin acceso a la hoja: se ve con el diseño ancho */
  }
  const e = document.createElement('style');
  e.id = 'css-tel';
  e.textContent = `.telefono{${css}}`;
  document.head.append(e);
}

export function hilos() {
  const f = $('#flujo');
  const svg = $('#hilos');
  if (!f) return;
  const n = $$('.nodo', f);
  const k = f.getBoundingClientRect();
  svg.setAttribute('viewBox', `0 0 ${k.width} ${k.height}`);
  svg.innerHTML = n
    .slice(1)
    .map((b, i) => {
      const a = n[i].getBoundingClientRect();
      const c = b.getBoundingClientRect();
      const x1 = a.left + a.width / 2 - k.left;
      const y1 = a.bottom - k.top;
      const x2 = c.left + c.width / 2 - k.left;
      const y2 = c.top - k.top - 3;
      const m = (y1 + y2) / 2;
      const s = Math.sign(x2 - x1) * Math.min(10, Math.abs(m - y1));
      const q = Math.abs(s);
      const d = x1 === x2 ? `M${x1} ${y1}V${y2}` : `M${x1} ${y1}V${m - q}Q${x1} ${m} ${x1 + s} ${m}H${x2 - s}Q${x2} ${m} ${x2} ${m + q}V${y2}`;
      const cl = i + 1 < manual.paso ? 'ya' : i + 1 === manual.paso ? 'va' : '';
      return `<path class="${cl}" d="${d}"/><path class="pu ${cl}" d="M${x2 - 5} ${y2 - 5}L${x2} ${y2}L${x2 + 5} ${y2 - 5}"/>${cl === 'va' ? `<circle r="6"><animateMotion dur=".9s" fill="freeze" path="${d}"/><animate attributeName="opacity" to="0" dur=".15s" begin="indefinite" fill="freeze"/></circle>` : ''}`;
    })
    .join('');
  if (conMovimiento()) {
    $('animateMotion', svg)?.beginElement?.();
    $('animate', svg)?.beginElementAt?.(0.85);
  } else $('circle', svg)?.remove();
}

export const conMovimiento = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;

export function pintarPaso() {
  const P = procActual();
  const s = P.pasos[manual.paso];
  const u = s.u?.();
  if (!$('#flujo')) return;
  $$('.nodo').forEach((b, i) => {
    b.classList.toggle('ya', i < manual.paso);
    b.classList.toggle('va', i === manual.paso);
    b.toggleAttribute('aria-current', i === manual.paso);
  });
  $('#m_play').innerHTML = String(
    h`
      ${icono(manual.play ? 'pause' : 'play')}
      <span>${manual.play ? 'Pausar' : manual.paso === P.pasos.length - 1 ? 'Repetir' : 'Reproducir'}</span>
    `,
  );
  $('#m_vel').textContent = `Velocidad ${numero(manual.vel, manual.vel % 1 ? 1 : 0)}×`;
  $('#m_det').innerHTML = String(detallePaso(P, s, manual.paso));
  const t = $('#m_tel');
  const caja = t.parentElement;
  let html = '';
  if (u?.[0])
    try {
      html = pantalla(u[0], u[1]);
    } catch (e) {
      console.error(e);
    }
  t.className = 'tv v-' + (u?.[1] || '').split('-')[0];
  t.innerHTML = html || String(vacio('smartphone', 'Sin ejemplo disponible', 'Reinicia la demo para recuperarlo.'));
  $('#m_pie').textContent = u?.[0] ? `Pantalla real vista por ${nombreUsuario(u[0])}. El botón marcado es el que se usa en este paso.` : '';
  caja.scrollTop = 0;
  const f = u?.[2] && t.querySelector(u[2]);
  if (f) {
    f.classList.add('foco');
    const y = (f.getBoundingClientRect().top - caja.getBoundingClientRect().top) / (caja.getBoundingClientRect().height / caja.offsetHeight || 1);
    caja.scrollTo({ top: Math.max(0, y - 130), behavior: conMovimiento() ? 'smooth' : 'instant' });
  }
  hilos();
}

export function siguePaso() {
  clearTimeout(manual.reloj);
  if (!manual.play) return;
  manual.reloj = setTimeout(() => {
    if (ruta().v !== 'manual') {
      manual.play = false;
      return;
    }
    const n = procActual().pasos.length;
    if (manual.paso < n - 1) manual.paso++;
    if (manual.paso === n - 1) manual.play = false;
    pintarPaso();
    siguePaso();
  }, 5200 / manual.vel);
}

export let vigia;

export const alMontar = () => {
  reglasTelefono();
  pintarPaso();
  siguePaso();
  $('.procs [aria-current]')?.parentElement.scrollTo({ left: $('.procs [aria-current]').offsetLeft - 40 });
  vigia?.disconnect();
  vigia = new ResizeObserver(hilos);
  vigia.observe($('#flujo'));
};

/** Aviso superior cuando se sigue un paso del manual. */
export const barraGuia = () => {
  const g = ui.guia;
  const P = g && MANUAL.find((x) => x.id === g[0]);
  return P
    ? h`
      <div class="guia">
        <div><b>${P.t}, paso ${+g[1] + 1}</b><span>${P.pasos[g[1]].t}, como ${yo()?.nombre || 'visitante'}</span></div>
        ${enlace('manual-' + P.id, 'Volver al manual', 'sec', 'book-open')}
        <button type="button" data-a="finguia" aria-label="Cerrar esta ayuda">${icono('x')}</button>
      </div>
    `
    : '';
};
