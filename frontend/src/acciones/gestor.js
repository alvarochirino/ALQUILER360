// Encargos a gestores, preparación de inmuebles, insumos y comisiones.
import { INSUMOS_BASE } from '@alquiler360/compartido/catalogos.js';
import { bs } from '@alquiler360/compartido/formato.js';
import { boton, fila } from '../componentes/basicos.js';
import { abrirDialogo, aviso, cerrarDialogo } from '../componentes/dialogo.js';
import { areaTexto, campo, formularioDialogo, selector } from '../componentes/formulario.js';
import { soloPorDias } from '../estado/consultas.js';
import { enviar, estado, tarifas } from '../estado/estado.js';
import { ui } from '../estado/interfaz.js';
import { render } from '../navegacion/render.js';
import { ir } from '../navegacion/rutas.js';
import { h } from '../nucleo/dom.js';
import { subirFoto } from '../nucleo/fotos.js';
import { cantidad, hecho, valor } from './comunes.js';

const MAXIMO_FOTOS = 12;
const FILAS_NUEVAS = 3; // renglones vacíos para agregar insumos

/** Cuánto ganaría el gestor con esos porcentajes. */
function ejemplo(p, comision, preparacion) {
  return h`
    ${!soloPorDias(p) && fila('Ganaría por un mes de alquiler', bs((p.canon * comision) / 100))}
    ${p.precioDia > 0 && fila('Ganaría por cinco noches y preparación', bs((p.precioDia * 5 * (comision + preparacion)) / 100))}
  `;
}

/** Sube las fotos y las agrega a la preparación. */
export async function agregarFotosPreparacion(archivos, { id }) {
  const { fotos } = estado.preparaciones[id];
  const nuevas = [];
  aviso('Subiendo fotos...');
  for (const archivo of [...archivos].slice(0, MAXIMO_FOTOS - fotos.length)) nuevas.push(await subirFoto(archivo));
  await enviar('PATCH', `/preparaciones/${id}`, { fotos: [...fotos, ...nuevas] });
  hecho(nuevas.length === 1 ? 'Foto agregada.' : 'Fotos agregadas.');
}

export const acciones = {
  // ---------- Encargos
  encargar({ id }) {
    const p = estado.inmuebles[id];
    const { gestorComision, gestorPreparacion } = tarifas();
    const gestores = Object.values(estado.usuarios).filter((u) => u.rol === 'gestor').sort((a, b) => b.verif - a.verif || a.nombre.localeCompare(b.nombre));
    if (!gestores.length) return aviso('Todavía no hay gestores registrados.');
    abrirDialogo(
      'Encargar a un gestor',
      formularioDialogo(
        'encargo',
        id,
        h`
          <p class="ancho">El gestor ofrece ${p.titulo}, responde a los interesados, recibe a los huéspedes y lo deja listo. Tú sigues firmando los contratos y fijando los precios.</p>
          ${selector('eg_gestor', 'Gestor', gestores.map((u) => [u.id, `${u.nombre}${u.verif ? ', verificado' : ''}`]), gestores[0].id)}
          ${campo('eg_comision', 'Por alquilar (% de cada alquiler cobrado)', 'number', gestorComision, 'min="0" max="50" step="any" required inputmode="decimal" data-calcula="encargo"')}
          ${campo('eg_preparacion', 'Por dejarlo listo (% del alquiler)', 'number', gestorPreparacion, 'min="0" max="50" step="any" required inputmode="decimal" data-calcula="encargo"')}
          <div class="ancho" data-resultado>${ejemplo(p, gestorComision, gestorPreparacion)}</div>
          ${areaTexto('eg_msg', 'Mensaje (opcional)', '', 'maxlength="400"')}
          <p class="nota ancho">Son valores de partida: acuérdenlos entre ustedes. Las compras de insumos se reembolsan aparte. El encargo empieza cuando el gestor acepta.</p>
        `,
        'Enviar propuesta',
      ),
    );
  },
  porcentajes({ id }) {
    const e = estado.encargos[id];
    const p = estado.inmuebles[e.inm];
    abrirDialogo(
      'Cambiar porcentajes',
      formularioDialogo(
        'porcentajes',
        id,
        h`
          <p class="ancho">${p.titulo}. Vale para lo que se cobre desde ahora; lo ya ganado no cambia. Se avisa a las dos partes.</p>
          ${campo('eg_comision', 'Por alquilar (%)', 'number', e.comision, 'min="0" max="50" step="any" required inputmode="decimal" data-calcula="porcentajes"')}
          ${campo('eg_preparacion', 'Por dejarlo listo (%)', 'number', e.preparacion, 'min="0" max="50" step="any" required inputmode="decimal" data-calcula="porcentajes"')}
          <div class="ancho" data-resultado>${ejemplo(p, e.comision, e.preparacion)}</div>
        `,
        'Guardar',
      ),
    );
  },
  async encargook({ id, r }) {
    const acepta = r === '1';
    await enviar('POST', `/encargos/${id}/respuesta`, { acepta });
    hecho(acepta ? 'Encargo aceptado. Ya puedes administrar el inmueble.' : 'Se avisó al propietario.');
    if (!acepta) ir('inmuebles');
  },
  encargofin({ id }) {
    const e = estado.encargos[id];
    const activo = e.estado === 'activo';
    abrirDialogo(
      activo ? 'Terminar encargo' : 'Retirar propuesta',
      h`
        <p>${activo ? 'El inmueble vuelve a manos del propietario, con las reservas y preparaciones abiertas. Lo ya ganado se paga.' : 'El gestor ya no podrá aceptarla.'}</p>
        <div class="acciones">${boton('encargofinok', activo ? 'Terminar encargo' : 'Retirar', 'pel', { id })}${boton('cerrar', 'Volver', 'sec')}</div>
      `,
    );
  },
  async encargofinok({ id }) {
    await enviar('POST', `/encargos/${id}/terminar`);
    cerrarDialogo();
    ir('inmuebles');
    aviso('Encargo terminado.');
  },

  // ---------- Preparación
  async preparar({ id }) {
    const { id: preparacion } = await enviar('POST', '/preparaciones', { inmueble: id });
    ir('preparacion-' + preparacion);
  },
  async tarea({ id, t, v }) {
    await enviar('PATCH', `/preparaciones/${id}`, { tareas: { [t]: v === '1' } });
    render();
  },
  async prepquita({ id, i }) {
    await enviar('PATCH', `/preparaciones/${id}`, { fotos: estado.preparaciones[id].fotos.filter((_, n) => n !== +i) });
    hecho('Foto quitada.');
  },

  // ---------- Insumos
  insumos({ id }) {
    const lista = estado.insumos[id]?.length ? estado.insumos[id] : INSUMOS_BASE.map(([nombre, minimo]) => ({ id: '', nombre, minimo, stock: 0 }));
    const filas = [...lista, ...Array.from({ length: FILAS_NUEVAS }, () => ({ id: '', nombre: '', minimo: 1, stock: 0 }))];
    abrirDialogo(
      'Material higiénico e insumos',
      formularioDialogo(
        'insumos',
        id,
        h`
          <p class="ancho">Lo que debe haber cada vez que entra alguien. Para quitar uno, borra su nombre.</p>
          <div class="ancho insumos">
            <b>Insumo</b><b>Hay</b><b>Mínimo</b>
            ${filas.map((x, i) => h`
              <input name="n${i}" value="${x.nombre}" data-id="${x.id}" maxlength="60" aria-label="Insumo ${i + 1}" placeholder="Agregar otro">
              <input name="s${i}" type="number" value="${x.stock}" min="0" max="999" inputmode="numeric" aria-label="Cuánto hay de ${x.nombre || 'este insumo'}">
              <input name="m${i}" type="number" value="${x.minimo}" min="0" max="999" inputmode="numeric" aria-label="Mínimo de ${x.nombre || 'este insumo'}">
            `)}
          </div>
        `,
        'Guardar',
      ),
    );
  },

  // ---------- Administración
  pagargestor({ id, m, n }) {
    abrirDialogo(
      'Pagar comisiones',
      h`
        <p>Confirma que ya transferiste ${bs(+m)} a ${n}. Todos sus conceptos pendientes quedarán como pagados.</p>
        <div class="acciones">${boton('pagargestorok', 'Ya transferí', 'pri', { id })}${boton('cerrar', 'Volver', 'sec')}</div>
      `,
    );
  },
  async pagargestorok({ id }) {
    const { total } = await enviar('POST', `/gestores/${id}/pagar`);
    hecho(`Pago de ${bs(total)} registrado.`);
  },
};

export const formularios = {
  async porcentajes(f, id) {
    await enviar('PUT', `/encargos/${id}`, { comision: cantidad(f, 'eg_comision'), preparacion: cantidad(f, 'eg_preparacion') });
    hecho('Porcentajes actualizados.');
  },
  async encargo(f, id) {
    await enviar('POST', '/encargos', { inmueble: id, gestor: valor(f, 'eg_gestor'), comision: cantidad(f, 'eg_comision'), preparacion: cantidad(f, 'eg_preparacion'), mensaje: valor(f, 'eg_msg') });
    hecho('Propuesta enviada. El encargo empieza cuando el gestor acepte.');
  },
  async finpreparacion(f, id) {
    const insumos = Object.fromEntries([...f.elements].filter((x) => x.name.startsWith('in_')).map((x) => [x.name.slice(3), Math.max(0, +x.value || 0)]));
    await enviar('POST', `/preparaciones/${id}/terminar`, { insumos, gastos: cantidad(f, 'pr_gastos'), danos: cantidad(f, 'pr_danos'), nota: valor(f, 'pr_nota') });
    ui.preparacion = null;
    hecho('Inmueble listo para la siguiente persona.');
  },
  async insumos(f, id) {
    const nombres = [...f.elements].filter((x) => /^n\d+$/.test(x.name) && x.value.trim());
    const insumos = nombres.map((x) => {
      const i = x.name.slice(1);
      return { ...(x.dataset.id && { id: x.dataset.id }), nombre: x.value.trim(), stock: cantidad(f, 's' + i), minimo: cantidad(f, 'm' + i) };
    });
    await enviar('PUT', `/inmuebles/${id}/insumos`, { insumos });
    hecho('Lista de insumos guardada.');
  },
};

export const calculos = {
  porcentajes: (f) => ejemplo(estado.inmuebles[estado.encargos[f.dataset.id].inm], cantidad(f, 'eg_comision'), cantidad(f, 'eg_preparacion')),
  encargo: (f) => ejemplo(estado.inmuebles[f.dataset.id], cantidad(f, 'eg_comision'), cantidad(f, 'eg_preparacion')),
};
