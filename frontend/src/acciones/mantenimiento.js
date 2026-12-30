// Reportes de problemas y mensajes.
import { AREAS_TICKET } from '@alquiler360/compartido/catalogos.js';
import { abrirDialogo } from '../componentes/dialogo.js';
import { areaTexto, campo, formularioDialogo, selector } from '../componentes/formulario.js';
import { enviar, estado } from '../estado/estado.js';
import { render } from '../navegacion/render.js';
import { $, h } from '../nucleo/dom.js';
import { subirFoto } from '../nucleo/fotos.js';
import { cantidad, hecho, valor } from './comunes.js';

export const acciones = {
  ticket({ id }) {
    abrirDialogo(
      'Reportar un problema',
      formularioDialogo(
        'ticket',
        id,
        h`
          ${campo('k_tit', 'Qué pasa', 'text', '', 'required maxlength="70"')}
          ${selector(
            'k_area',
            'Área',
            AREAS_TICKET.map((x) => [x, x]),
          )}
          ${selector(
            'k_urg',
            'Urgencia',
            [
              ['alta', 'Alta, impide usar algo básico'],
              ['media', 'Media'],
              ['baja', 'Baja'],
            ],
            'media',
          )}
          ${areaTexto('k_det', 'Detalle', '', 'required maxlength="500"')}
          <label class="campo ancho" for="k_foto"><span>Foto</span><input id="k_foto" type="file" accept="image/*"></label>
        `,
        'Enviar reporte',
      ),
    );
  },
  atender({ id }) {
    const t = estado.tickets[id];
    const asignando = t.estado === 'abierto';
    const campos = asignando
      ? h`
        ${campo('at_tec', 'Técnico o empresa', 'text', '', 'required maxlength="60"')}
        ${campo('at_costo', 'Costo estimado (Bs)', 'number', '', 'min="0" required')}
        ${selector('at_paga', 'A cargo de', [
            ['propietario', 'Propietario'],
            ['inquilino', 'Inquilino'],
            ['fondo de mantenimiento', 'Fondo de mantenimiento'],
          ])}
      `
      : h`
        ${campo('at_costo', 'Costo final (Bs)', 'number', t.costo, 'min="0" required')}
        ${areaTexto('at_nota', 'Qué se hizo', '', 'required maxlength="300"')}
      `;
    abrirDialogo(asignando ? 'Asignar técnico' : 'Cerrar reporte', formularioDialogo('atender', id, campos, 'Guardar'));
  },
};

export const formularios = {
  async ticket(f, id) {
    const archivo = f.elements.k_foto.files[0];
    await enviar('POST', '/tickets', {
      contrato: id,
      titulo: valor(f, 'k_tit'),
      detalle: valor(f, 'k_det'),
      area: valor(f, 'k_area'),
      urgencia: valor(f, 'k_urg'),
      fotos: archivo ? [await subirFoto(archivo)] : [],
    });
    hecho('Reporte enviado.');
  },
  async atender(f, id) {
    const costo = cantidad(f, 'at_costo');
    if (estado.tickets[id].estado === 'abierto')
      await enviar('POST', `/tickets/${id}/asignar`, { tecnico: valor(f, 'at_tec'), costo, paga: valor(f, 'at_paga') });
    else await enviar('POST', `/tickets/${id}/resolver`, { costo, nota: valor(f, 'at_nota') });
    hecho('Reporte actualizado.');
  },
  async mensaje(f, id) {
    await enviar('POST', `/conversaciones/${id}/mensajes`, { texto: valor(f, 'm_txt') });
    render();
    $('#m_txt')?.focus();
  },
};
