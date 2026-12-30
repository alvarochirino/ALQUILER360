// Publicar, editar, pausar e inventariar inmuebles; y su revisión por Administración.
import { CONDICIONES } from '@alquiler360/compartido/catalogos.js';
import { cancelacionDe, textoPolitica } from '@alquiler360/compartido/estadias.js';
import { boton } from '../componentes/basicos.js';
import { abrirDialogo, aviso } from '../componentes/dialogo.js';
import { areaTexto, campo, formularioDialogo } from '../componentes/formulario.js';
import { enviar, estado, tarifas } from '../estado/estado.js';
import { ui } from '../estado/interfaz.js';
import { render } from '../navegacion/render.js';
import { ir } from '../navegacion/rutas.js';
import { $, h } from '../nucleo/dom.js';
import { subirFoto } from '../nucleo/fotos.js';
import { editorFotos } from '../pantallas/propietario/editar.js';
import { cantidad, hecho, valor } from './comunes.js';

const MAXIMO_FOTOS = 12;
const AVISO_ESTADO = {
  publicado: 'La unidad vuelve a estar publicada.',
  pausado: 'La unidad quedó oculta.',
  mantenimiento: 'La unidad quedó en mantenimiento.',
};
/** Un campo vacío usa la política general. */
const propio = (f, nombre) => (valor(f, nombre) === '' ? null : Math.round(cantidad(f, nombre)));
const pintarFotos = () => {
  const caja = $('#e_fotos');
  if (caja) caja.innerHTML = editorFotos(ui.borrador);
};

/** Sube las fotos elegidas y las agrega al borrador de la ficha. */
export async function agregarFotos(archivos) {
  const borrador = ui.borrador;
  aviso('Preparando fotos...');
  for (const archivo of [...archivos].slice(0, MAXIMO_FOTOS - borrador.fotos.length)) {
    try {
      borrador.fotos.push(await subirFoto(archivo));
    } catch (error) {
      aviso('No se pudo agregar una foto: ' + error.message);
    }
  }
  if (ui.borrador === borrador) pintarFotos();
}

export const acciones = {
  // ---------- Propietario
  cancelacion({ id }) {
    const p = estado.inmuebles[id];
    const { cancelDias, cancelNoches } = tarifas();
    abrirDialogo(
      'Cancelación de reservas',
      formularioDialogo(
        'cancelacion',
        id,
        h`
          <p class="ancho">${p.titulo}. Las reservas ya hechas conservan la política con la que se pidieron.</p>
          ${campo('ca_dias', 'Gratis hasta (días antes)', 'number', p.cancelDias ?? '', `min="0" max="60" step="1" placeholder="General: ${+cancelDias}" inputmode="numeric" data-calcula="cancelacion"`)}
          ${campo('ca_noches', 'Noches que se retienen después', 'number', p.cancelNoches ?? '', `min="0" max="30" step="1" placeholder="General: ${+cancelNoches}" inputmode="numeric" data-calcula="cancelacion"`)}
          <p class="aviso ancho" data-resultado>${textoPolitica(cancelacionDe(p, tarifas()))}</p>
          <p class="nota ancho">Deja un campo vacío para usar el valor general. Si cancela quien ofrece el inmueble, siempre se devuelve todo.</p>
        `,
        'Guardar',
      ),
    );
  },
  fquita({ i }) {
    ui.borrador.fotos.splice(+i, 1);
    pintarFotos();
  },
  fprim({ i }) {
    const { fotos } = ui.borrador;
    fotos.unshift(fotos.splice(+i, 1)[0]);
    pintarFotos();
  },
  async oquita({ id, o }) {
    await enviar('DELETE', `/inmuebles/${id}/inventario/${o}`);
    hecho('Objeto quitado.');
  },
  eliminar({ id }) {
    abrirDialogo(
      'Eliminar ficha',
      h`
        <p>Se borran la ficha, sus fotos, inventario, solicitudes y visitas. No se puede deshacer.</p>
        <div class="acciones">${boton('eliminarok', 'Sí, eliminar', 'pel', { id })}${boton('cerrar', 'Volver', 'sec')}</div>
      `,
    );
  },
  async eliminarok({ id }) {
    await enviar('DELETE', `/inmuebles/${id}`);
    hecho('Ficha eliminada.');
  },
  async estado({ id, e }) {
    await enviar('POST', `/inmuebles/${id}/estado`, { estado: e });
    hecho(AVISO_ESTADO[e]);
  },
  // ---------- Administración
  async verificar({ id }) {
    await enviar('POST', `/inmuebles/${id}/aprobar`);
    hecho('Ficha publicada.');
  },
  observar({ id }) {
    abrirDialogo(
      'Devolver con observación',
      formularioDialogo('observar', id, areaTexto('ob_t', 'Qué debe corregir', '', 'required maxlength="300"'), 'Devolver'),
    );
  },
};

const marcados = (f, nombre) => [...f.querySelectorAll(`[name="${nombre}"]:checked`)].map((x) => x.value);

export const formularios = {
  async ficha(f, id) {
    const borrador = ui.borrador;
    const mods = marcados(f, 'e_mods');
    const opciones = marcados(f, 'e_flags');
    if (!mods.length) return aviso('Elige al menos una modalidad.');
    if (!borrador.fotos.length) return aviso('Agrega al menos una foto.');
    if (mods.includes('opcion') && !cantidad(f, 'e_precio')) return aviso('Indica el precio de compra.');

    if (mods.includes('dia') && !cantidad(f, 'e_dia')) return aviso('Indica el precio por noche.');

    const ficha = {
      titulo: valor(f, 'e_titulo'),
      tipo: valor(f, 'e_tipo'),
      zona: valor(f, 'e_zona'),
      dir: valor(f, 'e_dir'),
      desc: valor(f, 'e_desc'),
      lat: borrador.lat,
      lng: borrador.lng,
      fotos: borrador.fotos,
      canon: cantidad(f, 'e_canon'),
      expensas: cantidad(f, 'e_expensas'),
      garantia: +valor(f, 'e_garantia'),
      minMeses: cantidad(f, 'e_min') || 1,
      precioDia: cantidad(f, 'e_dia') || null,
      precioSemana: cantidad(f, 'e_semana') || null,
      deposito: cantidad(f, 'e_deposito'),
      capacidad: cantidad(f, 'e_capacidad') || 1,
      horaEntrada: valor(f, 'e_hentra'),
      horaSalida: valor(f, 'e_hsale'),
      dorm: cantidad(f, 'e_dorm'),
      banos: cantidad(f, 'e_banos'),
      m2: cantidad(f, 'e_m2'),
      parq: cantidad(f, 'e_parq'),
      mods,
      amob: opciones.includes('amob'),
      mascotas: opciones.includes('mascotas'),
      serv: marcados(f, 'e_serv'),
      cond: Object.fromEntries(Object.keys(CONDICIONES).map((c) => [c, +valor(f, 'e_cond_' + c)])),
    };
    if (mods.includes('opcion')) ficha.opcion = { precio: cantidad(f, 'e_precio'), abono: cantidad(f, 'e_abono') };

    const nuevo = id === 'nuevo';
    const guardada = await enviar(nuevo ? 'POST' : 'PUT', nuevo ? '/inmuebles' : `/inmuebles/${id}`, ficha);
    ui.borrador = null;
    const faltaInventario = ficha.amob && !estado.inmuebles[guardada.id].inventario.length;
    ir(faltaInventario ? 'inventario-' + guardada.id : 'inmuebles');
    aviso(faltaInventario ? 'Ficha guardada. Ahora carga el inventario.' : nuevo ? 'Ficha enviada a revisión.' : guardada.aRevision ? 'Cambios guardados. El equipo revisa la ficha antes de volver a mostrarla.' : 'Cambios guardados.');
  },
  async cancelacion(f, id) {
    await enviar('PUT', `/inmuebles/${id}/cancelacion`, { dias: propio(f, 'ca_dias'), noches: propio(f, 'ca_noches') });
    hecho('Política de cancelación guardada.');
  },
  async objeto(f, id) {
    const amb = valor(f, 'o_amb');
    await enviar('POST', `/inmuebles/${id}/inventario`, {
      amb,
      obj: valor(f, 'o_obj'),
      cant: cantidad(f, 'o_cant'),
      estado: +valor(f, 'o_estado'),
      valor: cantidad(f, 'o_valor'),
    });
    render();
    $('#o_amb').value = amb; // lo usual es cargar varios objetos del mismo ambiente
    $('#o_obj').focus();
    aviso('Objeto agregado.');
  },
  async observar(f, id) {
    await enviar('POST', `/inmuebles/${id}/observar`, { observacion: valor(f, 'ob_t') });
    hecho('Ficha devuelta al propietario.');
  },
};

export const calculos = {
  cancelacion: (f) => textoPolitica(cancelacionDe({ cancelDias: propio(f, 'ca_dias'), cancelNoches: propio(f, 'ca_noches') }, tarifas())),
};
