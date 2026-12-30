import { bs, fecha, mes } from '@alquiler360/compartido/formato.js';
import { boton, chip } from './basicos.js';
import { estadoCobro } from './estados.js';
import { nombreInmueble, nombreUsuario } from '../estado/consultas.js';
import { rol } from '../estado/interfaz.js';
import { administra } from '../estado/consultas.js';
import { crudo, h } from '../nucleo/dom.js';

/** "Acuerdo: propuesto", "Acuerdo: cuota 2 de 3" */
export const textoAcuerdo = ({ estado, acuerdo }) =>
  acuerdo.estado === 'aceptado' && estado !== 'pagado' ? `Acuerdo: cuota ${Math.min(acuerdo.cuotas, (acuerdo.pagadas || 0) + 1)} de ${acuerdo.cuotas}` : `Acuerdo: ${acuerdo.estado}`;

/** Un cobro con los botones que corresponden a cada perfil. */
export function filaCobro(x) {
  const [t, c] = estadoCobro(x);
  const q = rol();
  const pend = x.estado === 'pendiente';
  return h`
    <div class="cobro">
      <div class="co-1">
        <b>${mes(x.ini)}</b>
        <small>
          ${q === 'inquilino' ? `Vence el ${fecha(x.vence)}` : `${nombreUsuario(x.contrato.inq)} · ${nombreInmueble(x.contrato.inm)}`}
        </small>
      </div>
      <div class="co-e">${chip(t, c)}${x.acuerdo && chip(textoAcuerdo(x), 'esp')}</div>
      <div class="co-m">
        <b>${bs(administra() ? x.k.canon : x.total)}</b>
        <small>
          ${x.parte < 1 ? 'por días, ' : ''}${x.recargo > 0 ? `${administra() ? 'más' : 'incluye'} ${bs(x.recargo)} de recargo` : administra() ? 'alquiler' : 'total'}
        </small>
        ${!pend || x.saldo === x.total ? '' : h`<small>falta ${bs(x.saldo)}</small>`}
      </div>
      <div class="co-b">
        ${q === 'inquilino' && pend && boton('pagar', 'Pagar', 'pri', { id: x.id })}
        ${q === 'inquilino' && x.puedeAcuerdo && boton('acuerdo', 'Proponer acuerdo', 'sec', { id: x.id })}
        ${pend && x.acuerdo?.estado === 'propuesto' && ['propietario', 'admin'].includes(q) && boton('acepta', 'Ver acuerdo', 'sec', { id: x.id })}
        ${q === 'admin' && x.estado === 'confirmar' && boton('confirmar', 'Confirmar ingreso', 'pri', { id: x.id })}
        ${q === 'admin' && x.estado === 'confirmar' && boton('norecibido', 'No llegó', 'sec', { id: x.id })}
        ${q !== 'inquilino' && pend && x.atraso > 0 && boton('gestion', 'Gestionar', 'sec', { id: x.id })}
        ${x.estado === 'pagado' && boton('recibo', 'Detalle', 'txt', { id: x.id })}
        ${q === 'propietario' && x.estado === 'pagado' && !x.facAlq && boton('facturar', 'Registrar factura', 'sec', { id: x.id }, 'receipt')}
      </div>
    </div>
  `;
}

/** QR de muestra: no cobra. */
export function qrDemo() {
  let r = 7;
  let s = '';
  const b = (x, y) => (x < 7 && y < 7) || (x > 17 && y < 7) || (x < 7 && y > 17);
  const o = (x, y) => {
    x %= 18;
    y %= 18;
    return x === 0 || y === 0 || x === 6 || y === 6 || (x > 1 && x < 5 && y > 1 && y < 5);
  };
  for (let y = 0; y < 25; y++)
    for (let x = 0; x < 25; x++) {
      r = (r * 73 + 41) % 997;
      if (b(x, y) ? o(x, y) : r % 2 && !(x > 8 && x < 16 && y > 9 && y < 15)) s += `<rect x="${x}" y="${y}" width="1.03" height="1.03"/>`;
    }
  return crudo(
    `<svg class="qr" viewBox="-2 -2 29 29" role="img" aria-label="QR de demostración, no cobra"><rect x="-2" y="-2" width="29" height="29" fill="#fff"/>${s}<text x="12.5" y="13.6" text-anchor="middle" font-size="3.4" font-weight="700">DEMO</text></svg>`,
  );
}
