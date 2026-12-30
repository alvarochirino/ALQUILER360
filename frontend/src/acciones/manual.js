// Manual dinámico y base de datos de prueba (solo en la demo).
import { aviso } from '../componentes/dialogo.js';
import { FILTROS0, rol, ui, yo } from '../estado/interfaz.js';
import { render } from '../navegacion/render.js';
import { ir } from '../navegacion/rutas.js';
import { manual, pintarPaso, procActual, siguePaso } from '../pantallas/demo/manual.js';
import { buscador } from '../pantallas/demo/procesos.js';
import { cambiarPerfil } from './acceso.js';

const SIGUIENTE_VELOCIDAD = { 1: 1.5, 1.5: 2, 2: 0.5, 0.5: 1 };
const actualizar = () => {
  pintarPaso();
  siguePaso();
};

export const acciones = {
  mpaso({ i, n }) {
    const ultimo = procActual().pasos.length - 1;
    manual.paso = i != null ? +i : Math.max(0, Math.min(ultimo, manual.paso + +n));
    actualizar();
  },
  mplay() {
    manual.play = !manual.play;
    if (manual.play && manual.paso === procActual().pasos.length - 1) manual.paso = 0;
    actualizar();
  },
  mvel() {
    manual.vel = SIGUIENTE_VELOCIDAD[manual.vel];
    actualizar();
  },
  /** Lleva a la pantalla real de un paso con la persona que lo hace. u: persona, r: pantalla, s: botón, g: paso del manual */
  async paso({ u, r, s, g }) {
    if (u) await cambiarPerfil(u);
    else if (rol() !== 'inquilino') await cambiarPerfil(buscador()?.id || '');
    ui.guia = g ? g.split('|') : null;
    ui.foco = s || '';
    if (r === 'explorar') ui.filtros = { ...FILTROS0 };
    manual.play = false;
    ir(r);
    aviso(`Ahora eres ${yo()?.nombre || 'visitante'}`);
  },
  finguia() {
    ui.guia = null;
    render();
  },
  verestado({ e }) {
    ui.db = { t: 'unidades', e, q: '' };
    ir('datos');
  },
  dbt({ t }) {
    ui.db.t = t;
    ui.db.q = '';
    render();
  },
  dbe({ e }) {
    ui.db.e = e;
    render();
  },
};
