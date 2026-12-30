// Buscador con filtros, lista y mapa
import { TIPOS, esComercial } from '@alquiler360/compartido/catalogos.js';
import { bs } from '@alquiler360/compartido/formato.js';
import L from 'leaflet';
import { boton, vacio } from '../../componentes/basicos.js';
import { selector } from '../../componentes/formulario.js';
import { tarjetaInmueble } from '../../componentes/tarjeta-inmueble.js';
import { precioVisto } from '../../estado/consultas.js';
import { ui } from '../../estado/interfaz.js';
import { CATLUG, LUGARES } from '../../estado/lugares.js';
import { crearMapa, pin } from '../../mapa/mapa.js';
import { ruta } from '../../navegacion/rutas.js';
import { local } from '../../nucleo/almacen-local.js';
import { $, crudo, h, icono } from '../../nucleo/dom.js';
import { fotoMini } from '../../nucleo/fotos.js';
import { filtrosActivos, panelFiltros, resultados } from './filtros.js';

const ANCHO_PRECIO = 84; // px que ocupa una etiqueta de precio en el mapa
const ALTO_PRECIO = 30;

export let mapaExplorar = null;

export let nodoMapa = null;

export let marcas = null;

export const vista = () => {
  const r = resultados();
  return h`
    <div class="ex ${ui.vistaMapa ? 'ver-mapa' : ''}">
      <aside class="filtros" id="filtros">${panelFiltros()}</aside>
      <div class="ex-lista">
        <div class="ex-barra">
          <label class="busca" for="f_q">
            ${icono('search')}
            <input id="f_q" data-fil="q" type="search" placeholder="Zona, calle o característica" value="${ui.filtros.q}" aria-label="Buscar">
          </label>
          ${boton('filtros', 'Filtros' + (filtrosActivos() ? ` (${filtrosActivos()})` : ''), 'sec solo-m', {}, 'sliders-horizontal')}
          ${boton('vermapa', 'Ver mapa', 'sec solo-cel', {}, 'map')}
        </div>
        <div class="ex-info">
          <h1 id="cuantos">${r.length} ${r.length === 1 ? 'inmueble' : 'inmuebles'}</h1>
          ${selector(
            'f_orden',
            'Ordenar por',
            [
              ['rec', 'Recomendados'],
              ['menor', 'Menor precio'],
              ['mayor', 'Mayor precio'],
              ['nota', 'Mejor valorados'],
              ['m2', 'Precio por m²'],
              ['cerca', 'Cercanía al lugar elegido'],
            ],
            ui.filtros.orden,
            'data-fil="orden"',
          )}
        </div>
        <div id="lista" class="lista">${listaResultados(r)}</div>
      </div>
      <div class="ex-mapa">
        <div id="hueco"></div>
        <label class="tick zona-m">
          <input type="checkbox" data-fil="enMapa" ${ui.filtros.enMapa && crudo('checked')}>
          <span>Buscar solo en esta zona</span>
        </label>
      </div>
      ${ui.vistaMapa && boton('vermapa', 'Ver lista', 'pri flota', {}, 'list-checks')}
    </div>
  `;
};

export const listaResultados = (r) =>
  r.length
    ? r.map(tarjetaInmueble)
    : vacio(
        'search',
        'Nada coincide con esos filtros',
        'Prueba con un precio mayor, otra zona o menos servicios.',
        boton('limpiar', 'Limpiar filtros', 'sec'),
      );

export const alMontar = () => {
  if (!nodoMapa) {
    nodoMapa = document.createElement('div');
    nodoMapa.className = 'mapa';
  }
  $('#hueco').replaceWith(nodoMapa);
  if (!mapaExplorar) {
    mapaExplorar = crearMapa(nodoMapa);
    mapaExplorar.setView([-17.778, -63.178], 13);
    marcas = L.layerGroup().addTo(mapaExplorar);
    mapaExplorar.on('zoomend', despejar);
    mapaExplorar.on('moveend', () => {
      if (ui.filtros.enMapa && ruta().v === 'explorar') refrescarExplorar(true);
    });
  }
  setTimeout(() => {
    mapaExplorar.invalidateSize();
    if (!nodoMapa._visto && nodoMapa.offsetWidth) {
      nodoMapa._visto = true;
      encuadrar();
    }
  }, 30);
  pintarMarcas();
};

/** Los precios no se tapan: el que caería encima de otro queda como punto hasta acercar el mapa. */
function despejar() {
  const puestos = [];
  marcas.eachLayer((m) => {
    const nodo = m.getElement?.();
    if (!nodo?.classList.contains('precio')) return;
    const { x, y } = mapaExplorar.latLngToLayerPoint(m.getLatLng());
    const tapa = puestos.some(([a, b]) => Math.abs(a - x) < ANCHO_PRECIO && Math.abs(b - y) < ALTO_PRECIO);
    nodo.classList.toggle('punto', tapa);
    if (!tapa) puestos.push([x, y]);
    m.setZIndexOffset(tapa ? 0 : 1000);
  });
}

export function pintarMarcas(sel) {
  if (!mapaExplorar) return;
  marcas.clearLayers();
  for (const p of resultados()) {
    const m = L.marker([p.lat, p.lng], {
      icon: pin(h`<b>${bs(precioVisto(p).monto)}</b>`, 'precio' + (sel === p.id ? ' sel' : '')),
      alt: p.titulo,
      keyboard: true,
    }).addTo(marcas);
    m.bindPopup(
      String(
        h`
          <a class="pop" href="#ficha-${p.id}">
            <img src="${fotoMini(p.fotos[0])}" alt="">
            <b>${p.titulo}</b>
            <span>${p.zona} · ${esComercial(p) ? TIPOS[p.tipo] : p.dorm + ' dorm.'} · ${p.m2} m²</span>
            <strong>${bs(precioVisto(p).monto)} ${precioVisto(p).por}</strong>
          </a>
        `,
      ),
      { closeButton: false, maxWidth: 240, minWidth: 220 },
    );
  }
  const l = ui.filtros.cerca && LUGARES.find((x) => x[0] === ui.filtros.cerca);
  if (l) {
    L.circle([l[3], l[2]], { radius: ui.filtros.km * 1000, color: '#b5391a', weight: 1.5, fillOpacity: 0.07 }).addTo(marcas);
    L.marker([l[3], l[2]], { icon: pin(h`${icono(CATLUG[l[1]][0])}<span>${l[0]}</span>`, 'lugar') }).addTo(marcas);
  }
  despejar();
}

/** Actualiza lista, filtros y mapa sin volver a dibujar la pantalla. */
export function refrescarExplorar(soloLista) {
  local.set('filtros', { ...ui.filtros, enMapa: false, q: '' });
  const r = resultados();
  $('#lista').innerHTML = listaResultados(r).s ?? r.map(tarjetaInmueble).join('');
  $('#cuantos').textContent = `${r.length} ${r.length === 1 ? 'inmueble' : 'inmuebles'}`;
  if (!soloLista) {
    const act = document.activeElement?.id;
    const f = $('#filtros');
    const y = f.scrollTop;
    if (!f.contains(document.activeElement) || document.activeElement.type !== 'number') {
      f.innerHTML = panelFiltros();
      f.scrollTop = y;
      if (act) document.getElementById(act)?.focus();
    }
  }
  const b = $('.ex-barra [data-a=filtros] span');
  if (b) b.textContent = 'Filtros' + (filtrosActivos() ? ` (${filtrosActivos()})` : '');
  const v = $('#dlg [data-a=cerrar] span');
  if (v && $('#dlg .filtros')) v.textContent = `Ver ${r.length} resultados`;
  pintarMarcas();
}

export function refiltrar() {
  if ($('#dlg').open && $('#dlg .filtros')) {
    const f = $('#dlg .filtros');
    const y = $('#dlg .d-cu').scrollTop;
    f.innerHTML = panelFiltros();
    $('#dlg .d-cu').scrollTop = y;
  }
  refrescarExplorar();
}

/** Ajusta el mapa a los resultados. */
export function encuadrar() {
  if (!mapaExplorar || ui.filtros.enMapa) return;
  const g = resultados().map((p) => [p.lat, p.lng]);
  const l = ui.filtros.cerca && LUGARES.find((x) => x[0] === ui.filtros.cerca);
  if (l) g.push([l[3], l[2]]);
  if (g.length) mapaExplorar.fitBounds(g, { padding: [50, 50], maxZoom: 15 });
}
