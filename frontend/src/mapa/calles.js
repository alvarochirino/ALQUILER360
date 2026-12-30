// Calles reales de Santa Cruz (OpenStreetMap vía Overture Maps), leídas de public/mapa/calles.json
import { $$ } from '../nucleo/dom.js';

export let CALLES = null;

const lectura = fetch('mapa/calles.json')
  .then((r) => r.json())
  .then(prepararCalles)
  .catch(() => null);

const redibujar = () => $$('.leaflet-host').forEach((n) => n._capa?.redraw());
lectura.then((c) => {
  CALLES = c;
  redibujar(); // mapas que ya estaban en pantalla
});
// Al pasar de claro a oscuro cambian los colores del mapa
addEventListener('cambio-tema', redibujar);

export function prepararCalles(j) {
  const px = (lat, lng) => {
    const s = Math.sin((lat * Math.PI) / 180);
    return [((lng + 180) / 360) * 256, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * 256];
  };
  const lin = (a) => {
    let x = 0;
    let y = 0;
    let b = [1e9, 1e9, -1e9, -1e9];
    const p = [];
    for (let i = 0; i < a.length; i += 2) {
      x += a[i];
      y += a[i + 1];
      const q = px(y / 1e5, x / 1e5);
      p.push(q[0], q[1]);
      b = [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[0]), Math.max(b[3], q[1])];
    }
    return { p, b };
  };
  const o = {};
  const lado = 256 / 2 ** 15; // índice por celdas para dibujar solo lo visible
  for (const k of ['verde', 'agua', 'rio', 'd', 'c', 'b', 'a']) {
    o[k] = new Map();
    for (const a of j[k]) {
      const l = lin(a);
      for (let i = Math.floor(l.b[0] / lado); i <= l.b[2] / lado; i++)
        for (let m = Math.floor(l.b[1] / lado); m <= l.b[3] / lado; m++) {
          const c = i + ',' + m;
          (o[k].get(c) || o[k].set(c, []).get(c)).push(l);
        }
    }
  }
  o.lado = lado;
  o.lab = j.lab.map(([x, y, t, g]) => ({ q: px(y, x), t, g }));
  return o;
}

export const etiquetas = {};

export function etiquetasZoom(z) {
  if (etiquetas[z]) return etiquetas[z];
  const k = 2 ** z;
  const r = [];
  for (const l of CALLES.lab) {
    const x = l.q[0] * k;
    const y = l.q[1] * k;
    const w = l.t.length * 3.4 + 10;
    if (!r.some((e) => Math.abs(e.x - x) < w + e.w && Math.abs(e.y - y) < 34)) r.push({ x, y, w, t: l.t, g: l.g });
  }
  return (etiquetas[z] = r);
}
