// Operación diaria
import { bs, fecha, mes } from '@alquiler360/compartido/formato.js';
import { boton, cabecera, enlace, fila, kpi } from '../../componentes/basicos.js';
import { avisoFinDePlazo } from '@alquiler360/compartido/cobros.js';
import { grafico } from '../../componentes/grafico.js';
import { soloAdmin } from '../../componentes/permisos.js';
import { porDevolver, todosCobros } from '../../estado/consultas.js';
import { estado, hoy } from '../../estado/estado.js';
import { esDemo } from '../../estado/interfaz.js';
import { h, icono } from '../../nucleo/dom.js';

export const vista = soloAdmin(() => {
  const co = todosCobros();
  const m0 = hoy().slice(0, 7);
  const pag = co.filter((x) => x.estado === 'pagado' && x.ini.slice(0, 7) === m0);
  const mora = co.filter((x) => x.estado === 'pendiente' && x.atraso > 0);
  const ing = (x) => x.k.facDue + x.k.facInq;
  const inm = Object.values(estado.inmuebles);
  const rev = inm.filter((p) => p.estado === 'revision').length;
  const conf = co.filter((x) => x.estado === 'confirmar').length;
  const vcd = co.filter((x) => x.ini.slice(0, 7) === m0);
  const tasa = vcd.length ? Math.round((pag.length / vcd.length) * 100) : 0;
  const garantias = Object.values(estado.contratos).filter((c) => c.estado === 'entrega' && !c.garantiaPagada).length;
  const porVencer = Object.values(estado.contratos).filter((c) => avisoFinDePlazo(c, hoy()) != null).length;
  const reservas = Object.values(estado.estadias).filter((e) => e.estado === 'confirmar').length;
  const deudas = new Set(Object.values(estado.comisiones).filter((c) => !c.pagada).map((c) => c.gestor)).size;
  const premios = Object.values(estado.canjes).filter((x) => !x.usado).length;
  const atender = (ruta, i, n, uno, varios) => n > 0 && h`<a class="linea" href="#${ruta}">${icono(i)}<div><b>${n} ${n === 1 ? uno : varios}</b></div>${icono('chevron-right')}</a>`;
  const pasos = [
    ['Solicitudes', Object.keys(estado.solicitudes).length],
    ['Contratos por firmar', Object.values(estado.contratos).filter((c) => c.estado === 'firma').length],
    ['En entrega', Object.values(estado.contratos).filter((c) => c.estado === 'entrega').length],
    ['Activos', Object.values(estado.contratos).filter((c) => c.estado === 'activo').length],
  ];
  return h`
    ${cabecera('Operación', mes(hoy()), esDemo() && enlace('pruebas', 'Guía de pruebas', 'sec', 'list-checks'))}
    <div class="kpis">
      ${kpi('Alquileres cobrados este mes', bs(pag.reduce((a, x) => a + x.k.canon, 0)), `${tasa}% de los cobros del mes`, 'g')}
      ${kpi('Ingreso de la plataforma', bs(pag.reduce((a, x) => a + ing(x), 0)), 'por facturar o facturado')}
      ${kpi('Cartera en mora', bs(mora.reduce((a, x) => a + x.saldo, 0)), `${mora.length} cobros`, mora.length ? 'mal' : '')}
      ${kpi('Inmuebles publicados', inm.filter((p) => p.estado === 'publicado').length, `${inm.filter((p) => p.estado === 'alquilado').length} alquilados`)}
    </div>
    <div class="dos">
      <section class="panel"><h2>Cobrado y pendiente</h2>${grafico(co, (x) => x.total)}</section>
      <section class="panel">
        <h2>Por atender</h2>
        <a class="linea" href="#verificacion">
          ${icono('shield-check')}
          <div><b>${rev} ${rev === 1 ? 'ficha' : 'fichas'} por verificar</b></div>
          ${icono('chevron-right')}
        </a>
        <a class="linea" href="#cobranza">
          ${icono('landmark')}
          <div><b>${conf} ${conf === 1 ? 'pago' : 'pagos'} por confirmar</b></div>
          ${icono('chevron-right')}
        </a>
        <a class="linea" href="#cobranza">
          ${icono('triangle-alert')}
          <div><b>${mora.length} cobros en mora</b></div>
          ${icono('chevron-right')}
        </a>
        <a class="linea" href="#mantenimiento">
          ${icono('wrench')}
          <div>
            <b>${Object.values(estado.tickets).filter((t) => t.estado !== 'resuelto').length} reportes de mantenimiento</b>
          </div>
          ${icono('chevron-right')}
        </a>
        ${atender('pagos', 'calendar', reservas, 'pago de reserva por confirmar', 'pagos de reservas por confirmar')}
        ${atender('pagos', 'wallet', porDevolver().length, 'devolución pendiente', 'devoluciones pendientes')}
        ${atender('pagos', 'handshake', deudas, 'gestor con comisiones por pagar', 'gestores con comisiones por pagar')}
        ${atender('contratos', 'key-round', garantias, 'garantía por recibir', 'garantías por recibir')}
        ${atender('contratos', 'calendar', porVencer, 'contrato por terminar', 'contratos por terminar')}
        ${atender('ranking', 'gift', premios, 'premio por entregar', 'premios por entregar')}
        <h3>Avance de los alquileres</h3>
        ${pasos.map(([t, n]) => fila(t, n))}
      </section>
    </div>
    ${esDemo() && h`
      <section class="panel reloj">
        <div>
          <h2>Fecha de la demo: ${fecha(hoy())}</h2>
          <p>Adelanta el tiempo para probar vencimientos, recargos y mora sin esperar.</p>
        </div>
        <div class="acciones">
          ${boton('tiempo', '+ 5 días', 'sec', { n: 5 }, 'clock')}
          ${boton('tiempo', '+ 1 mes', 'sec', { n: 30 })}
          ${estado.config.c.dias > 0 && boton('tiempo', 'Volver a hoy', 'txt', { n: 0 })}
        </div>
      </section>
    `}
  `;
});
