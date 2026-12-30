// Quién factura qué
import { bs, fecha, mes } from '@alquiler360/compartido/formato.js';
import { cabecera, chip } from '../../componentes/basicos.js';
import { soloAdmin } from '../../componentes/permisos.js';
import { comisionDe, nombreUsuario, todosCobros } from '../../estado/consultas.js';
import { hoy } from '../../estado/estado.js';
import { h } from '../../nucleo/dom.js';

export const vista = soloAdmin(() => {
  const co = todosCobros()
    .filter((x) => x.estado === 'pagado')
    .sort((a, b) => b.pagado.localeCompare(a.pagado));
  const m0 = hoy().slice(0, 7);
  const del = co.filter((x) => x.pagado.slice(0, 7) === m0);
  const s = (f) => del.reduce((a, x) => a + f(x), 0);
  return h`
    ${cabecera('Facturación', 'Quién factura qué, cobro por cobro.')}
    <div class="tres quien">
      <div class="panel">
        <h3>ALQUILER 360 factura</h3>
        <p>Uso de plataforma y canal de cobro al propietario; cargo de servicio al inquilino.</p>
        <b>${bs(s((x) => x.k.facDue + x.k.facInq))}</b>
        <small>este mes</small>
      </div>
      <div class="panel">
        <h3>El propietario factura</h3>
        <p>El alquiler completo al inquilino, indicando mes y dirección del inmueble.</p>
        <b>${bs(s((x) => x.k.canon))}</b>
        <small>este mes</small>
      </div>
      ${s((x) => x.k.primas) > 0 && h`<div class="panel">
        <h3>La aseguradora factura</h3>
        <p>Las primas. La plataforma solo las recauda y las entrega.</p>
        <b>${bs(s((x) => x.k.primas))}</b>
        <small>este mes</small>
      </div>`}
      <div class="panel">
        <h3>El gestor factura</h3>
        <p>Su comisión al propietario, cuando el inmueble tiene un encargo activo.</p>
        <b>${bs(s((x) => comisionDe(x.id)))}</b>
        <small>este mes</small>
      </div>
    </div>
    <div class="scroll">
      <table>
        <thead>
          <tr>
            <th>Cobro</th>
            <th>Pagado</th>
            <th class="r">Alquiler</th>
            <th>Factura del propietario</th>
            <th class="r">Servicio al propietario</th>
            <th class="r">Servicio al inquilino</th>
            <th class="r">Comisión del gestor</th>
            <th class="r">Neto transferido</th>
          </tr>
        </thead>
        <tbody>
          ${co.slice(0, 40).map((x) => h`
            <tr>
              <td class="name">${nombreUsuario(x.contrato.inq)}, ${mes(x.ini)}</td>
              <td>${fecha(x.pagado)}</td>
              <td class="r">${bs(x.k.canon)}</td>
              <td>${x.facAlq ? 'N.º ' + x.facAlq : chip('Falta emitir', 'mal')}</td>
              <td class="r">${bs(x.k.facDue)}</td>
              <td class="r">${bs(x.k.facInq)}</td>
              <td class="r">${bs(comisionDe(x.id))}</td>
              <td class="r">${bs(x.k.neto - comisionDe(x.id))}</td>
            </tr>
          `)}
        </tbody>
      </table>
    </div>
    <p class="nota">
      Registro de control sin validez fiscal. Para emitir facturas reales hay que conectar un sistema autorizado por Impuestos Nacionales. El IVA se calcula por dentro; la Ley 1813 fija el IVA por fuera desde el 1 de enero de 2028.
    </p>
  `;
});
