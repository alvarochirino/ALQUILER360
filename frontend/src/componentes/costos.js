// Reparto del alquiler entre neto, cargos e impuestos
import { bs, porcentaje } from '@alquiler360/compartido/formato.js';
import { enlace, fila } from './basicos.js';
import { costos } from '../estado/consultas.js';
import { tarifas } from '../estado/estado.js';
import { h } from '../nucleo/dom.js';

export function desglose(canon, exp) {
  const k = costos(canon, exp);
  const t = tarifas();
  const max = canon || 1;
  const b = (x, c) => h`<i class="${c}" style="width:${((x / max) * 100).toFixed(2)}%"></i>`;
  return h`
    <div class="neto">
      <span>Te queda cada mes</span>
      <b>${bs(k.netoFinal)}</b>
      <small>estimado después de cargos e impuestos, ${porcentaje(Math.round((k.netoFinal / max) * 100))} del alquiler</small>
    </div>
    <div class="barra" role="img" aria-label="Neto ${bs(k.netoFinal)}, cargos ${bs(k.totalDue)}, impuestos ${bs(k.totalImp)}">
      ${b(k.netoFinal, 'n1')}
      ${b(k.totalDue, 'n2')}
      ${b(k.totalImp, 'n3')}
    </div>
    <div class="dos">
      <div>
        <h3><i class="pt n2"></i>Cargos: ${bs(k.totalDue)}</h3>
        ${fila(`Uso de plataforma (${porcentaje(t.comision)})`, bs(k.due.comision))}
        ${fila(`Canal de cobro (${porcentaje(t.canal)})`, bs(k.due.canal))}
        ${k.due.legal > 0 && fila('Asistencia legal', bs(k.due.legal))}
        ${k.due.seguro > 0 && fila(`Seguro del inmueble (${porcentaje(t.seguroProp)})`, bs(k.due.seguro))}
        ${k.due.fondo > 0 && fila(`Fondo de mantenimiento (${porcentaje(t.fondo)})`, bs(k.due.fondo))}
        ${fila('Neto antes de impuestos', bs(k.neto), 'tot')}
      </div>
      <div>
        <h3><i class="pt n3"></i>Impuestos: ${bs(k.totalImp)}</h3>
        ${fila(`IVA (${porcentaje(t.iva)})`, bs(k.imp.iva))}
        ${fila(`IT (${porcentaje(t.it)})`, bs(k.imp.it))}
        ${fila(`RC-IVA (${porcentaje(t.rciva)} sobre alquiler menos IVA)`, bs(k.imp.rciva))}
        <p class="nota">
          Es el caso más alto para persona natural: no descuenta tus facturas de compra ni la deducción por salarios mínimos.${k.due.fondo > 0 && ' El fondo de mantenimiento sigue siendo tuyo.'} Si tienes un gestor, resta también su comisión. Confírmalo con tu contador.
        </p>
      </div>
    </div>
    <div class="tres">
      ${fila('El inquilino paga en total', bs(k.totalInq))}
      ${fila('Factura de ALQUILER 360 a ti', bs(k.facDue))}
      ${fila('Tu factura al inquilino', bs(canon))}
    </div>
  `;
}

export const resumenNeto = (c) => {
  const k = costos(c);
  return h`
    <p class="aviso ok">
      Te quedarían ${bs(k.neto)} antes de impuestos y ${bs(k.netoFinal)} estimados después. ${enlace('calculadora', 'Ver detalle', 'txt')}
    </p>
  `;
};
