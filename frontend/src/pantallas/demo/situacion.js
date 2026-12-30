// Situación en vivo de cada unidad y de cada persona
import { contratoVigente } from '@alquiler360/compartido/catalogos.js';
import { avisoFinDePlazo, etapaMora } from '@alquiler360/compartido/cobros.js';
import { porcentaje } from '@alquiler360/compartido/formato.js';
import { bs, fecha } from '@alquiler360/compartido/formato.js';
import { cobrosDe, preparacionAbierta, saldoOpcion } from '../../estado/consultas.js';
import { estado, hoy } from '../../estado/estado.js';

export const contratoDe = (id) => Object.values(estado.contratos).find((c) => c.inm === id && contratoVigente(c));

export const unAdmin = () => Object.values(estado.usuarios).find((u) => u.rol === 'admin').id;

/** Devuelve [qué falta, color, quién actúa, pantalla, botón que debe usar]. */
export function situacion(p) {
  const c = contratoDe(p.id);
  const ad = unAdmin();
  if (c) {
    const r = 'contrato-' + c.id;
    const ac = 'acta-' + c.id;
    if (c.estado === 'firma')
      return c.firmaInq
        ? ['Falta la firma del propietario', 'esp', c.dueno, r, '[data-a=firmar]']
        : ['Falta la firma del inquilino', 'esp', c.inq, r, '[data-a=firmar]'];
    if (c.estado === 'entrega')
      return !c.garantiaPagada
        ? ['Falta pagar la garantía', 'esp', c.inq, r, '[data-a=garantia]']
        : !c.actaIn?.inq
          ? ['El inquilino revisa el inventario', 'esp', c.inq, ac, '.obj:not(.hecho) .seg']
          : ['Falta la conformidad del propietario', 'esp', c.dueno, ac, '[data-a=conforme]'];
    if (c.estado === 'salida')
      return !c.actaOut?.inq
        ? ['Salida: el inquilino revisa el acta', 'esp', c.inq, ac, '.obj .seg']
        : ['Salida: falta la conformidad del propietario', 'esp', c.dueno, ac, '[data-a=conforme]'];
    const co = cobrosDe(c);
    const pend = co.filter((x) => x.estado === 'pendiente');
    const prop = pend.find((x) => x.acuerdo?.estado === 'propuesto');
    const mora = pend.filter((x) => x.atraso > 0).sort((a, b) => b.atraso - a.atraso)[0];
    const tk = Object.values(estado.tickets).find((t) => t.con === c.id && t.estado !== 'resuelto');
    if (prop) return ['Acuerdo de pago por responder', 'mal', c.dueno, 'cobros', '[data-a=acepta]'];
    if (mora)
      return [
        `Mora de ${mora.atraso} días, etapa ${etapaMora(mora.atraso).t.toLowerCase()}`,
        'mal',
        ad,
        'cobranza',
        `[data-a=gestion][data-id="${mora.id}"]`,
      ];
    if (co.some((x) => x.estado === 'confirmar')) return ['Pago por confirmar', 'esp', ad, 'cobranza', '[data-a=confirmar]'];
    if (tk) return [`Reparación: ${tk.titulo}`, tk.urg === 'alta' ? 'mal' : 'esp', c.dueno, 'mantenimiento', `[data-a=atender][data-id="${tk.id}"]`];
    if (pend.some((x) => x.acuerdo)) return ['Acuerdo de pago vigente', 'esp', c.inq, 'alquiler', '[data-a=pagar]'];
    if (pend.length) return ['Pago por vencer', '', c.inq, 'alquiler', '[data-a=pagar]'];
    if (co.some((x) => x.estado === 'pagado' && !x.facAlq)) return ['Factura de alquiler por registrar', '', c.dueno, 'cobros', '[data-a=facturar]'];
    if (c.renovacion) return ['Renovación por responder', 'esp', c.renovacion.por === c.inq ? c.dueno : c.inq, r, '[data-a=renovarok]'];
    if (avisoFinDePlazo(c, hoy()) != null) return ['Termina el plazo: renovar o salir', 'esp', c.inq, r, '[data-a=renovar]'];
    if (c.modalidad === 'opcion') return [`Al día, ${porcentaje(Math.round(saldoOpcion(c).pct))} del precio abonado`, 'ok', c.inq, r, '.opc'];
    return ['Al día', 'ok', c.inq, 'alquiler', ''];
  }
  const quien = p.gestor || p.dueno;
  const l = preparacionAbierta(p.id);
  if (l) return ['Por preparar para el próximo alquiler', 'esp', l.responsable, 'preparacion-' + l.id, '.tarea:not([aria-pressed=true])'];
  const es = Object.values(estado.estadias).filter((e) => e.inm === p.id);
  const boton = (e, paso) => ['estadia-' + e.id, `[data-paso=${paso}]`];
  const pagos = es.find((e) => e.estado === 'confirmar');
  const pedida = es.find((e) => e.estado === 'pedida' && e.entrada >= hoy());
  const porPagar = es.find((e) => e.estado === 'aceptada' && e.vence >= hoy());
  const dentro = es.find((e) => e.estado === 'encurso');
  const llega = es.find((e) => e.estado === 'pagada' && e.entrada <= hoy());
  const encargo = Object.values(estado.encargos).find((e) => e.inm === p.id && e.estado === 'propuesto');
  if (dentro && dentro.salida <= hoy()) return ['Hoy sale un huésped', 'esp', quien, ...boton(dentro, 'salida')];
  if (llega) return ['Hoy llega un huésped', 'esp', quien, ...boton(llega, 'entrada')];
  if (pagos) return ['Pago de reserva por confirmar', 'esp', ad, 'pagos', `[data-id="${pagos.id}"]`];
  if (pedida) return ['Reserva por responder', 'esp', quien, ...boton(pedida, 'aceptar')];
  if (porPagar) return ['Reserva por pagar', 'esp', porPagar.inq, ...boton(porPagar, 'pagar')];
  if (encargo) return ['Encargo por responder', 'esp', encargo.gestor, 'encargo-' + encargo.id, '[data-a=encargook]'];
  if (dentro) return [`Huésped hasta el ${fecha(dentro.salida)}`, 'ok', dentro.inq, 'estadia-' + dentro.id, ''];
  if (p.estado === 'revision') return ['El equipo debe revisar la ficha', 'esp', ad, 'verificacion', `[data-a=verificar][data-id="${p.id}"]`];
  if (p.estado === 'observado') return ['El propietario debe corregir la ficha', 'mal', p.dueno, 'inmuebles', '.aviso.esp'];
  if (['pausado', 'mantenimiento'].includes(p.estado))
    return [
      p.estado === 'pausado' ? 'El propietario puede volver a publicar' : 'Volver a publicar al terminar la reparación',
      '',
      p.dueno,
      'inmuebles',
      `[data-a=estado][data-id="${p.id}"]`,
    ];
  const so = Object.values(estado.solicitudes).filter((s) => s.inm === p.id && s.estado === 'enviada');
  const vi = Object.values(estado.visitas).find((v) => v.inm === p.id && v.estado === 'pedida');
  if (so.length)
    return [
      `${so.length} ${so.length > 1 ? 'solicitudes' : 'solicitud'} por responder`,
      'esp',
      quien,
      'solicitudes',
      `[data-a=aprobar][data-id="${so[0].id}"]`,
    ];
  if (vi) return ['Visita por confirmar', 'esp', quien, 'solicitudes', `[data-a=visok][data-id="${vi.id}"]`];
  return ['Disponible para alquilar', 'ok', '', 'ficha-' + p.id, '[data-a=solicitar]'];
}

export function situacionU(u) {
  if (u.rol === 'admin') return ['Fichas, cobranza, facturación y tarifas', ''];
  if (u.rol === 'propietario') {
    const l = Object.values(estado.inmuebles).filter((p) => p.dueno === u.id);
    const n = l.filter((p) => situacion(p)[2] === u.id).length;
    return [
      `${l.length} ${l.length === 1 ? 'inmueble' : 'inmuebles'}, ${l.filter((p) => p.estado === 'alquilado').length} en alquiler${n ? `, ${n} por atender` : ''}`,
      n ? 'esp' : '',
    ];
  }
  if (u.rol === 'gestor') {
    const l = Object.values(estado.inmuebles).filter((p) => p.gestor === u.id);
    const n = Object.values(estado.inmuebles).filter((p) => situacion(p)[2] === u.id).length;
    const debe = Object.values(estado.comisiones).filter((x) => x.gestor === u.id && !x.pagada).reduce((a, x) => a + x.monto, 0);
    return [`${l.length} ${l.length === 1 ? 'inmueble' : 'inmuebles'} a su cargo${n ? `, ${n} por atender` : ''}${debe ? `, ${bs(debe)} por cobrar` : ''}`, n ? 'esp' : ''];
  }
  const e = Object.values(estado.estadias).find((x) => x.inq === u.id && ['pedida', 'aceptada', 'confirmar', 'pagada', 'encurso'].includes(x.estado));
  const TEXTO_ESTADIA = { pedida: 'pidió una reserva', aceptada: 'debe pagar su reserva', confirmar: 'avisó el pago de su reserva', pagada: 'tiene una reserva confirmada', encurso: 'está alojado por días' };
  const c = Object.values(estado.contratos)
    .filter((x) => x.inq === u.id)
    .sort((a, b) => contratoVigente(b) - contratoVigente(a))[0];
  if (c && contratoVigente(c)) return situacion(estado.inmuebles[c.inm]).slice(0, 2);
  if (e) return [TEXTO_ESTADIA[e.estado][0].toUpperCase() + TEXTO_ESTADIA[e.estado].slice(1), e.estado === 'aceptada' ? 'esp' : ''];
  const s = Object.values(estado.solicitudes).filter((x) => x.inq === u.id);
  const v = Object.values(estado.visitas).some((x) => x.inq === u.id);
  if (s.some((x) => x.estado === 'enviada')) return [`Buscando, con solicitud enviada${v ? ' y visita' : ''}`, 'esp'];
  if (c) return [`Contrato ${c.estado}, puede volver a alquilar`, ''];
  if (s.length) return ['Solicitud no aceptada, sigue buscando', ''];
  return ['Buscando, sin solicitudes', ''];
}
