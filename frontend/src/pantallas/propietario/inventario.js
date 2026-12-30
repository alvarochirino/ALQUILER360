// Inventario de un inmueble amoblado
import { ESTADOS_OBJ, contratoVigente } from '@alquiler360/compartido/catalogos.js';
import { bs } from '@alquiler360/compartido/formato.js';
import { cabecera, kpi, vacio } from '../../componentes/basicos.js';
import { campo, selector } from '../../componentes/formulario.js';
import { pideRol } from '../../componentes/permisos.js';
import { estado } from '../../estado/estado.js';
import { esMio } from '../../estado/consultas.js';
import { ui } from '../../estado/interfaz.js';
import { crudo, h, icono } from '../../nucleo/dom.js';

export const vista = (id) => {
  const p = estado.inmuebles[id];
  if (!p || !esMio(id)) return pideRol('propietario');
  const act = Object.values(estado.contratos).some((c) => c.inm === id && contratoVigente(c) && c.estado !== 'firma');
  return h`
    ${cabecera('Inventario', p.titulo, null, 'inmuebles')}
    <div class="kpis">
      ${kpi(
    'Objetos',
    p.inventario.reduce((a, o) => a + o.cant, 0),
  )}
      ${kpi('Valor de reposición', bs(p.inventario.reduce((a, o) => a + o.cant * o.valor, 0)))}
    </div>
    ${act && h`<p class="aviso">Hay un contrato en curso: el inventario queda bloqueado hasta que termine.</p>`}
    <form class="form panel" data-f="objeto" data-id="${id}">
      ${campo('o_amb', 'Ambiente', 'text', '', 'required list="ambs" maxlength="40"')}
      <datalist id="ambs">
        ${['Sala', 'Cocina', 'Dormitorio', 'Baño', 'Lavandería', 'Exterior'].map((x) => h`<option value="${x}">`)}
      </datalist>
      ${campo('o_obj', 'Objeto', 'text', '', 'required maxlength="60"')}
      ${campo('o_cant', 'Cantidad', 'number', 1, 'min="1" max="500" required')}
      ${selector(
    'o_estado',
    'Estado',
    ESTADOS_OBJ.map((t, i) => [i, t]),
    1,
  )}
      ${campo('o_valor', 'Valor de reposición por unidad (Bs)', 'number', '', 'min="0" required')}
      <button class="b pri" ${act && crudo('disabled')}>${icono('plus')}<span>Agregar</span></button>
    </form>
    ${[...new Set(p.inventario.map((o) => o.amb))].map((a) => h`
      <section class="amb">
        <h2>${a}</h2>
        ${p.inventario.filter((o) => o.amb === a).map((o) => h`
          <div class="linea">
            <div>
              <b>${o.cant > 1 ? o.cant + ' × ' : ''}${o.obj}</b>
              <small>${ESTADOS_OBJ[o.estado]} · ${bs(o.valor)} por unidad</small>
            </div>
            ${!act && h`
              <button type="button" class="b txt" data-a="oquita" data-id="${id}" data-o="${o.id}" aria-label="Quitar ${o.obj}">
                ${icono('trash-2')}
              </button>
            `}
          </div>
        `)}
      </section>
    `)}
    ${!p.inventario.length && vacio('clipboard-check', 'Inventario vacío', 'Agrega cada mueble y equipo con su estado y valor.')}
  `;
};
