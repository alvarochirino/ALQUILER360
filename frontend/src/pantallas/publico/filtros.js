// Filtros del buscador
import { MODALIDADES, SERVICIOS, TIPOS } from '@alquiler360/compartido/catalogos.js';
import { libre } from '@alquiler360/compartido/estadias.js';
import { boton } from '../../componentes/basicos.js';
import { campo, selector } from '../../componentes/formulario.js';
import { precioVisto, soloPorDias, zonas } from '../../estado/consultas.js';
import { estado, hoy } from '../../estado/estado.js';
import { ui } from '../../estado/interfaz.js';
import { LUGARES, km } from '../../estado/lugares.js';
import { crudo, h } from '../../nucleo/dom.js';
import { mapaExplorar } from './explorar.js';

/** ¿El inmueble cumple los filtros? `sin` permite ignorar uno. */
export function cumple(p, F, sin) {
  const pr = precioVisto(p).monto;
  // Un precio por noche no se compara con un tope mensual
  const comparable = F.mod === 'dia' || !soloPorDias(p);
  const conFechas = F.mod === 'dia' && F.entrada >= hoy() && F.salida > F.entrada;
  const si = (k, t) => sin === k || t;
  const t = `${p.titulo} ${p.zona} ${p.dir} ${p.desc}`.toLowerCase();
  const l = F.cerca && LUGARES.find((x) => x[0] === F.cerca);
  return (
    p.estado === 'publicado' &&
    si('q', !F.q || t.includes(F.q.toLowerCase())) &&
    si('zona', !F.zona || p.zona === F.zona) &&
    si('mod', !F.mod || p.mods.includes(F.mod)) &&
    si('fechas', !conFechas || libre(p.ocupado, F.entrada, F.salida)) &&
    si('min', !F.min || (comparable && pr >= +F.min)) &&
    si('max', !F.max || (comparable && pr <= +F.max)) &&
    si('dorm', p.dorm >= F.dorm) &&
    si('tipo', !F.tipo.length || F.tipo.includes(p.tipo)) &&
    si(
      'serv',
      F.serv.every((s) => p.serv.includes(s)),
    ) &&
    si('amob', !F.amob || p.amob) &&
    si('mascotas', !F.mascotas || p.mascotas) &&
    si('parq', !F.parq || p.parq > 0) &&
    si('verif', !F.verif || p.verificado) &&
    si('ingreso', !F.ingreso || F.mod === 'dia' || (comparable && pr <= +F.ingreso * 0.3)) &&
    si('cerca', !l || km(p.lat, p.lng, l[3], l[2]) <= +F.km) &&
    (sin === 'mapa' || !F.enMapa || !mapaExplorar || mapaExplorar.getBounds().contains([p.lat, p.lng]))
  );
}

/** Inmuebles filtrados y ordenados. */
export function resultados() {
  const F = ui.filtros;
  const l = F.cerca && LUGARES.find((x) => x[0] === F.cerca);
  const r = Object.values(estado.inmuebles).filter((p) => cumple(p, F));
  const ord = {
    rec: (a, b) => b.nota + b.verificado - a.nota - a.verificado,
    menor: (a, b) => precioVisto(a).monto - precioVisto(b).monto,
    mayor: (a, b) => precioVisto(b).monto - precioVisto(a).monto,
    nota: (a, b) => b.nota - a.nota,
    cerca: (a, b) => (l ? km(a.lat, a.lng, l[3], l[2]) - km(b.lat, b.lng, l[3], l[2]) : 0),
    m2: (a, b) => precioVisto(a).monto / a.m2 - precioVisto(b).monto / b.m2,
  };
  return r.sort(ord[F.orden] || ord.rec);
}

/** Cuántos habría con esos filtros. */
export const contarResultados = (F) => Object.values(estado.inmuebles).filter((p) => cumple(p, F)).length;

/** Cuántos filtros están puestos. */
export const filtrosActivos = () => {
  const F = ui.filtros;
  return (
    ['zona', 'mod', 'min', 'max', 'amob', 'mascotas', 'parq', 'verif', 'cerca', 'ingreso', 'enMapa'].filter((k) => F[k]).length +
    (F.dorm > 0) +
    F.tipo.length +
    F.serv.length
  );
};

export function panelFiltros() {
  const F = ui.filtros;
  const tk = (k, t, n) =>
    h`<label class="tick"><input type="checkbox" data-fil="${k}" ${F[k] && crudo('checked')}><span>${t}</span><em>${n}</em></label>`;
  const multi = (k, v, t) =>
    h`
      <label class="tick">
        <input type="checkbox" data-multi="${k}" value="${v}" ${F[k].includes(v) && crudo('checked')}>
        <span>${t}</span>
        <em>${contarResultados({ ...F, [k]: k === 'tipo' ? [v] : [...new Set([...F[k], v])] })}</em>
      </label>
    `;
  return h`
    <div class="fil-cab"><h2>Filtros</h2>${filtrosActivos() > 0 && boton('limpiar', 'Limpiar todo', 'txt')}</div>
    <fieldset>
      <legend>Tipo de alquiler</legend>
      ${selector('f_mod', 'Modalidad', [['', 'Todas'], ...Object.entries(MODALIDADES)], F.mod, 'data-fil="mod"')}
      ${F.mod === 'dia' && h`
        <div class="par">
          ${campo('f_entrada', 'Entrada', 'date', F.entrada, `data-fil="entrada" min="${hoy()}"`)}
          ${campo('f_salida', 'Salida', 'date', F.salida, `data-fil="salida" min="${F.entrada || hoy()}"`)}
        </div>
        <p class="nota">Con las dos fechas mostramos solo lo que está libre.</p>
      `}
    </fieldset>
    <fieldset>
      <legend>${F.mod === 'dia' ? 'Precio por noche (Bs)' : 'Total mensual (Bs)'}</legend>
      <div class="par">
        ${campo('f_min', 'Desde', 'number', F.min, 'data-fil="min" min="0" step="100" inputmode="numeric" placeholder="0"')}
        ${campo('f_max', 'Hasta', 'number', F.max, 'data-fil="max" min="0" step="100" inputmode="numeric" placeholder="Sin límite"')}
      </div>
      ${F.mod !== 'dia' && h`
        ${campo('f_ingreso', 'Mi ingreso mensual', 'number', F.ingreso, 'data-fil="ingreso" min="0" step="100" inputmode="numeric" placeholder="Opcional"')}
        <p class="nota">Con tu ingreso mostramos solo lo que cuesta hasta el 30%.</p>
      `}
    </fieldset>
    <fieldset>
      <legend>Ubicación</legend>
      ${selector('f_zona', 'Zona', [['', 'Todas'], ...zonas().map((z) => [z, z])], F.zona, 'data-fil="zona"')}
      ${selector(
    'f_cerca',
    'Cerca de',
    [
      ['', 'Cualquier lugar'],
      ...LUGARES.filter((l) => ['universidad', 'comercio', 'transporte', 'parque', 'salud'].includes(l[1]))
        .map((l) => [l[0], l[0]])
        .sort((a, b) => a[1].localeCompare(b[1])),
    ],
    F.cerca,
    'data-fil="cerca"',
  )}
      ${F.cerca &&
    selector(
      'f_km',
      'Distancia máxima',
      [
        [1, '1 km'],
        [2, '2 km'],
        [3, '3 km'],
        [5, '5 km'],
      ],
      F.km,
      'data-fil="km"',
    )}
    </fieldset>
    <fieldset>
      <legend>Dormitorios</legend>
      <div class="seg">
        ${[0, 1, 2, 3, 4].map((n) => h`<button type="button" data-a="dorm" data-n="${n}" aria-pressed="${String(F.dorm === n)}">${n ? n + '+' : 'Todos'}</button>`)}
      </div>
    </fieldset>
    <fieldset>
      <legend>Tipo de inmueble</legend>
      ${Object.entries(TIPOS)
    .filter(([k]) => Object.values(estado.inmuebles).some((p) => p.tipo === k))
    .map(([k, t]) => multi('tipo', k, t))}
    </fieldset>
    <fieldset>
      <legend>Condiciones</legend>
      ${tk('amob', 'Amoblado con inventario', contarResultados({ ...F, amob: true }))}
      ${tk('mascotas', 'Acepta mascotas', contarResultados({ ...F, mascotas: true }))}
      ${tk('parq', 'Con parqueo', contarResultados({ ...F, parq: true }))}
      ${tk('verif', 'Ficha verificada', contarResultados({ ...F, verif: true }))}
    </fieldset>
    <fieldset><legend>Servicios</legend>${Object.entries(SERVICIOS).map(([k, t]) => multi('serv', k, t))}</fieldset>
  `;
}
