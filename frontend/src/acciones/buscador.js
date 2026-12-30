// Filtros, guardados, galería de fotos y formulario de interesados.
import { boton } from '../componentes/basicos.js';
import { abrirDialogo, aviso, cerrarDialogo } from '../componentes/dialogo.js';
import { tarjetaInmueble } from '../componentes/tarjeta-inmueble.js';
import { masBaratos } from '../estado/consultas.js';
import { enviar, estado } from '../estado/estado.js';
import { FILTROS0, ui, yo } from '../estado/interfaz.js';
import { render } from '../navegacion/render.js';
import { ir, ruta } from '../navegacion/rutas.js';
import { local } from '../nucleo/almacen-local.js';
import { $, $$, h } from '../nucleo/dom.js';
import { fotoOk } from '../nucleo/fotos.js';
import { elegirTema, temaActual } from '../nucleo/tema.js';
import { refiltrar } from '../pantallas/publico/explorar.js';
import { panelFiltros, resultados } from '../pantallas/publico/filtros.js';
import { valor } from './comunes.js';

export const acciones = {
  /** El botón de la barra alterna; en “Más opciones” se elige también el automático. */
  tema({ t }) {
    elegirTema(t ?? (temaActual() === 'dark' ? 'light' : 'dark'));
    render();
  },
  cerrar: cerrarDialogo,
  vermapa() {
    ui.vistaMapa = !ui.vistaMapa;
    render();
  },
  filtros() {
    abrirDialogo(
      'Filtros',
      h`
        <div class="filtros">${panelFiltros()}</div>
        <div class="d-pie">${boton('cerrar', `Ver ${resultados().length} resultados`, 'pri')}</div>
      `,
      'alto',
    );
  },
  limpiar() {
    ui.filtros = { ...FILTROS0 };
    local.set('filtros', ui.filtros);
    cerrarDialogo();
    render();
  },
  dorm({ n }) {
    ui.filtros.dorm = +n;
    refiltrar();
  },
  /** Guarda o quita un inmueble de los favoritos de este dispositivo. */
  fav({ id }) {
    ui.fav = ui.fav.includes(id) ? ui.fav.filter((x) => x !== id) : [...ui.fav, id];
    local.set('fav', ui.fav);
    $$(`.fav[data-id="${CSS.escape(id)}"]`).forEach((b) => b.setAttribute('aria-pressed', ui.fav.includes(id)));
    if (ruta().v === 'guardados') render();
  },
  mini({ i }) {
    ui.foto = +i;
    $('#fotog').src = fotoOk(estado.inmuebles[ruta().id].fotos[ui.foto]);
    $('.gal-g').dataset.i = i;
    $$('.gal-m button').forEach((b, n) => b.setAttribute('aria-pressed', n === ui.foto));
  },
  foto({ i }) {
    const p = estado.inmuebles[ruta().id];
    abrirDialogo(
      p.titulo,
      h`
        <div class="visor">
          ${p.fotos.map((f, n) => h`<img id="vf${n}" src="${fotoOk(f)}" alt="Foto ${n + 1} de ${p.fotos.length}">`)}
        </div>
        <div class="d-pie">
          ${boton('mover', 'Anterior', 'sec', { n: -1 }, 'chevron-left')}
          ${boton('mover', 'Siguiente', 'sec', { n: 1 }, 'chevron-right')}
        </div>
      `,
      'grande',
    );
    $('#vf' + i)?.scrollIntoView({ behavior: 'instant', inline: 'center', block: 'nearest' });
  },
  mover({ n }) {
    const visor = $('.visor');
    visor.scrollBy({ left: +n * visor.clientWidth, behavior: 'smooth' });
  },
  economicas({ id }) {
    const lista = masBaratos(estado.inmuebles[id], yo()?.ingreso);
    abrirDialogo(
      'Opciones más económicas',
      lista.length
        ? h`
          <p>Tomamos como tope el 30% de tu ingreso declarado.</p>
          <div class="cards">${lista.map(({ q }) => tarjetaInmueble(q))}</div>
        `
        : h`<p>No hay publicaciones más económicas para tu ingreso ahora mismo. Proponer un acuerdo de pago es la mejor salida.</p>`,
    );
  },
};

export const formularios = {
  buscar(f) {
    ui.filtros = { ...FILTROS0, zona: valor(f, 'b_zona'), max: valor(f, 'b_max') };
    ir('explorar');
  },
  async interes(f) {
    await enviar('POST', '/interesados', {
      nombre: valor(f, 'i_nombre'),
      contacto: valor(f, 'i_contacto'),
      perfil: valor(f, 'i_perfil'),
      zona: valor(f, 'i_zona'),
      msg: valor(f, 'i_msg'),
      acepta: f.elements.i_ok.checked,
    });
    f.reset();
    aviso('Gracias. Recibimos tus datos.');
  },
};
