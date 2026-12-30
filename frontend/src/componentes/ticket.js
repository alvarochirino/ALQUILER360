import { bs, fecha } from '@alquiler360/compartido/formato.js';
import { boton, chip } from './basicos.js';
import { ESTADOS_TICKET } from './estados.js';
import { nombreInmueble } from '../estado/consultas.js';
import { estado } from '../estado/estado.js';
import { rol } from '../estado/interfaz.js';
import { h } from '../nucleo/dom.js';
import { fotoOk } from '../nucleo/fotos.js';

export const tarjetaTicket = (t) => {
  const c = estado.contratos[t.con];
  const a = rol() !== 'inquilino';
  return h`
    <article class="tic">
      <div class="tit"><b>${t.titulo}</b>${chip(...ESTADOS_TICKET[t.estado])}</div>
      <p>${t.detalle}</p>
      <small>
        ${t.area} · urgencia ${t.urg} · ${fecha(t.fecha)}
        ${rol() !== 'inquilino' ? ' · ' + nombreInmueble(c?.inm) : ''}
        ${t.costo ? ` · ${bs(t.costo)} a cargo del ${t.paga}` : ''}
      </small>
      ${t.fotos?.length > 0 && h`<div class="fotos">${t.fotos.map((f) => h`<img src="${fotoOk(f)}" alt="Foto del reporte">`)}</div>`}
      <ol class="hist">${t.hist.map(([f, x]) => h`<li><time>${fecha(f)}</time>${x}</li>`)}</ol>
      ${a && t.estado !== 'resuelto' && h`
        <div class="acciones">
          ${boton('atender', t.estado === 'abierto' ? 'Asignar técnico' : 'Marcar resuelto', 'sec', { id: t.id })}
        </div>
      `}
    </article>
  `;
};
