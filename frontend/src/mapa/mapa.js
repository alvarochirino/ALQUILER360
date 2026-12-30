// Mapa propio: las calles se dibujan en canvas sobre Leaflet, sin servicios externos
import L from 'leaflet';
import { CALLES, etiquetasZoom } from './calles.js';

export function capaCalles() {
  const Capa = L.GridLayer.extend({
    createTile(co) {
      const D = Math.min(2, devicePixelRatio || 1);
      const t = document.createElement('canvas');
      t.width = t.height = 256 * D;
      if (!CALLES) return t;
      const x = t.getContext('2d');
      const z = co.z;
      const k = 2 ** z;
      const ox = co.x * 256;
      const oy = co.y * 256;
      const col = colorMapa;
      x.scale(D, D);
      const junta = (n) => {
        const s = new Set();
        const l = CALLES.lado;
        const e = 8 / k;
        for (let i = Math.floor((ox / k - e) / l); i <= ((ox + 256) / k + e) / l; i++)
          for (let m = Math.floor((oy / k - e) / l); m <= ((oy + 256) / k + e) / l; m++) (CALLES[n].get(i + ',' + m) || []).forEach((q) => s.add(q));
        return s;
      };
      const traza = (s, cierra) => {
        x.beginPath();
        for (const { p } of s) {
          x.moveTo(p[0] * k - ox, p[1] * k - oy);
          for (let i = 2; i < p.length; i += 2) x.lineTo(p[i] * k - ox, p[i + 1] * k - oy);
          if (cierra) x.closePath();
        }
      };
      x.lineJoin = x.lineCap = 'round';
      traza(junta('verde'), 1);
      x.fillStyle = col('verde');
      x.fill();
      traza(junta('agua'), 1);
      x.fillStyle = col('agua');
      x.fill();
      traza(junta('rio'));
      x.strokeStyle = col('agua');
      x.lineWidth = z > 13 ? 2.4 : 1.2;
      x.stroke();
      const g = Math.max(0.35, 2 ** (z - 15));
      for (const [n, w, min, c] of [
        ['d', 4.5, 13, 'calle'],
        ['c', 6.5, 12, 'calle'],
        ['b', 8.5, 0, 'calle'],
        ['a', 10.5, 0, 'troncal'],
      ]) {
        if (z < min) continue;
        const s = junta(n);
        traza(s);
        if (z >= 14) {
          x.strokeStyle = col('borde');
          x.lineWidth = w * g + 1.4;
          x.stroke();
        }
        x.strokeStyle = col(c);
        x.lineWidth = Math.max(n === 'd' ? 0.6 : 1.3, w * g);
        x.stroke();
      }
      if (z >= 13) {
        x.font = '500 11px Figtree, system-ui, sans-serif';
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        for (const e of etiquetasZoom(z)) {
          if (e.x < ox - 130 || e.x > ox + 386 || e.y < oy - 130 || e.y > oy + 386) continue;
          x.save();
          x.translate(e.x - ox, e.y - oy);
          x.rotate((e.g * Math.PI) / 180);
          x.lineWidth = 3;
          x.strokeStyle = col('halo');
          x.strokeText(e.t, 0, 0);
          x.fillStyle = col('texto');
          x.fillText(e.t, 0, 0);
          x.restore();
        }
      }
      return t;
    },
  });
  return new Capa({ minZoom: 11, maxZoom: 17 });
}

/** Crea un mapa de Leaflet con las calles y los colores del sistema. */
export function crearMapa(nodo, op = {}) {
  const m = L.map(nodo, {
    zoomControl: false,
    attributionControl: true,
    minZoom: 11,
    maxZoom: 17,
    maxBounds: [
      [-17.9, -63.3],
      [-17.66, -63.05],
    ],
    scrollWheelZoom: op.rueda !== false,
    ...op.leaflet,
  });
  m.attributionControl.setPrefix(false).addAttribution('© colaboradores de OpenStreetMap, Overture Maps');
  L.control.zoom({ position: 'bottomright', zoomInTitle: 'Acercar', zoomOutTitle: 'Alejar' }).addTo(m);
  const c = capaCalles().addTo(m);
  nodo.classList.add('leaflet-host');
  nodo._capa = c;
  nodo._mapa = m;
  // Al cambiar de pantalla el mapa se quita: el observador no debe tocar un mapa que ya no existe
  const observador = new ResizeObserver(() => nodo.isConnected && m.invalidateSize());
  observador.observe(nodo);
  m.on('unload', () => observador.disconnect());
  return m;
}

/** Lee un color --m-* del tema actual. light-dark() solo se resuelve en un elemento real, por eso usa una sonda. */
export function colorMapa(n) {
  let e = document.getElementById('sonda');
  if (!e) {
    e = document.createElement('i');
    e.id = 'sonda';
    e.hidden = true;
    document.body.append(e);
  }
  e.style.color = `var(--m-${n})`;
  return getComputedStyle(e).color;
}

/** Marcador hecho con HTML. */
export const pin = (html, clase) => L.divIcon({ className: 'pin ' + clase, html: String(html), iconSize: null });
