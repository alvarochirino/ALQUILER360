import { avisoFirma, clausulas } from '@alquiler360/compartido/clausulas.js';
import { DIAS_DEVOLUCION } from '@alquiler360/compartido/salida.js';
import { sumaDias } from '@alquiler360/compartido/fechas.js';
import { avisoFinDePlazo, finDePlazo } from '@alquiler360/compartido/cobros.js';
import { bs, fecha } from '@alquiler360/compartido/formato.js';
import { boton, enlace, fila } from './basicos.js';
import { nombreUsuario } from '../estado/consultas.js';
import { estado, hoy, sesion } from '../estado/estado.js';
import { rol, ui } from '../estado/interfaz.js';
import { h } from '../nucleo/dom.js';

/** Renovación propuesta o aviso de que termina el plazo. */
function pasoRenovacion(c, soyParte) {
  if (c.renovacion) {
    const mia = c.renovacion.por === ui.usuario;
    return h`
      <div class="paso">
        <b>Renovación propuesta: ${c.renovacion.meses} meses más</b>
        <p>La propuso ${nombreUsuario(c.renovacion.por)}, con el mismo alquiler de ${bs(c.canon)}.${mia && ' Falta la respuesta de la otra parte.'}</p>
        ${soyParte && h`
          <div class="acciones">
            ${!mia && boton('renovarok', 'Aceptar renovación', 'pri', { id: c.id, r: 1 })}
            ${boton('renovarok', mia ? 'Retirar propuesta' : 'No aceptar', 'sec', { id: c.id, r: 0 })}
          </div>
        `}
      </div>
    `;
  }
  const dias = avisoFinDePlazo(c, hoy());
  if (dias == null) return '';
  return h`
    <div class="paso">
      <b>${dias > 0 ? `El plazo termina el ${fecha(finDePlazo(c))}` : `El plazo terminó el ${fecha(finDePlazo(c))}`}</b>
      <p>${dias > 0 ? 'Decidan si renuevan o inician la salida.' : 'El alquiler sigue mes a mes con las mismas condiciones. Renueven el contrato o avisen la salida.'}</p>
      ${soyParte && boton('renovar', 'Proponer renovación', 'pri', { id: c.id })}
    </div>
  `;
}

/** Cómo quedó o quedaría la garantía al cerrar. l viene de liquidarContrato. */
export const detalleLiquidacion = (garantia, l) => h`
  ${fila('Garantía entregada', bs(garantia))}
  ${fila('Daños o faltantes', '− ' + bs(l.danos))}
  ${l.deuda > 0 && fila('Alquileres sin pagar', '− ' + bs(l.deuda))}
  ${l.adelantos > 0 && fila('Días pagados que no se usaron', '+ ' + bs(l.adelantos))}
  ${fila('A devolver al inquilino', bs(l.total), 'tot')}
  ${l.porCobrar > 0 && fila('Queda por cobrar al inquilino', bs(l.porCobrar), 'ojo')}
`;

/** Estado de la devolución de la garantía. */
function devolucion(c, monto) {
  if (!(monto > 0)) return '';
  if (c.devueltoEn) return h`<p>Se devolvieron ${bs(monto)} el ${fecha(c.devueltoEn)}.</p>`;
  return h`
    <p>Por devolver: ${bs(monto)}, hasta el ${fecha(sumaDias(c.fin, DIAS_DEVOLUCION))}.</p>
    ${rol() === 'admin' && boton('devolvercontrato', 'Registrar devolución', 'pri', { id: c.id, m: monto })}
  `;
}

/** Qué falta hacer en el contrato, según su estado y quién lo mira. */
export function pasoContrato(c) {
  const soyInq = c.inq === ui.usuario;
  const soyDue = c.dueno === ui.usuario;
  const cancelable = (soyInq || soyDue || rol() === 'admin') && boton('cancelarcontrato', 'Cancelar contrato', 'txt', { id: c.id });
  if (c.estado === 'firma') {
    const mio = soyInq ? c.firmaInq : soyDue ? c.firmaDue : 1;
    return h`
      <div class="paso">
        <b>${!soyInq && !soyDue ? 'Faltan firmas' : mio ? 'Falta la otra firma' : 'Revisa y firma el contrato'}</b>
        <p>
          ${fila('Inquilino', c.firmaInq ? 'Firmó el ' + fecha(c.firmaInq) : 'Pendiente')}
          ${fila('Propietario', c.firmaDue ? 'Firmó el ' + fecha(c.firmaDue) : 'Pendiente')}
        </p>
        ${boton('contrato', 'Leer contrato', 'sec', { id: c.id }, 'file-text')}
        ${!mio && boton('firmar', 'Firmar', 'pri', { id: c.id })}
        ${cancelable}
      </div>
    `;
  }
  if (c.estado === 'entrega')
    return h`
      <div class="paso">
        <b>Entrega del inmueble</b>
        <p>
          ${c.garantiaPagada ? 'La garantía está pagada. ' : 'Falta pagar la garantía. '}Ambas partes revisan el inventario antes de entregar llaves.
        </p>
        ${!c.garantiaPagada && (sesion.pagosSimulados ? soyInq : rol() === 'admin') && boton('garantia', `${sesion.pagosSimulados ? 'Pagar garantía' : 'Confirmar garantía recibida'} de ${bs(c.garantia)}`, 'pri', { id: c.id })}
        ${enlace('acta-' + c.id, 'Revisar acta de ingreso', c.garantiaPagada ? 'pri' : 'sec', 'clipboard-check')}
        ${cancelable}
      </div>
    `;
  if (c.estado === 'activo') return pasoRenovacion(c, soyInq || soyDue);
  if (c.estado === 'salida') {
    const sinAceptar = !c.actaOut?.inq && !c.actaOut?.due;
    return h`
      <div class="paso">
        <b>Salida programada para el ${fecha(c.fin)}</b>
        <p>
          ${c.cobroHasta && `Se paga hasta el ${fecha(c.cobroHasta)}, por días. `}Ese día se compara cada objeto con el acta de ingreso y se calcula la devolución de la garantía.
        </p>
        ${enlace('acta-' + c.id, 'Revisar acta de salida', 'pri', 'clipboard-check')}
        ${(soyInq || soyDue) && sinAceptar && (!c.salidaPor || c.salidaPor === ui.usuario) && boton('anularsalida', 'Anular la salida', 'txt', { id: c.id })}
        ${rol() === 'admin' && !sinAceptar && boton('mediar', 'Cerrar por mediación', 'sec', { id: c.id }, 'handshake')}
      </div>
    `;
  }
  if (c.estado === 'cancelado')
    return h`
      <div class="paso">
        <b>Contrato cancelado el ${fecha(c.fin)}</b>
        ${c.devuelto > 0 ? devolucion(c, c.devuelto) : h`<p>No se llegó a pagar la garantía.</p>`}
      </div>
    `;
  if (c.estado === 'cerrado')
    return h`
      <div class="paso">
        <b>Contrato cerrado, con salida el ${fecha(c.fin)}</b>
        ${c.liquidacion ? h`<div>${detalleLiquidacion(c.garantia, c.liquidacion)}</div>` : h`<p>Garantía devuelta: ${bs(c.devuelto)} de ${bs(c.garantia)}.</p>`}
        ${devolucion(c, c.liquidacion?.total)}
      </div>
    `;
  return '';
}

/** Cláusulas del contrato. */
export const textoContrato = (c) => h`
  <ol class="claus">${clausulas(estado, c).map(([t, x]) => h`<li><b>${t}.</b> ${x}</li>`)}</ol>
  <p class="nota">${avisoFirma(sesion.demo)}</p>
`;
