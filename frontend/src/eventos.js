// Conecta la página con las acciones: un solo oyente por tipo de evento.
import { agregarFotosPreparacion } from './acciones/gestor.js';
import { ACCIONES, CALCULOS, FORMULARIOS } from './acciones/index.js';
import { agregarFotos } from './acciones/inmuebles.js';
import { desglose, resumenNeto } from './componentes/costos.js';
import { aviso, cerrarDialogo } from './componentes/dialogo.js';
import { cargarEstado, escucharCambios, estado, sesion } from './estado/estado.js';
import { ui } from './estado/interfaz.js';
import { render } from './navegacion/render.js';
import { ir, ruta } from './navegacion/rutas.js';
import { $, $$, etiquetarTablas } from './nucleo/dom.js';
import { tablaDatos } from './pantallas/demo/datos.js';
import { encuadrar, marcas, refiltrar, refrescarExplorar } from './pantallas/publico/explorar.js';

const ESPERA_FILTRO = 180; // ms desde la última tecla
let relojFiltro;
let accionEnCurso = false;

/** La sesión venció o se cerró desde otro dispositivo: vuelve a la vista de visitante. */
async function sesionTerminada() {
  if (!sesion.yo) return false;
  await cargarEstado().catch(() => {});
  if (sesion.yo) return false;
  ui.usuario = '';
  cerrarDialogo();
  ir('inicio');
  aviso('Tu sesión terminó. Entra otra vez.');
  return true;
}

/** Ejecuta una acción y muestra el error, si lo hay. Mientras dura, ignora otros toques para no repetirla. */
async function ejecutar(tarea, boton) {
  if (accionEnCurso) return;
  accionEnCurso = true;
  if (boton) boton.disabled = true;
  try {
    await tarea();
  } catch (error) {
    console.error(error);
    if (error.codigo === 401 && (await sesionTerminada())) return;
    aviso(error.message || 'No se pudo completar. Intenta otra vez.');
  } finally {
    accionEnCurso = false;
    if (boton) boton.disabled = false;
  }
}

function alTocar(e) {
  const boton = e.target.closest('[data-a]');
  if (boton) {
    e.preventDefault();
    const accion = ACCIONES[boton.dataset.a];
    if (accion) ejecutar(() => accion(boton.dataset));
  } else if (e.target.id === 'dlg') cerrarDialogo();
  else if (e.target.closest('#dlg a[href^="#"]')) cerrarDialogo();
}

function alEnviar(e) {
  const formulario = e.target.closest('[data-f]');
  if (!formulario) return;
  e.preventDefault();
  ejecutar(() => FORMULARIOS[formulario.dataset.f](formulario, formulario.dataset.id), formulario.querySelector('button.pri'));
}

function alEscribir({ target: campo }) {
  const { fil, db, calc, filtra, calcula, guarda } = campo.dataset;
  if (guarda && ui.preparacion) ui.preparacion[guarda] = campo.value;
  if (calcula) $('[data-resultado]', campo.form).innerHTML = String(CALCULOS[calcula](campo.form));
  if (filtra) {
    const buscado = campo.value.toLowerCase();
    $$(filtra).forEach((n) => n.classList.toggle('no', !n.textContent.toLowerCase().includes(buscado)));
  }
  if (fil && campo.type !== 'checkbox' && campo.tagName !== 'SELECT') {
    ui.filtros[fil] = campo.value;
    clearTimeout(relojFiltro);
    relojFiltro = setTimeout(() => ruta().v === 'explorar' && refrescarExplorar(), ESPERA_FILTRO);
  }
  if (db) {
    ui.db[db] = campo.value;
    $('#db_t').innerHTML = tablaDatos();
    etiquetarTablas($('#db_t'));
  }
  if (campo.id === 'pf_q') {
    const buscado = campo.value.toLowerCase();
    $$('#dlg .linea').forEach((n) => n.classList.toggle('no', !n.textContent.toLowerCase().includes(buscado)));
  }
  if (calc) {
    ui.calc[calc] = Math.max(0, +campo.value || 0);
    $$(`[data-calc="${calc}"]`).forEach((x) => {
      if (x !== campo) x.value = campo.value;
    });
    $('#desglose').innerHTML = desglose(ui.calc.canon, ui.calc.expensas);
  }
  if (campo.id === 'e_canon') $('#e_neto').innerHTML = +campo.value ? resumenNeto(+campo.value) : '';
}

function alCambiar({ target: campo }) {
  const { fil, multi, sube } = campo.dataset;
  if (fil && (campo.type === 'checkbox' || campo.tagName === 'SELECT')) {
    ui.filtros[fil] = campo.type === 'checkbox' ? campo.checked : campo.value;
    if (fil === 'cerca' && campo.value) ui.filtros.orden = 'cerca';
    refiltrar();
    if (fil === 'cerca' || fil === 'zona') encuadrar();
  }
  if (multi) {
    const elegidos = ui.filtros[multi];
    ui.filtros[multi] = campo.checked ? [...elegidos, campo.value] : elegidos.filter((x) => x !== campo.value);
    refiltrar();
  }
  if (sube) ejecutar(() => (sube === 'preparacion' ? agregarFotosPreparacion(campo.files, campo.dataset) : agregarFotos(campo.files)));
}

/** Al pasar por una tarjeta del buscador se resalta su precio en el mapa. */
function alPasar(e) {
  const tarjeta = e.target.closest('.ex .tar');
  $$('.pin.precio.sel').forEach((n) => n.classList.remove('sel'));
  if (!tarjeta) return;
  marcas?.eachLayer((m) => {
    if (m.getLatLng && estado.inmuebles[tarjeta.dataset.id]?.lat === m.getLatLng().lat) m.getElement?.()?.classList.add('sel');
  });
}

// Un cambio que llega de otro dispositivo no debe borrar lo que se está escribiendo
let porDibujar = false;
const escribiendo = () => $('#dlg').open || ruta().v === 'editar' || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '');
function alLlegarCambios() {
  if (escribiendo()) porDibujar = true;
  else render();
}
function alSoltarCampo() {
  setTimeout(() => {
    if (!porDibujar || escribiendo()) return;
    porDibujar = false;
    render();
  }, 300);
}

export function conectarEventos() {
  document.addEventListener('click', alTocar);
  document.addEventListener('submit', alEnviar);
  document.addEventListener('input', alEscribir);
  document.addEventListener('change', alCambiar);
  document.addEventListener('mouseover', alPasar);
  document.addEventListener('focusout', alSoltarCampo);
  $('#dlg').addEventListener('close', () => {
    $('#dlg').innerHTML = '';
  });
  addEventListener('hashchange', () => {
    cerrarDialogo();
    render();
  });
  escucharCambios(alLlegarCambios);
}
