// Une las acciones de botones (data-a="nombre") y de formularios (data-f="nombre").
import * as acceso from './acceso.js';
import * as administracion from './administracion.js';
import * as buscador from './buscador.js';
import * as cobros from './cobros.js';
import * as contratos from './contratos.js';
import * as estadias from './estadias.js';
import * as gestor from './gestor.js';
import * as inmuebles from './inmuebles.js';
import * as mantenimiento from './mantenimiento.js';
import * as manual from './manual.js';
import * as solicitudes from './solicitudes.js';

const grupos = [acceso, buscador, solicitudes, estadias, gestor, contratos, cobros, mantenimiento, inmuebles, administracion, manual];

export const ACCIONES = Object.assign({}, ...grupos.map((g) => g.acciones));
export const FORMULARIOS = Object.assign({}, ...grupos.map((g) => g.formularios));
/** Resultados que se recalculan al escribir (data-calcula="nombre"); se muestran en [data-resultado] del formulario. */
export const CALCULOS = Object.assign({}, ...grupos.map((g) => g.calculos));
