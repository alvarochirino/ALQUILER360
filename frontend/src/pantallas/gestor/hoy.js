// Inicio del gestor: qué hacer hoy y qué viene
import { sumaDias } from '@alquiler360/compartido/fechas.js';
import { bs, fecha } from '@alquiler360/compartido/formato.js';
import { cabecera, enlace, kpi } from '../../componentes/basicos.js';
import { filaPendiente } from '../../componentes/pendientes.js';
import { pideRol } from '../../componentes/permisos.js';
import { misEstadias, misInmuebles, misPendientes, nombreInmueble, nombreUsuario } from '../../estado/consultas.js';
import { estado, hoy } from '../../estado/estado.js';
import { rol, ui, yo } from '../../estado/interfaz.js';
import { h, icono } from '../../nucleo/dom.js';

const DIAS_AGENDA = 14;

export const vista = () => {
  if (rol() !== 'gestor') return pideRol('gestor');
  const inmuebles = misInmuebles();
  const pend = misPendientes();
  const hasta = sumaDias(hoy(), DIAS_AGENDA);
  const agenda = misEstadias()
    .flatMap((e) => [
      ...(e.estado === 'pagada' ? [[e.entrada, 'Entra', e]] : []),
      ...(['pagada', 'encurso'].includes(e.estado) ? [[e.salida, 'Sale', e]] : []),
    ])
    .filter(([f]) => f >= hoy() && f <= hasta)
    .sort((a, b) => a[0].localeCompare(b[0]));
  const deHoy = (tipo) => agenda.filter(([f, t]) => f === hoy() && t === tipo).length;
  const porCobrar = Object.values(estado.comisiones).filter((c) => c.gestor === ui.usuario && !c.pagada).reduce((a, c) => a + c.monto, 0);
  return h`
    ${cabecera('Hola, ' + yo().nombre.split(' ')[0], `Hoy es ${fecha(hoy())}. Gestionas ${inmuebles.length} ${inmuebles.length === 1 ? 'inmueble' : 'inmuebles'}.`)}
    <div class="kpis">
      ${kpi('Por cobrar', bs(porCobrar), 'comisiones y reembolsos', 'g')}
      ${kpi('Entradas hoy', deHoy('Entra'), 'huéspedes por recibir')}
      ${kpi('Salidas hoy', deHoy('Sale'), 'huéspedes por despedir')}
    </div>
    <div class="dos">
      <section class="panel">
        <h2>Por hacer</h2>
        ${pend.length ? pend.map(filaPendiente) : h`<p class="gris">Nada pendiente.</p>`}
      </section>
      <section class="panel">
        <h2>Próximos ${DIAS_AGENDA} días</h2>
        ${agenda.map(([f, tipo, e]) => h`
          <a class="linea" href="#estadia-${e.id}">
            <div><b>${fecha(f)}: ${tipo.toLowerCase()} ${nombreUsuario(e.inq)}</b><small>${nombreInmueble(e.inm)}</small></div>
            ${icono('chevron-right')}
          </a>
        `)}
        ${!agenda.length && h`<p class="gris">Sin entradas ni salidas confirmadas.</p>`}
      </section>
    </div>
    ${!inmuebles.length && h`<p class="aviso">Todavía no gestionas inmuebles. Los propietarios te encuentran por tu nombre al encargar los suyos, y su propuesta aparece aquí. ${enlace('explorar', 'Ver el buscador', 'txt')}</p>`}
  `;
};
