// Lo que recuerda la pantalla y no se guarda en el servidor.
import { local } from '../nucleo/almacen-local.js';
import { estado, sesion } from './estado.js';

export const FILTROS0 = {
  q: '',
  zona: '',
  mod: '',
  entrada: '', // fechas, al buscar por días
  salida: '',
  min: '',
  max: '',
  dorm: 0,
  tipo: [],
  serv: [],
  amob: false,
  mascotas: false,
  parq: false,
  verif: false,
  cerca: '',
  km: 2,
  ingreso: '',
  orden: 'rec',
  enMapa: false,
};

export const ui = {
  usuario: '', // quién mira la pantalla; igual a sesion.yo salvo dentro del manual
  filtros: { ...FILTROS0, ...local.get('filtros', {}) },
  fav: local.get('fav', []), // inmuebles guardados
  vistaMapa: false, // en celular: mapa en lugar de lista
  foto: 0, // foto abierta en la ficha
  borrador: null, // ficha que se está editando
  preparacion: null, // lo escrito en la preparación abierta
  calc: { canon: 4000, expensas: 250 }, // calculadora
  guia: null, // paso del manual que se está siguiendo: [proceso, número]
  foco: '', // botón que se resalta al llegar desde el manual
};

export const yo = () => estado.usuarios[ui.usuario];
export const rol = () => yo()?.rol || 'visita';
export const esDemo = () => sesion.demo;
/** Elige el texto según el modo: demo con datos ficticios o producto. */
export const enDemo = (textoDemo, textoProducto) => (sesion.demo ? textoDemo : textoProducto);
