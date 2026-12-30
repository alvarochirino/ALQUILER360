import { sumaMeses } from '@alquiler360/compartido/fechas.js';
import { MESES, bs, mes, numero } from '@alquiler360/compartido/formato.js';
import { hoy } from '../estado/estado.js';
import { h } from '../nucleo/dom.js';

/** Barras de los últimos seis meses: cobrado y pendiente. */
export function grafico(cobros, valor) {
  // seis meses, barras HTML
  const m = {};
  for (let i = -5; i <= 0; i++) m[sumaMeses(hoy().slice(0, 8) + '01', i).slice(0, 7)] = [0, 0];
  for (const x of cobros) {
    const k = x.ini.slice(0, 7);
    if (m[k]) m[k][x.estado === 'pagado' ? 0 : 1] += valor(x);
  }
  const max = Math.max(1, ...Object.values(m).map(([a, b]) => a + b));
  return h`
    <div class="graf">
      ${Object.entries(m).map(([k, [a, b]]) => h`
        <div title="${mes(k + '-01')}: cobrado ${bs(a)}, pendiente ${bs(b)}">
          <small>${numero(a + b)}</small>
          <div class="col">
            <i class="n3" style="height:${(b / max) * 100}%"></i>
            <i class="n1" style="height:${(a / max) * 100}%"></i>
          </div>
          <span>${MESES[+k.slice(5) - 1].slice(0, 3)}</span>
        </div>
      `)}
    </div>
    <p class="nota ley"><i class="pt n1"></i>Cobrado <i class="pt n3"></i>Pendiente, en Bs por mes de alquiler</p>
  `;
}
