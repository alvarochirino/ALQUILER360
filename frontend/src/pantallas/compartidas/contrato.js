// Contrato: lo ven el inquilino, el propietario, su gestor y Administración
import { finDePlazo } from '@alquiler360/compartido/cobros.js';
import { bs, fecha } from '@alquiler360/compartido/formato.js';
import { boton, cabecera, chip, enlace, fila, vacio } from '../../componentes/basicos.js';
import { filaCobro } from '../../componentes/cobro.js';
import { pasoContrato } from '../../componentes/contrato.js';
import { ESTADOS_CONTRATO, etiquetaModalidad } from '../../componentes/estados.js';
import { ajeno } from '../../componentes/permisos.js';
import { tarjetaTicket } from '../../componentes/ticket.js';
import { cobrosDe, esParte, nombreUsuario, saldoOpcion } from '../../estado/consultas.js';
import { estado } from '../../estado/estado.js';
import { enDemo, rol, ui } from '../../estado/interfaz.js';
import { h } from '../../nucleo/dom.js';
import { fotoMini } from '../../nucleo/fotos.js';

export const vista = (id) => {
  const c = estado.contratos[id];
  if (c && !esParte(c)) return ajeno();
  if (!c)
    return vacio(
      'file-text',
      'No encontramos ese contrato',
      enDemo('Puede haberse reiniciado la demo.', 'Revisa que hayas entrado con la cuenta correcta.'),
    );
  const p = estado.inmuebles[c.inm];
  const co = cobrosDe(c).reverse();
  const tk = Object.values(estado.tickets).filter((t) => t.con === id);
  const op = c.modalidad === 'opcion' && saldoOpcion(c);
  const q = rol();
  const soyParte = [c.inq, c.dueno].includes(ui.usuario);
  return h`
    ${cabecera(p.titulo, `${nombreUsuario(c.inq)} con ${nombreUsuario(c.dueno)}`, chip(...ESTADOS_CONTRATO[c.estado]), q === 'inquilino' ? 'alquiler' : q === 'admin' ? 'contratos' : 'inmuebles')}
    <div class="con-top">
      <img src="${fotoMini(p.fotos[0])}" alt="">
      <div>
        ${fila('Desde', fecha(c.inicio))}
        ${fila('Plazo', `${c.meses} meses, hasta el ${fecha(finDePlazo(c))}`)}
        ${fila('Alquiler', bs(c.canon))}
        ${fila('Garantía', bs(c.garantia))}
        ${c.gestor && fila('Gestor', nombreUsuario(c.gestor))}
        <div class="chips">${etiquetaModalidad(c)}</div>
      </div>
    </div>
    ${pasoContrato(c)}
    ${op && h`
      <section class="panel opc">
        <h2>Camino a la compra</h2>
        <div class="avance"><i style="width:${Math.max(1.5, op.pct).toFixed(1)}%"></i></div>
        <div class="tres">
          ${fila('Abonado', bs(op.ab))}
          ${fila('Saldo por financiar', bs(op.saldo))}
          ${fila('Meses pagados', `${op.pag} de ${c.opcion.plazo}`)}
        </div>
        <p class="nota">
          Precio acordado: ${bs(c.opcion.precio)}. Los abonos valen si se ejerce la opción dentro del plazo. Requiere contrato revisado por abogado.
        </p>
      </section>
    `}
    ${co.length > 0 && h`<section><h2>Cobros</h2><div class="cobros">${co.map(filaCobro)}</div></section>`}
    <section>
      <div class="tit">
        <h2>Mantenimiento</h2>
        ${q !== 'admin' && c.estado === 'activo' && boton('ticket', 'Reportar', 'sec', { id }, 'plus')}
      </div>
      ${tk.length ? tk.map(tarjetaTicket) : h`<p class="gris">Sin reportes.</p>`}
    </section>
    <section class="acciones">
      ${boton('contrato', 'Ver contrato', 'sec', { id }, 'file-text')}
      ${c.actaIn && enlace('acta-' + id, 'Acta de inventario', 'sec', 'clipboard-check')}
      ${enlace('chat-' + id, 'Mensajes', 'sec', 'message-circle')}
      ${c.estado === 'activo' && soyParte && !c.renovacion && boton('renovar', 'Renovar', 'sec', { id }, 'refresh-cw')}
      ${c.estado === 'activo' && soyParte && boton('salir', 'Avisar salida', 'txt', { id })}
    </section>
    <section>
      <h2>Historial</h2>
      <ol class="hist">
        ${(c.hist || [])
    .slice()
    .reverse()
    .map(([f, t]) => h`<li><time>${fecha(f)}</time>${t}</li>`)}
      </ol>
    </section>
  `;
};
