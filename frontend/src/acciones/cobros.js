// Pagos, acuerdos, gestión de mora, facturas y premios.
import { CANALES_INMEDIATOS, GESTIONES_MORA, PREMIOS } from '@alquiler360/compartido/catalogos.js';
import { DIAS_ENTRE_CUOTAS, etapaMora } from '@alquiler360/compartido/cobros.js';
import { sumaDias } from '@alquiler360/compartido/fechas.js';
import { bs, fecha, mes, numero } from '@alquiler360/compartido/formato.js';
import { boton, fila } from '../componentes/basicos.js';
import { qrDemo } from '../componentes/cobro.js';
import { abrirDialogo, aviso } from '../componentes/dialogo.js';
import { CANALES, nombreCanal } from '../componentes/estados.js';
import { areaTexto, campo, formularioDialogo, selector } from '../componentes/formulario.js';
import { buscarCobro, comisionDe, nombreUsuario, reputacion } from '../estado/consultas.js';
import { enviar, estado, hoy, sesion, tarifas } from '../estado/estado.js';
import { enDemo, rol, ui } from '../estado/interfaz.js';
import { h } from '../nucleo/dom.js';
import { cantidad, hecho, valor } from './comunes.js';

/** Acción sugerida en cada etapa de la mora. */
const GESTION_POR_ETAPA = { 1: 'Recordatorio', 2: 'Llamada', 3: 'Propuesta de acuerdo', 4: 'Derivar a asistencia legal' };

const lineasInquilino = (x, textoRecargo, textoPremio) => h`
  ${fila(x.parte < 1 ? 'Alquiler, por los días hasta la salida' : 'Alquiler', bs(x.k.canon))}
  ${x.k.inq.expensas > 0 && fila('Expensas', bs(x.k.inq.expensas))}
  ${fila('Servicio de plataforma', bs(x.k.inq.servicio))}
  ${x.k.inq.seguro > 0 && fila('Seguro del inquilino', bs(x.k.inq.seguro))}
  ${x.recargo > 0 && fila(textoRecargo, bs(x.recargo))}
  ${x.descuento > 0 && fila(textoPremio, '− ' + bs(x.descuento))}
  ${x.recargoAbonado > 0 && fila('Recargo de cuotas anteriores', bs(x.recargoAbonado))}
  ${fila('Total', bs(x.total), 'tot')}
  ${x.estado !== 'pagado' && x.abonado > 0 && fila('Ya abonado', '− ' + bs(x.abonado))}
`;

export const acciones = {
  pagar({ id }) {
    const x = buscarCobro(id);
    // Sin pasarela conectada, el producto ofrece solo los canales que confirma Administración
    const canales = Object.entries(CANALES).filter(([canal]) => sesion.pagosSimulados || !CANALES_INMEDIATOS.includes(canal));
    abrirDialogo(
      'Pagar ' + mes(x.ini),
      h`
        ${lineasInquilino(x, 'Recargo por atraso', 'Premio aplicado')}
        ${x.acuerdo?.estado === 'aceptado' && h`
          <p class="aviso ok">
            Acuerdo vigente: cuota ${(x.acuerdo.pagadas || 0) + 1} de ${x.acuerdo.cuotas}, vence el ${fecha(x.vence)}.
          </p>
        `}
        ${x.aPagar !== x.total && fila(x.cuotas > 1 ? 'Pagas ahora esta cuota' : 'Pagas ahora', bs(x.aPagar), 'tot')}
        <h3>Canal de pago</h3>
        <div class="canales">${canales.map(([canal, [texto, i]]) => boton('canal', texto, 'sec', { id, c: canal }, i))}</div>
        <p class="nota">
          ${sesion.pagosSimulados ? 'Pago simulado: no se cobra dinero ni se piden datos de tarjeta.' : 'Administración confirma cada ingreso con el banco.'}
        </p>
      `,
    );
  },
  canal({ id, c }) {
    const x = buscarCobro(id);
    if (c === 'qr') {
      return abrirDialogo(
        'Pagar con QR',
        h`
          <div class="centro">
            ${qrDemo()}
            <b class="gr">${bs(x.aPagar)}</b>
            <p class="nota">QR de muestra. En producción lo genera el banco con el monto exacto.</p>
            ${boton('pagado', 'Simular que ya pagué', 'pri', { id, c })}
          </div>
        `,
      );
    }
    if (c === 'tarjeta') {
      return abrirDialogo(
        'Pagar con tarjeta',
        h`
          <p>Aquí se abriría la pasarela segura del banco. La demo no pide números de tarjeta.</p>
          ${boton('pagado', `Simular pago de ${bs(x.aPagar)}`, 'pri', { id, c })}
        `,
      );
    }
    const codigo = `A360-${id.toUpperCase()}`;
    const indicacion = c === 'efectivo' ? `Paga ${bs(x.aPagar)} en un punto autorizado con el código ${codigo}.` : `Transfiere ${bs(x.aPagar)} con la referencia ${codigo}.`;
    abrirDialogo(
      CANALES[c][0],
      h`
        <p>${indicacion} El equipo confirma el ingreso y recién entonces cuenta como pagado.</p>
        ${boton('pagado', 'Ya pagué, avisar', 'pri', { id, c })}
      `,
    );
  },
  async pagado({ id, c }) {
    const { estado: nuevo, aTiempo } = await enviar('POST', `/cobros/${id}/pagar`, { canal: c });
    if (nuevo === 'confirmar') return hecho('Aviso enviado. Queda por confirmar en Administración.');
    if (nuevo === 'cuota') return hecho(`Cuota pagada. La próxima vence el ${fecha(buscarCobro(id).vence)}.`);
    hecho(`Pago registrado.${aTiempo ? ` Ganaste ${tarifas().puntosPago} puntos.` : ''}`);
  },
  async confirmar({ id }) {
    const { estado: nuevo } = await enviar('POST', `/cobros/${id}/confirmar`);
    hecho(nuevo === 'cuota' ? 'Cuota confirmada. El neto se liquida con la última.' : 'Ingreso confirmado y neto liquidado.');
  },
  norecibido({ id }) {
    const x = buscarCobro(id);
    const texto = h`
      <p class="ancho">${nombreUsuario(x.contrato.inq)} avisó un pago de ${bs(x.aPagar)} por ${nombreCanal(x.canal).toLowerCase()}. El cobro volverá a quedar pendiente.</p>
      ${areaTexto('nr_motivo', 'Qué pasó (lo verá el inquilino)', 'no encontramos el ingreso en el banco. Envíanos el comprobante.', 'required maxlength="300"')}
    `;
    abrirDialogo('El pago no llegó', formularioDialogo('norecibido', id, texto, 'Rechazar pago'));
  },

  // ---------- Acuerdos y mora
  acuerdo({ id }) {
    const x = buscarCobro(id);
    abrirDialogo(
      'Proponer un acuerdo',
      formularioDialogo(
        'acuerdo',
        id,
        h`
          <p class="ancho">
            Debes ${bs(x.saldo)} de ${mes(x.ini)}. Si el propietario acepta, se detiene el recargo y pagas una cuota cada ${DIAS_ENTRE_CUOTAS} días desde la primera fecha.
          </p>
          ${selector(
            'ac_cuotas',
            'En cuántas partes',
            [
              [1, 'Una sola, más adelante'],
              [2, 'Dos'],
              [3, 'Tres'],
            ],
            2,
          )}
          ${campo('ac_fecha', 'Primera fecha', 'date', sumaDias(hoy(), 7), `min="${hoy()}" max="${sumaDias(hoy(), 45)}" required`)}
          ${areaTexto('ac_msg', 'Explica tu situación', '', 'maxlength="400"')}
        `,
        'Enviar propuesta',
      ),
    );
  },
  acepta({ id }) {
    const x = buscarCobro(id);
    const a = x.acuerdo;
    abrirDialogo(
      'Acuerdo propuesto',
      h`
        ${fila('Inquilino', nombreUsuario(x.contrato.inq))}
        ${fila('Deuda', bs(x.saldo))}
        ${fila('Cuotas', a.cuotas > 1 ? `${a.cuotas} de ${bs(x.saldo / a.cuotas)}, cada ${DIAS_ENTRE_CUOTAS} días` : 'Un solo pago')}
        ${fila('Primera fecha', fecha(a.fecha))}
        ${a.msg && h`<p class="cita">${a.msg}</p>`}
        <div class="acciones">
          ${boton('aceptaok', 'Aceptar acuerdo', 'pri', { id, r: 1 })}
          ${boton('aceptaok', 'No aceptar', 'sec', { id, r: 0 })}
        </div>
      `,
    );
  },
  async aceptaok({ id, r }) {
    const acepta = r === '1';
    await enviar('POST', `/cobros/${id}/acuerdo/respuesta`, { acepta });
    hecho(acepta ? 'Acuerdo aceptado, el recargo se detiene.' : 'Se avisó al inquilino.');
  },
  gestion({ id }) {
    const x = buscarCobro(id);
    const etapa = etapaMora(x.atraso);
    const nombre = nombreUsuario(x.contrato.inq).split(' ')[0];
    const mensaje = `Hola ${nombre}, el alquiler de ${mes(x.ini)} sigue pendiente. Si necesitas un plan de pagos, puedes proponerlo desde la app.`;
    abrirDialogo(
      'Gestionar mora',
      formularioDialogo(
        'gestion',
        id,
        h`
          <div class="ancho">${fila('Etapa', `${etapa.t}, ${x.atraso} días`)}${fila('Saldo con recargo', bs(x.saldo))}</div>
          ${x.gestion?.length > 0 && h`<ol class="hist ancho">${x.gestion.map(([f, t]) => h`<li><time>${fecha(f)}</time>${t}</li>`)}</ol>`}
          ${selector(
            'g_tipo',
            'Acción',
            GESTIONES_MORA.map((t) => [t, t]),
            GESTION_POR_ETAPA[etapa.n],
          )}
          ${areaTexto('g_msg', 'Mensaje para el inquilino', mensaje, 'maxlength="500" required')}
        `,
        'Registrar y enviar',
      ),
    );
  },

  // ---------- Detalle y facturas
  recibo({ id }) {
    const x = buscarCobro(id);
    const esInquilino = rol() === 'inquilino';
    const { due } = x.k;
    const comision = comisionDe(id);
    abrirDialogo(
      'Detalle de ' + mes(x.ini),
      h`
        ${fila('Pagado el', fecha(x.pagado))}
        ${fila('Canal', nombreCanal(x.canal))}
        <h3>Lo que pagó el inquilino</h3>
        ${lineasInquilino(x, 'Recargo', 'Premio')}
        ${!esInquilino &&
          h`
          <h3>Lo que recibe el propietario</h3>
          ${fila('Uso de plataforma', '− ' + bs(due.comision))}
          ${fila('Canal de cobro', '− ' + bs(due.canal))}
          ${due.legal > 0 && fila('Asistencia legal', '− ' + bs(due.legal))}
          ${due.seguro > 0 && fila('Seguro del inmueble', '− ' + bs(due.seguro))}
          ${due.fondo > 0 && fila('Fondo de mantenimiento', '− ' + bs(due.fondo))}
          ${comision > 0 && fila('Comisión del gestor', '− ' + bs(comision))}
          ${fila('Neto', bs(x.k.neto - comision), 'tot')}
        `}
        <h3>Facturas</h3>
        ${fila('Alquiler, emite ' + nombreUsuario(x.contrato.dueno), x.facAlq ? 'N.º ' + x.facAlq : 'Por emitir')}
        ${fila('Servicio, emite ALQUILER 360', bs(esInquilino ? x.k.facInq : x.k.facInq + x.k.facDue))}
        <p class="nota">
          ${enDemo('Comprobante de demostración, sin validez fiscal.', 'Comprobante de control, sin validez fiscal.')}
        </p>
      `,
    );
  },
  facturar({ id }) {
    const x = buscarCobro(id);
    abrirDialogo(
      'Registrar factura de alquiler',
      formularioDialogo(
        'factura',
        id,
        h`
          <p class="ancho">
            Emítela por ${bs(x.k.canon)} a nombre de ${nombreUsuario(x.contrato.inq)}, con el detalle: “Alquiler de ${mes(x.ini)}, ${estado.inmuebles[x.contrato.inm].dir}”.
          </p>
          ${campo('fa_nro', 'Número de factura', 'text', '', 'required maxlength="20" inputmode="numeric"')}
        `,
        'Registrar',
      ),
    );
  },

  // ---------- Premios
  async canjear({ id }) {
    const faltan = PREMIOS.find((x) => x.id === id).puntos - reputacion(ui.usuario).puntos;
    if (faltan > 0) return aviso(`Te faltan ${numero(faltan)} puntos.`);
    const { usado } = await enviar('POST', `/premios/${id}/canjear`);
    hecho(usado ? 'Premio aplicado a tu próximo pago.' : 'Premio canjeado. El equipo te contactará para entregarlo.');
  },
  async entregarpremio({ id }) {
    await enviar('POST', `/canjes/${id}/entregar`);
    hecho('Premio marcado como entregado.');
  },
};

export const formularios = {
  async norecibido(f, id) {
    await enviar('POST', `/cobros/${id}/rechazar`, { motivo: valor(f, 'nr_motivo') });
    hecho('El cobro volvió a pendiente y se avisó al inquilino.');
  },
  async acuerdo(f, id) {
    await enviar('POST', `/cobros/${id}/acuerdo`, { cuotas: cantidad(f, 'ac_cuotas'), fecha: valor(f, 'ac_fecha'), mensaje: valor(f, 'ac_msg') });
    hecho('Propuesta enviada.');
  },
  async gestion(f, id) {
    await enviar('POST', `/cobros/${id}/gestiones`, { tipo: valor(f, 'g_tipo'), mensaje: valor(f, 'g_msg') });
    hecho('Gestión registrada y mensaje enviado al inquilino.');
  },
  async factura(f, id) {
    await enviar('POST', `/cobros/${id}/factura`, { numero: valor(f, 'fa_nro') });
    hecho('Factura registrada.');
  },
};
