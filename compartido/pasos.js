// Qué sigue en una reserva por días, según quién la mira. La web y la app muestran lo mismo.
import { cancelacionAcordada, devolucionPorCancelar, nochesTexto } from './estadias.js';
import { difDias } from './fechas.js';
import { bs, fecha } from './formato.js';

/**
 * @param d datos de GET /estado
 * @returns { titulo, texto, botones: [[acción de /estadias/:id, texto, 'pri' | 'sec' | 'txt']], ruta? }
 */
export function pasoEstadia(d, yo, hoy, e) {
  const p = d.inmuebles[e.inm];
  const huesped = e.inq === yo;
  const anfitrion = [p.dueno, p.gestor].includes(yo);
  const admin = d.usuarios[yo]?.rol === 'admin';
  const total = e.alquiler + e.servicio + e.deposito;
  const preparacion = Object.values(d.preparaciones).find((l) => l.inm === e.inm && l.estado !== 'lista');
  const paso = (titulo, texto, botones = [], ruta) => ({ titulo, texto, botones: botones.filter(Boolean), ruta });
  const cancelar = (huesped || anfitrion || admin) && ['cancelar', 'Cancelar reserva', 'txt'];
  const porDevolver = (motivo) =>
    e.devueltoEn
      ? paso(motivo, `Se devolvieron ${bs(e.devolucion)} el ${fecha(e.devueltoEn)}.`)
      : paso(motivo, `Administración devuelve ${bs(e.devolucion)} al huésped.`, [admin && ['devolucion', `Registrar devolución de ${bs(e.devolucion)}`, 'pri']]);

  switch (e.estado) {
    case 'pedida':
      if (e.entrada < hoy) return paso('La reserva no se respondió a tiempo', 'La fecha de entrada ya pasó.', [huesped && ['cancelar', 'Retirar', 'txt']]);
      return anfitrion
        ? paso('Responde la reserva', 'Al aceptar, las fechas se guardan un día para que la persona pague.', [['aceptar', 'Aceptar', 'pri'], ['rechazar', 'No aceptar', 'sec']])
        : paso('Esperando respuesta', 'Te avisaremos cuando la acepten. Todavía no pagas nada.', [huesped && ['cancelar', 'Retirar reserva', 'txt']]);
    case 'aceptada':
      if (e.vence < hoy) return paso('Venció el plazo para pagar', 'Las fechas quedaron libres. Hace falta una reserva nueva.', [huesped && ['cancelar', 'Quitar de mis reservas', 'txt']]);
      return huesped
        ? paso(`Paga ${bs(total)} hasta el ${fecha(e.vence)}`, 'Con el pago queda confirmada. Después de esa fecha se libera.', [['pagar', 'Pagar reserva', 'pri'], cancelar])
        : paso('Falta el pago del huésped', `Las fechas se guardan hasta el ${fecha(e.vence)}.`, [cancelar]);
    case 'confirmar':
      return admin
        ? paso('Confirma el ingreso', `El huésped avisó un pago de ${bs(total)}.`, [['confirmar', 'Confirmar ingreso', 'pri'], ['pago-rechazado', 'No llegó', 'sec']])
        : paso('Pago por confirmar', 'Administración lo revisa con el banco.');
    case 'pagada':
      if (anfitrion && hoy >= e.salida) return paso('La estadía ya terminó', 'Nadie registró la entrada.', [['no-llego', 'El huésped no llegó', 'pri']]);
      if (anfitrion && hoy >= e.entrada) {
        const tarde = hoy > e.entrada && ['no-llego', 'No llegó', 'txt'];
        return preparacion
          ? paso('El inmueble todavía no está listo', 'Termina la preparación antes de entregar las llaves.', [tarde, cancelar], 'preparacion-' + preparacion.id)
          : paso('Recibe al huésped', 'Entrega las llaves y registra la entrada.', [['entrada', 'Registrar entrada', 'pri'], tarde, !tarde && cancelar]);
      }
      return paso(huesped ? `Te esperamos el ${fecha(e.entrada)}` : 'Reserva confirmada', `Entrada desde las ${p.horaEntrada} y salida hasta las ${p.horaSalida}.`, [cancelar]);
    case 'encurso': {
      const faltan = difDias(hoy, e.salida);
      return paso(
        faltan > 0 ? `Estadía en curso, ${faltan === 1 ? 'termina mañana' : `quedan ${faltan} noches`}` : 'Hoy termina la estadía',
        `Salida el ${fecha(e.salida)} hasta las ${p.horaSalida}.`,
        [anfitrion && ['salida', faltan > 0 ? 'Registrar salida anticipada' : 'Registrar salida', faltan > 0 ? 'txt' : 'pri']],
      );
    }
    case 'terminada':
      if (e.devolucion == null) return paso('Revisión del inmueble', e.deposito ? 'Al terminar se confirma la devolución del depósito.' : 'Se deja listo para la siguiente persona.', [], anfitrion && preparacion ? 'preparacion-' + preparacion.id : undefined);
      if (e.danos > 0 && !e.devolucion) return paso('Estadía terminada', `El depósito cubrió daños por ${bs(e.danos)}.`);
      return e.devolucion ? porDevolver(e.danos > 0 ? `Se descontaron ${bs(e.danos)} por daños` : 'Estadía terminada, sin daños') : paso('Estadía terminada', 'Gracias por usar ALQUILER 360.');
    case 'cancelada':
      return e.devolucion > 0 ? porDevolver('Reserva cancelada') : paso('Reserva cancelada', 'No hay dinero por devolver.');
    default:
      return paso('Reserva no aceptada', 'No se cobró nada.');
  }
}

/** Qué pasa con el dinero si se cancela ahora. */
export function avisoCancelacion(e, hoy, porInquilino) {
  if (e.estado !== 'pagada') return 'Todavía no hay un pago: no se cobra ni se devuelve nada.';
  const pagado = e.alquiler + e.servicio + e.deposito;
  const vuelve = devolucionPorCancelar(e, hoy, porInquilino);
  return vuelve < pagado ? `Ya pasó el plazo para cancelar gratis: se retiene ${nochesTexto(cancelacionAcordada(e).noches)} y se devuelven ${bs(vuelve)} de ${bs(pagado)}.` : `Se devuelve todo lo pagado: ${bs(vuelve)}.`;
}
