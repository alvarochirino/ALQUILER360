// Dinero que Administración confirma, devuelve o transfiere fuera del cobro mensual
import { bs, fecha } from '@alquiler360/compartido/formato.js';
import { boton, cabecera, enlace, kpi } from '../../componentes/basicos.js';
import { ESTADOS_CONTRATO, nombreCanal } from '../../componentes/estados.js';
import { totalEstadia } from '../../componentes/estadia.js';
import { soloAdmin } from '../../componentes/permisos.js';
import { nombreInmueble, nombreUsuario, porDevolver } from '../../estado/consultas.js';
import { estado } from '../../estado/estado.js';
import { h } from '../../nucleo/dom.js';

export const vista = soloAdmin(() => {
  const porConfirmar = Object.values(estado.estadias).filter((e) => e.estado === 'confirmar');
  const devoluciones = porDevolver();
  const gestores = Object.values(estado.usuarios)
    .filter((u) => u.rol === 'gestor')
    .map((u) => {
      const suyas = Object.values(estado.comisiones).filter((c) => c.gestor === u.id);
      const pendientes = suyas.filter((c) => !c.pagada);
      return { u, n: pendientes.length, debe: pendientes.reduce((a, c) => a + c.monto, 0), ultima: suyas.map((c) => c.pagada).sort().at(-1) };
    });
  const sin = (texto) => h`<p class="gris">${texto}</p>`;
  return h`
    ${cabecera('Pagos y devoluciones', 'Reservas por días, garantías, depósitos y comisiones de gestores.', enlace('cobranza', 'Cobros mensuales', 'sec', 'landmark'))}
    <div class="kpis">
      ${kpi('Por confirmar', bs(porConfirmar.reduce((a, e) => a + totalEstadia(e), 0)), 'pagos de reservas')}
      ${kpi('Por devolver', bs(devoluciones.reduce((a, x) => a + x.monto, 0)), 'garantías y depósitos', devoluciones.length ? 'mal' : '')}
      ${kpi('Comisiones por pagar', bs(gestores.reduce((a, g) => a + g.debe, 0)), 'a gestores', 'g')}
    </div>
    <section>
      <h2>Pagos de reservas por confirmar</h2>
      ${porConfirmar.map((e) => h`
        <div class="linea">
          <div><b>${nombreUsuario(e.inq)}, ${bs(totalEstadia(e))}</b><small>${nombreInmueble(e.inm)}, ${nombreCanal(e.canal).toLowerCase()}. Entra el ${fecha(e.entrada)}</small></div>
          ${boton('estadia', 'Confirmar ingreso', 'pri', { id: e.id, paso: 'confirmar' })}
          ${boton('estadia', 'No llegó', 'txt', { id: e.id, paso: 'pago-rechazado' })}
        </div>
      `)}
      ${!porConfirmar.length && sin('Ninguno por ahora.')}
    </section>
    <section>
      <h2>Devoluciones</h2>
      ${devoluciones.map((x) => h`
        <div class="linea">
          <div>
            <b>${nombreUsuario(x.inq)}, ${bs(x.monto)}</b>
            <small>${nombreInmueble(x.inm)}. ${x.contrato ? `Contrato ${ESTADOS_CONTRATO[x.contrato.estado][0].toLowerCase()}${x.limite ? `, devolver hasta el ${fecha(x.limite)}` : ''}` : x.estadia.estado === 'cancelada' ? 'Reserva cancelada' : 'Depósito de una reserva'}</small>
          </div>
          ${x.contrato ? boton('devolvercontrato', 'Ya se devolvió', 'pri', { id: x.contrato.id, m: x.monto }) : boton('estadia', 'Ya se devolvió', 'pri', { id: x.estadia.id, paso: 'devolucion' })}
          ${enlace(x.contrato ? 'contrato-' + x.contrato.id : 'estadia-' + x.estadia.id, 'Ver', 'txt')}
        </div>
      `)}
      ${!devoluciones.length && sin('Nada por devolver.')}
    </section>
    <section>
      <h2>Comisiones de gestores</h2>
      ${gestores.map(({ u, n, debe, ultima }) => h`
        <div class="linea">
          <div>
            <b>${u.nombre}, ${bs(debe)}</b>
            <small>${n} ${n === 1 ? 'concepto pendiente' : 'conceptos pendientes'}${ultima ? `, último pago el ${fecha(ultima)}` : ''}</small>
          </div>
          ${debe > 0 && boton('pagargestor', 'Registrar pago', 'pri', { id: u.id, m: debe, n: u.nombre })}
        </div>
      `)}
      ${!gestores.length && sin('Todavía no hay gestores registrados.')}
      <p class="nota">Registra aquí lo que ya transferiste desde el banco. El sistema no mueve dinero por su cuenta.</p>
    </section>
  `;
});
