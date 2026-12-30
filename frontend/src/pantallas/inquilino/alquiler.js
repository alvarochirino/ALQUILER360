// Mi alquiler
import { contratoVigente } from '@alquiler360/compartido/catalogos.js';
import { finDePlazo } from '@alquiler360/compartido/cobros.js';
import { bs, fecha, mes } from '@alquiler360/compartido/formato.js';
import { boton, cabecera, chip, enlace, vacio } from '../../componentes/basicos.js';
import { textoAcuerdo } from '../../componentes/cobro.js';
import { bloqueEstadia, filaEstadia } from '../../componentes/estadia.js';
import { pasoContrato } from '../../componentes/contrato.js';
import { ESTADOS_CONTRATO, ESTADOS_SOLICITUD, ESTADOS_VISITA } from '../../componentes/estados.js';
import { pideRol } from '../../componentes/permisos.js';
import { cobrosDe, misContratos, misEstadias, nombreInmueble } from '../../estado/consultas.js';
import { estado, hoy } from '../../estado/estado.js';
import { rol, ui, yo } from '../../estado/interfaz.js';
import { h, icono } from '../../nucleo/dom.js';
import { fotoMini } from '../../nucleo/fotos.js';

export const vista = () => {
  if (rol() !== 'inquilino') return pideRol('inquilino');
  const cs = misContratos().sort((a, b) => contratoVigente(b) - contratoVigente(a));
  const so = Object.values(estado.solicitudes).filter((s) => s.inq === ui.usuario && s.estado !== 'aprobada');
  const terminales = ['terminada', 'rechazada', 'cancelada'];
  const es = misEstadias().sort((a, b) => a.entrada.localeCompare(b.entrada));
  const vivas = es.filter((e) => !terminales.includes(e.estado) || (e.devolucion > 0 && !e.devueltoEn));
  const pasadas = es.filter((e) => !vivas.includes(e)).reverse();
  const vi = Object.values(estado.visitas).filter((v) => v.inq === ui.usuario);
  return h`
    ${cabecera('Mis alquileres', yo().nombre)}
    ${vivas.map((e) => h`<section class="panel">${filaEstadia(e)}${bloqueEstadia(e)}</section>`)}
    ${cs.map((c) => {
    const co = cobrosDe(c);
    const pend = co.filter((x) => x.estado === 'pendiente').sort((a, b) => a.vence.localeCompare(b.vence)); // primero lo más urgente
    const x = pend[0];
    return h`
      <section class="panel">
        <a class="con-l" href="#contrato-${c.id}">
          <img src="${fotoMini(estado.inmuebles[c.inm].fotos[0])}" alt="">
          <div>
            <b>${nombreInmueble(c.inm)}</b>
            <small>${estado.inmuebles[c.inm].zona}, hasta ${fecha(finDePlazo(c))}</small>
            ${chip(...ESTADOS_CONTRATO[c.estado])}
          </div>
          ${icono('chevron-right')}
        </a>
        ${pasoContrato(c)}
        ${x && h`
          <div class="deuda ${x.atraso > 0 ? 'mal' : ''}">
            <div>
              <span>${x.cuotas > 1 ? `Cuota de ${mes(x.ini)}` : x.atraso > 0 ? `Alquiler pendiente de ${mes(x.ini)}` : `Próximo pago, ${mes(x.ini)}`}</span>
              <b>${bs(x.aPagar)}</b>
              <small>
                ${x.atraso > 0 ? `${x.atraso} ${x.atraso === 1 ? 'día' : 'días'} de atraso` : `Vence el ${fecha(x.vence)}`}
                ${pend.length > 1 ? `, y ${pend.length - 1} más por pagar` : ''}
              </small>
            </div>
            <div class="acciones">
              ${boton('pagar', 'Pagar ahora', 'pri', { id: x.id })}
              ${x.puedeAcuerdo && boton('acuerdo', 'Proponer acuerdo', 'sec', { id: x.id }, 'handshake')}
              ${x.acuerdo && chip(textoAcuerdo(x), 'esp')}
              ${x.atraso > 0 && boton('economicas', 'Ver opciones más económicas', 'txt', { id: c.inm })}
            </div>
          </div>
        `}
        ${co.some((y) => y.estado === 'confirmar') && h`<p class="aviso esp">Tu último pago está por confirmar en Administración.</p>`}
        ${!co.some((y) => y.estado !== 'pagado') && c.estado === 'activo' && h`<p class="aviso ok">Estás al día. El próximo cobro aparecerá unos días antes de su vencimiento.</p>`}
        ${c.estado === 'activo' && h`
          <div class="acciones">
            ${boton('ticket', 'Reportar un problema', 'sec', { id: c.id }, 'wrench')}
            ${enlace('contrato-' + c.id, 'Ver todo', 'txt')}
          </div>
        `}
      </section>
    `;
  })}
    ${pasadas.length > 0 && h`<section><h2>Reservas anteriores</h2><div>${pasadas.map(filaEstadia)}</div></section>`}
    ${so.length > 0 && h`
      <section>
        <h2>Mis solicitudes</h2>
        ${so.map((s) => h`
          <div class="linea">
            <div>
              <a href="#ficha-${s.inm}"><b>${nombreInmueble(s.inm)}</b></a>
              <small>${s.meses} meses desde el ${fecha(s.desde)}</small>
            </div>
            ${chip(...ESTADOS_SOLICITUD[s.estado])}
            ${enlace('chat-' + s.id, 'Mensajes', 'txt')}
            ${s.estado === 'enviada' && boton('retirar', 'Retirar', 'txt', { id: s.id })}
          </div>
        `)}
      </section>
    `}
    ${vi.length > 0 && h`
      <section>
        <h2>Mis visitas</h2>
        ${vi.map((v) => h`
          <div class="linea">
            <div><b>${nombreInmueble(v.inm)}</b><small>${fecha(v.fecha)}, ${v.hora}</small></div>
            ${chip(...ESTADOS_VISITA[v.estado])}
            ${v.estado !== 'cancelada' && v.fecha >= hoy() && boton('vcancela', 'Cancelar', 'txt', { id: v.id })}
          </div>
        `)}
      </section>
    `}
    ${!cs.length && !so.length && !es.length && vacio('key-round', 'Todavía no tienes un alquiler', 'Elige un inmueble por días o por meses y pídelo desde la ficha.', enlace('explorar', 'Explorar inmuebles', 'pri'))}
  `;
};
