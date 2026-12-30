// Texto del contrato de alquiler. La web y la app muestran exactamente lo mismo.
import { TIPOS, esComercial } from './catalogos.js';
import { calcularCostos } from './costos.js';
import { bs, fecha, porcentaje } from './formato.js';
import { DIAS_DEVOLUCION, DIAS_PREAVISO } from './salida.js';

/** Cláusulas de un contrato: [[título, texto]]. d son los datos de GET /estado. */
export function clausulas(d, c) {
  const { tarifas } = d.config.c;
  const p = d.inmuebles[c.inm];
  const k = calcularCostos(c.canon, c.expensas, tarifas);
  const nombre = (id) => d.usuarios[id]?.nombre || 'Usuario';
  const uso = esComercial(p) ? `Uso exclusivo como ${TIPOS[p.tipo].toLowerCase()}` : 'Uso de vivienda';
  const lista = [
    ['Partes', `${nombre(c.dueno)}, propietario, y ${nombre(c.inq)}, inquilino. ALQUILER 360 administra el cobro y el registro.`],
    ['Inmueble', `${p.titulo}, ${p.dir}. ${uso} para ${c.personas} ${c.personas > 1 ? 'personas' : 'persona'}.`],
    ['Plazo', `${c.meses} meses desde el ${fecha(c.inicio)}.`],
    [
      'Precio',
      `${bs(c.canon)} de alquiler${c.expensas ? `, ${bs(c.expensas)} de expensas` : ''} y ${bs(k.inq.servicio)} de servicio${k.inq.seguro ? ` y ${bs(k.inq.seguro)} de seguro` : ''}: ${bs(k.totalInq)} al mes. Vence cuatro días después de iniciar cada mes de contrato.`,
    ],
    ['Garantía', `${bs(c.garantia)}, se devuelve hasta ${DIAS_DEVOLUCION} días después de la salida, menos los daños registrados en el acta y los alquileres sin pagar.`],
    [
      'Atraso',
      `Desde el día ${tarifas.gracia + 1} de atraso corre un recargo de ${porcentaje(tarifas.moraDia)} diario, con tope de ${porcentaje(tarifas.moraTope)} del alquiler. Antes de toda medida legal se ofrece diálogo y plan de pagos.`,
    ],
    [
      'Inventario',
      p.inventario.length
        ? `${p.inventario.length} registros con estado y valor de reposición, según acta de ingreso.`
        : 'Sin muebles. El acta registra el estado físico del inmueble.',
    ],
    [
      'Renovación',
      'El plazo se amplía si ambas partes lo aceptan. Si termina sin renovarse y la persona sigue en el inmueble, el alquiler continúa mes a mes con las mismas condiciones.',
    ],
    [
      'Salida',
      `Quien quiera terminar avisa con ${DIAS_PREAVISO} días. Si el inquilino se va antes, paga hasta completar esos ${DIAS_PREAVISO} días, sin pasar del plazo pactado. El último mes se cobra por días y lo pagado de más se devuelve.`,
    ],
    ['Mantenimiento', 'Las reparaciones por uso normal o antigüedad corresponden al propietario; los daños por mal uso, al inquilino.'],
    ['Facturas', 'El propietario factura el alquiler. ALQUILER 360 factura sus servicios.'],
  ];
  if (c.modalidad === 'opcion' && c.opcion)
    lista.push([
      'Opción a compra',
      `Precio de ${bs(c.opcion.precio)}. El ${porcentaje(c.opcion.abono)} de cada alquiler pagado se abona al precio si se ejerce la opción dentro de ${c.opcion.plazo} meses.`,
    ]);
  return lista;
}
export const avisoFirma = (demo) =>
  demo
    ? 'Modelo de trabajo para la demo. Antes de usarlo debe revisarlo un abogado. La firma aquí es simulada.'
    : 'Modelo de trabajo: debe revisarlo un abogado. La firma registra tu aceptación, pero no es una firma digital certificada.';
