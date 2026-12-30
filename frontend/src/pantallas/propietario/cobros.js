// Cobros de alquileres mensuales: propietario y gestor
import { bs } from '@alquiler360/compartido/formato.js';
import { cabecera, kpi, vacio } from '../../componentes/basicos.js';
import { filaCobro } from '../../componentes/cobro.js';
import { soloAdministra } from '../../componentes/permisos.js';
import { cobrosDe, comisionDe, misContratos } from '../../estado/consultas.js';
import { hoy } from '../../estado/estado.js';
import { rol } from '../../estado/interfaz.js';
import { h } from '../../nucleo/dom.js';

export const vista = soloAdministra(() => {
  const gestor = rol() === 'gestor';
  const co = misContratos()
    .flatMap(cobrosDe)
    .sort((a, b) => (a.estado === 'pagado') - (b.estado === 'pagado') || b.ini.localeCompare(a.ini));
  const pag = co.filter((x) => x.estado === 'pagado' && x.ini.slice(0, 4) === hoy().slice(0, 4));
  const comisiones = pag.reduce((a, x) => a + comisionDe(x.id), 0);
  const mora = co.filter((x) => x.estado === 'pendiente' && x.atraso > 0);
  if (gestor)
    return h`
      ${cabecera('Alquileres', 'Contratos por meses de los inmuebles que gestionas.')}
      <div class="kpis">
        ${kpi('Cobrado en ' + hoy().slice(0, 4), bs(pag.reduce((a, x) => a + x.k.canon, 0)), 'alquileres')}
        ${kpi('En mora', bs(mora.reduce((a, x) => a + x.saldo, 0)), `${mora.length} ${mora.length === 1 ? 'cobro' : 'cobros'}`, mora.length ? 'mal' : '')}
        ${kpi('Tus comisiones', bs(comisiones), 'de estos cobros', 'g')}
      </div>
      <div class="cobros">${co.map(filaCobro)}</div>
      ${!co.length && vacio('wallet', 'Sin alquileres por meses', 'Aparecen cuando un contrato queda activo.')}
    `;
  return h`
    ${cabecera('Cobros', 'Tú emites la factura del alquiler; aquí registras su número.')}
    <div class="kpis">
      ${kpi('Cobrado en ' + hoy().slice(0, 4), bs(pag.reduce((a, x) => a + x.k.canon, 0)), 'alquileres')}
      ${kpi('Cargos descontados', bs(pag.reduce((a, x) => a + x.k.totalDue, 0)), 'plataforma y canal de cobro')}
      ${comisiones > 0 && kpi('Comisiones de gestores', bs(comisiones), 'por alquilar')}
      ${kpi('Neto antes de impuestos', bs(pag.reduce((a, x) => a + x.k.neto, 0) - comisiones), 'transferido a tu cuenta', 'g')}
    </div>
    <div class="cobros">${co.map(filaCobro)}</div>
    ${!co.length && vacio('wallet', 'Sin cobros todavía', 'Aparecen cuando un contrato queda activo.')}
  `;
});
