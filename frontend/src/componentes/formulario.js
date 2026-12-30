// Campos de formulario
import { crudo, escapar, h } from '../nucleo/dom.js';

/** Campo de una línea. `ex` son atributos extra escritos en el código, nunca datos de personas. */
export const campo = (id, txt, tipo = 'text', val = '', ex = '') =>
  crudo(
    `<label class="campo" for="${id}"><span>${escapar(txt)}</span><input id="${id}" name="${id}" type="${tipo}" value="${escapar(val)}" ${ex}></label>`,
  );

/** Lista desplegable. ops: [[valor, texto]] */
export const selector = (id, txt, ops, val, ex = '') =>
  crudo(
    `<label class="campo" for="${id}"><span>${escapar(txt)}</span><select id="${id}" name="${id}" ${ex}>${ops.map(([v, t]) => `<option value="${escapar(v)}" ${String(v) === String(val) ? 'selected' : ''}>${escapar(t)}</option>`).join('')}</select></label>`,
  );

/** Texto de varias líneas. */
export const areaTexto = (id, txt, val = '', ex = '') =>
  crudo(
    `<label class="campo ancho" for="${id}"><span>${escapar(txt)}</span><textarea id="${id}" name="${id}" rows="3" ${ex}>${escapar(val)}</textarea></label>`,
  );

/** Formulario dentro de un diálogo. `f` es el nombre del formulario en src/acciones. */
export const formularioDialogo = (f, id, cuerpo, ok, extra = '') =>
  h`
    <form class="form" data-f="${f}" data-id="${id}">
      ${cuerpo}
      <div class="ancho acciones"><button class="b pri">${ok}</button>${extra}</div>
    </form>
  `;
