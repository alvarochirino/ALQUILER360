// Dos gestores ficticios con encargos, estadías por día en cada etapa, preparación, insumos y comisiones
import { INSUMOS_BASE, TAREAS_PREPARACION, TARIFAS_BASE } from '@alquiler360/compartido/catalogos.js';
import { costosEstadia, precioEstadia } from '@alquiler360/compartido/estadias.js';
import { fecha } from '@alquiler360/compartido/formato.js';

/** Inmueble: precio por noche, por semana, depósito y huéspedes. */
const POR_DIAS = { p04: [950, 5800, 1500, 8], p10: [480, 2900, 800, 4], p17: [190, 1150, 300, 2], p22: [620, 3800, 1200, 7] };

export function agregarGestores(B, f) {
  const { usuarios, inmuebles, chats } = B;
  Object.assign(B, { encargos: {}, estadias: {}, preparaciones: {}, comisiones: {}, insumos: {} });
  usuarios.g1 = { id: 'g1', rol: 'gestor', nombre: 'Mónica Salvatierra', verif: true, desde: f(-260) };
  usuarios.g2 = { id: 'g2', rol: 'gestor', nombre: 'Bruno Céspedes', verif: true, desde: f(-90) };

  for (const [id, [precioDia, precioSemana, deposito, capacidad]] of Object.entries(POR_DIAS)) {
    const p = inmuebles[id];
    Object.assign(p, { mods: [...p.mods, 'dia'], precioDia, precioSemana, deposito, capacidad, disponible: f(-60) });
    B.insumos[id] = INSUMOS_BASE.map(([nombre, minimo], i) => ({ id: `i${i + 1}`, nombre, minimo, stock: id === 'p17' ? Math.max(0, minimo - 1 - (i % 2)) : minimo + 2 }));
  }

  const encargo = (id, inm, gestor, comision, preparacion, estado, dia, mensaje) => {
    B.encargos[id] = { id, inm, gestor, comision, preparacion, mensaje, estado, fecha: f(dia) };
    chats[id] = { id, msgs: [[inmuebles[inm].dueno, f(dia), mensaje], ...(estado === 'activo' ? [[gestor, f(dia), 'Acepto el encargo. Hoy mismo coordino las llaves.']] : [])] };
  };
  encargo('e1', 'p04', 'g1', 10, 8, 'activo', -80, 'Vivo fuera de la ciudad y necesito que alguien reciba a los huéspedes.');
  encargo('e2', 'p17', 'g1', 10, 8, 'activo', -80, 'Me recomendaron tu trabajo. ¿Puedes llevar también este?');
  encargo('e3', 'p40', 'g1', 5, 10, 'activo', -30, 'Ayúdame con la salida del inquilino y a dejarlo listo.');
  encargo('e4', 'p22', 'g2', 12, 8, 'propuesto', -1, 'Quiero ofrecer la casa por fines de semana. ¿Te interesa?');
  encargo('e5', 'p10', 'g2', 10, 8, 'activo', -45, 'Necesito ayuda con las reservas y la limpieza.');

  const estadia = (id, inm, inq, desde, noches, estado, extra = {}) => {
    const p = inmuebles[inm];
    const entrada = f(desde);
    const salida = f(desde + noches);
    const { alquiler } = precioEstadia(p, entrada, salida);
    const { servicio } = costosEstadia(alquiler, p.deposito, TARIFAS_BASE);
    const pedida = f(Math.min(desde - 6, -1));
    const cobrada = ['pagada', 'encurso', 'terminada'].includes(estado);
    const mensaje = `Quiero reservar del ${fecha(entrada)} al ${fecha(salida)}.`;
    B.estadias[id] = { id, inm, inq, entrada, salida, personas: 2, mensaje: '', alquiler, servicio, deposito: p.deposito, t: { ...TARIFAS_BASE }, estado, fecha: pedida, canal: cobrada ? 'qr' : '', pagado: cobrada ? pedida : null, hist: [[pedida, 'Reserva pedida'], ...(cobrada ? [[pedida, 'Pago recibido']] : [])], ...extra };
    chats[id] = { id, msgs: [[inq, pedida, mensaje]] };
    return B.estadias[id];
  };
  const pasada = estadia('r1', 'p04', 'u26', -20, 7, 'terminada', { devolucion: 1500, devueltoEn: f(-12) });
  const actual = estadia('r2', 'p04', 'u27', -2, 4, 'encurso');
  estadia('r3', 'p04', 'u25', 5, 3, 'pedida');
  const salida = estadia('r4', 'p17', 'u28', -4, 3, 'terminada');
  estadia('r5', 'p17', 'u29', 0, 2, 'pagada');
  estadia('r6', 'p10', 'u30', 9, 7, 'aceptada', { vence: f(1) });
  estadia('r7', 'p10', 'u3', 20, 2, 'confirmar', { canal: 'transferencia' });

  const tareas = (hechas) => TAREAS_PREPARACION.map((t, i) => ({ ...t, hecha: i < hechas }));
  const preparacion = (id, e, hechas, dia, extra) => (B.preparaciones[id] = { id, inm: e.inm, estadia: e.id, responsable: 'g1', base: e.alquiler, fecha: f(dia), tareas: tareas(hechas), ...extra });
  preparacion('l1', pasada, 8, -13, { estado: 'lista', terminada: f(-13), honorario: pasada.alquiler * 0.08, gastos: 64, nota: 'Todo en orden.' });
  preparacion('l2', salida, 3, -1, { estado: 'proceso' });

  const comision = (id, inm, origen, origenId, concepto, monto, dia, pagada) => (B.comisiones[id] = { id, gestor: 'g1', inm, origen, origenId, concepto, monto, fecha: f(dia), pagada: pagada ? f(-10) : null });
  comision('m1', 'p04', 'estadia', 'r1', 'Estadía de 7 noches', pasada.alquiler * 0.1, -20, true);
  comision('m2', 'p04', 'preparacion', 'l1', 'Preparación del inmueble', pasada.alquiler * 0.08, -13);
  comision('m3', 'p04', 'gastos', 'l1', 'Reembolso de insumos', 64, -13);
  comision('m4', 'p04', 'estadia', 'r2', 'Estadía de 4 noches', actual.alquiler * 0.1, -2);
  comision('m5', 'p17', 'estadia', 'r4', 'Estadía de 3 noches', salida.alquiler * 0.1, -4);
}
