// Guía de pruebas
import { boton, cabecera } from '../../componentes/basicos.js';
import { nombreUsuario } from '../../estado/consultas.js';
import { estado } from '../../estado/estado.js';
import { h, icono } from '../../nucleo/dom.js';

export const PRUEBAS = [
  ['p1', 'Buscar con filtros y mapa', 'u3', 'explorar', 'Filtra amoblado, elige "Cerca de Ventura Mall" y activa la búsqueda por zona del mapa.'],
  ['p2', 'Solicitar un alquiler', 'u3', 'ficha-p01', 'Revisa costos, ventajas e inventario. Envía la solicitud y pide una visita.'],
  ['p3', 'Evaluar y aceptar', 'd3', 'solicitudes', 'Compara reputación e ingreso de Valeria y acepta: se genera el contrato.'],
  ['p4', 'Firmar y entregar', 'u3', 'alquiler', 'Firma con ambos perfiles, paga la garantía y revisa el acta de ingreso.'],
  ['p5', 'Pagar un alquiler', 'u2', 'alquiler', 'Paga con QR simulado y luego otro mes por transferencia.'],
  ['p6', 'Recuperar mora', 'a1', 'cobranza', 'Registra un contacto, propone un acuerdo como Diego y acéptalo.'],
  ['p7', 'Reportar mantenimiento', 'u1', 'alquiler', 'Reporta con foto. Como Javier, asigna técnico y cierra el caso.'],
  ['p8', 'Publicar un inmueble', 'd1', 'editar-nuevo', 'Carga fotos, punto en el mapa e inventario; luego apruébalo en Verificación.'],
  ['p9', 'Facturar', 'd2', 'cobros', 'Registra el número de factura del alquiler y compáralo en Facturación.'],
  ['p10', 'Cerrar un contrato', 'u1', 'contrato-c1', 'Inicia la salida, marca un daño y revisa la devolución de la garantía.'],
  ['p11', 'Cambiar tarifas', 'a1', 'tarifas', 'Modifica la comisión y comprueba el neto en la calculadora.'],
  ['p12', 'Opción a compra', 'u4', 'contrato-c3', 'Revisa lo abonado al precio y el saldo por financiar.'],
  ['p13', 'Reservar por días', 'u5', 'ficha-p04', 'Elige fechas libres, mira el total y pide la reserva. Como Mónica, acéptala; luego págala.'],
  ['p14', 'Recibir y despedir', 'g1', 'hoy', 'Registra la salida del huésped de la casa con piscina y mira la agenda.'],
  ['p15', 'Preparar un inmueble', 'g1', 'preparacion-l2', 'Marca las tareas, repón los insumos, agrega una foto y déjalo listo.'],
  ['p16', 'Aceptar un encargo', 'g2', 'encargo-e4', 'Revisa los porcentajes y acepta. Verás la casa en tus inmuebles.'],
  ['p17', 'Devolver y pagar comisiones', 'a1', 'pagos', 'Confirma el pago de una reserva, devuelve un depósito y paga a un gestor.'],
];

export const vista = () => {
  const r = (id) => estado.pruebas[id] || {};
  const ok = PRUEBAS.filter(([i]) => r(i).res === 'ok').length;
  const mal = PRUEBAS.filter(([i]) => r(i).res === 'mal').length;
  return h`
    ${cabecera('Guía de pruebas', `${ok} funcionan, ${mal} con problemas, ${PRUEBAS.length - ok - mal} por probar`)}
    <div class="avance"><i style="width:${(ok / PRUEBAS.length) * 100}%"></i></div>
    ${PRUEBAS.map(([id, t, u, rt, d]) => h`
      <article class="prueba ${r(id).res || ''}">
        <div>
          <b>${t}</b>
          <p>${d}</p>
          ${r(id).nota && h`<p class="obs">${r(id).nota}</p>`}
          <small>Empieza como ${nombreUsuario(u)}</small>
        </div>
        <div class="acciones">
          ${boton('probar', 'Ir', 'sec', { u, r: rt }, 'arrow-right')}
          <button type="button" class="b ${r(id).res === 'ok' ? 'pri' : 'sec'}" data-a="resultado" data-id="${id}" data-r="ok">
            ${icono('check')}
            <span>Funciona</span>
          </button>
          <button type="button" class="b ${r(id).res === 'mal' ? 'pel' : 'sec'}" data-a="resultado" data-id="${id}" data-r="mal">
            ${icono('x')}
            <span>Problema</span>
          </button>
        </div>
      </article>
    `)}
    <div class="acciones">
      ${boton('informe', 'Copiar informe de pruebas', 'sec', {}, 'file-text')}
      ${boton('reiniciar', 'Reiniciar la demo', 'txt', {}, 'refresh-cw')}
    </div>
  `;
};
