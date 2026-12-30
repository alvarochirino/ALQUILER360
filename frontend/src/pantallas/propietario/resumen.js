// Resumen del propietario
import { vista as vistaPanel } from '../administracion/panel.js';
import { bs, mes } from '@alquiler360/compartido/formato.js';
import { cabecera, enlace, kpi } from '../../componentes/basicos.js';
import { grafico } from '../../componentes/grafico.js';
import { filaPendiente } from '../../componentes/pendientes.js';
import { pideRol } from '../../componentes/permisos.js';
import { cobrosDe, comisionDe, misContratos, misEstadias, misInmuebles, misPendientes } from '../../estado/consultas.js';
import { hoy } from '../../estado/estado.js';
import { rol, yo } from '../../estado/interfaz.js';
import { h } from '../../nucleo/dom.js';

export const vista = () => {
  if (rol() === 'admin') return vistaPanel();
  if (rol() !== 'propietario') return pideRol('propietario');
  const inm = misInmuebles();
  const cs = misContratos();
  const co = cs.flatMap(cobrosDe);
  const m0 = hoy().slice(0, 7);
  const delMes = co.filter((x) => x.ini.slice(0, 7) === m0);
  const mora = co.filter((x) => x.estado === 'pendiente' && x.atraso > 0);
  const fac = co.filter((x) => x.estado === 'pagado' && !x.facAlq);
  const neto = delMes.filter((x) => x.estado === 'pagado').reduce((a, x) => a + x.k.neto - comisionDe(x.id), 0);
  const alq = inm.filter((p) => p.estado === 'alquilado').length;
  const pend = [
    ...misPendientes(),
    ...(fac.length ? [{ i: 'receipt', t: `${fac.length} ${fac.length > 1 ? 'facturas' : 'factura'} de alquiler por emitir`, s: 'Registra el número de cada una', r: 'cobros' }] : []),
  ];
  const reservas = misEstadias().filter((e) => ['pagada', 'encurso', 'terminada'].includes(e.estado) && e.entrada.slice(0, 7) === m0);
  return h`
    ${cabecera('Hola, ' + yo().nombre.split(' ')[0], 'Así van tus alquileres en ' + mes(hoy()) + '.', enlace('editar-nuevo', 'Publicar inmueble', 'pri', 'plus'))}
    <div class="kpis">
      ${kpi('Neto recibido este mes', bs(neto), 'antes de impuestos', 'g')}
      ${kpi('Ocupación', `${alq} de ${inm.length}`, 'inmuebles alquilados')}
      ${reservas.length > 0 && kpi('Reservas por días este mes', bs(reservas.reduce((a, e) => a + e.alquiler, 0)), `${reservas.length} ${reservas.length === 1 ? 'reserva' : 'reservas'}, antes de cargos`)}
      ${kpi('En mora', bs(mora.reduce((a, x) => a + Math.min(x.saldo, x.k.canon), 0)), `${mora.length} ${mora.length === 1 ? 'cobro' : 'cobros'}`, mora.length ? 'mal' : '')}
    </div>
    <div class="dos">
      <section class="panel">
        <h2>Pendientes</h2>
        ${pend.length ? pend.map(filaPendiente) : h`<p class="gris">Nada pendiente.</p>`}
      </section>
      <section class="panel"><h2>Alquileres por mes</h2>${grafico(co, (x) => x.k.canon)}</section>
    </div>
  `;
};
