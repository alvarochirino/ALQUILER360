// Contenido del manual dinámico: 14 procesos paso a paso
import { reputacion, todosCobros } from '../../estado/consultas.js';
import { estado } from '../../estado/estado.js';
import { contratoDe, unAdmin } from './situacion.js';

export const contratosQue = (f) => Object.values(estado.contratos).filter(f);

export const inmueblesQue = (f) => Object.values(estado.inmuebles).filter(f);

export const cobrosQue = (f) => todosCobros().filter(f);

export const primero = (l) => l[0];

export const pubDe = (f = () => true) => primero(inmueblesQue((p) => p.estado === 'publicado' && f(p)));

/** Un inquilino sin contrato vigente, para mostrar el buscador. */
export const buscador = () =>
  primero(
    Object.values(estado.usuarios).filter((u) => u.rol === 'inquilino' && !contratosQue((c) => c.inq === u.id && c.estado !== 'cerrado').length),
  );

export const enMora = (a, b) => cobrosQue((x) => x.estado === 'pendiente' && x.atraso >= a && x.atraso <= b);

export const deCon = (c, quien, sel, r) => c && [c[quien], r || 'contrato-' + c.id, sel];

export const activoDe = (f = () => true) => primero(contratosQue((c) => c.estado === 'activo' && f(c)));

export const CARRIL = { inq: ['Inquilino', 'key-round'], due: ['Propietario', 'house'], ges: ['Gestor', 'briefcase'], adm: ['ALQUILER 360', 'shield-check'] };

const estadiasQue = (f) => Object.values(estado.estadias).filter(f);
const preparacionesQue = (f) => Object.values(estado.preparaciones).filter(f);
const encargosQue = (f) => Object.values(estado.encargos).filter(f);
const anfitrion = (e) => estado.inmuebles[e.inm].gestor || estado.inmuebles[e.inm].dueno;
const enEstadia = (e, quien, paso) => e && [quien, 'estadia-' + e.id, `[data-paso=${paso}]`];

/** l: carril, t: título, q: qué hace, e: cambio de estado, g: qué se guarda, r: regla, u: pantalla real, n: casos ahora, auto: lo hace el sistema */
export const MANUAL = [
  {
    id: 'publicar',
    t: 'Publicar un inmueble',
    i: 'house',
    d: 'De la primera foto a la ficha visible en el buscador.',
    pasos: [
      {
        l: 'due',
        t: 'Carga la ficha',
        q: 'Registra tipo, precio, fotos, ubicación en el mapa, servicios y estado físico. Mientras escribe el precio ve cuánto le queda neto.',
        e: ['Sin ficha', 'En revisión'],
        g: 'Unidad con precio, coordenadas y fotos',
        r: 'La ficha no se muestra al público hasta que el equipo la apruebe.',
        u: () => ['d1', 'editar-nuevo', '[data-qname=e_titulo],#e_titulo'],
      },
      {
        l: 'due',
        t: 'Arma el inventario',
        q: 'Si es amoblado, agrega cada objeto con ambiente, cantidad, estado y valor de reposición.',
        e: ['Sin inventario', 'Inventario cargado'],
        g: 'Un registro por objeto',
        r: 'El inventario queda bloqueado mientras haya un contrato en curso.',
        u: () => {
          const p = primero(inmueblesQue((x) => x.amob && !contratoDe(x.id)));
          return p && [p.dueno, 'inventario-' + p.id, 'form .pri'];
        },
        n: () => inmueblesQue((p) => p.amob && !p.inventario.length).length,
      },
      {
        l: 'adm',
        t: 'Revisa la ficha',
        q: 'Comprueba cuatro fotos, ubicación, inventario y descripción. Aprueba o devuelve con una observación.',
        e: ['En revisión', 'Publicado'],
        g: 'Aprobación o texto de la observación',
        r: 'Los controles que faltan aparecen en rojo.',
        u: () => [unAdmin(), 'verificacion', '[data-a=verificar]'],
        n: () => inmueblesQue((p) => p.estado === 'revision').length,
      },
      {
        l: 'due',
        t: 'Corrige lo observado',
        q: 'Lee qué falta, edita la ficha y la envía de nuevo.',
        e: ['Con observaciones', 'En revisión'],
        g: 'Cambios de la ficha',
        r: 'Al guardar vuelve sola a la cola de revisión.',
        u: () => {
          const p = primero(inmueblesQue((x) => x.estado === 'observado'));
          return p && [p.dueno, 'inmuebles', '.aviso.esp'];
        },
        n: () => inmueblesQue((p) => p.estado === 'observado').length,
      },
      {
        l: 'inq',
        t: 'La encuentra',
        q: 'La unidad aparece en la lista, en los filtros y en el mapa con el total mensual.',
        e: ['Publicado', 'Recibe solicitudes'],
        g: 'Nada todavía',
        r: 'El propietario puede pausarla o ponerla en mantenimiento cuando quiera.',
        u: () => [buscador()?.id, 'explorar', '.tar'],
        n: () => inmueblesQue((p) => p.estado === 'publicado').length,
      },
    ],
  },
  {
    id: 'solicitar',
    t: 'Buscar y solicitar',
    i: 'search',
    d: 'El inquilino compara con el costo completo y el propietario decide con datos.',
    pasos: [
      {
        l: 'inq',
        t: 'Filtra y compara',
        q: 'Filtra por precio total, zona, cercanía a un lugar, servicios e ingreso.',
        e: ['Buscando', 'Con opciones'],
        g: 'Filtros y guardados, en su dispositivo',
        r: 'Con el ingreso declarado solo se muestra lo que cuesta hasta el 30%.',
        u: () => [buscador()?.id, 'explorar', '[data-a=filtros],#filtros'],
      },
      {
        l: 'inq',
        t: 'Revisa la ficha',
        q: 'Ve fotos, ventajas de la ubicación, inventario y el desglose de lo que pagará.',
        e: ['Con opciones', 'Eligió una'],
        g: 'Nada',
        r: 'El total incluye alquiler, expensas, servicio y seguro.',
        u: () => {
          const p = pubDe((x) => x.amob);
          return p && [buscador()?.id, 'ficha-' + p.id, '.caja'];
        },
      },
      {
        l: 'inq',
        t: 'Pide una visita',
        q: 'Elige día y hora desde la ficha.',
        e: ['Sin visita', 'Por confirmar'],
        g: 'Visita con fecha y hora',
        r: 'La visita es opcional.',
        u: () => {
          const p = pubDe();
          return p && [buscador()?.id, 'ficha-' + p.id, '[data-a=visita]'];
        },
        n: () => Object.values(estado.visitas).filter((v) => v.estado === 'pedida').length,
      },
      {
        l: 'due',
        t: 'Confirma la visita',
        q: 'La acepta desde Solicitudes y el inquilino lo ve en su app.',
        e: ['Por confirmar', 'Confirmada'],
        g: 'Estado de la visita',
        r: 'La conversación queda registrada en la app.',
        u: () => {
          const v = primero(Object.values(estado.visitas).filter((x) => x.estado === 'pedida'));
          return v && [estado.inmuebles[v.inm].dueno, 'solicitudes', '[data-a=visok]'];
        },
        n: () => Object.values(estado.visitas).filter((v) => v.estado === 'pedida').length,
      },
      {
        l: 'inq',
        t: 'Envía la solicitud',
        q: 'Indica modalidad, plazo, personas y se presenta en pocas líneas.',
        e: ['Sin solicitud', 'En evaluación'],
        g: 'Solicitud y primer mensaje',
        r: 'Solo una solicitud abierta por persona y unidad.',
        u: () => {
          const p = pubDe();
          return p && [buscador()?.id, 'ficha-' + p.id, '.caja [data-a=solicitar]'];
        },
        n: () => Object.values(estado.solicitudes).filter((s) => s.estado === 'enviada').length,
      },
      {
        l: 'due',
        t: 'Compara y decide',
        q: 'Ve reputación, ingreso e historial de pago. Acepta o rechaza.',
        e: ['En evaluación', 'Aprobada'],
        g: 'Respuesta de la solicitud',
        r: 'El orden por reputación orienta; la decisión es del propietario.',
        u: () => {
          const s = primero(Object.values(estado.solicitudes).filter((x) => x.estado === 'enviada'));
          return s && [estado.inmuebles[s.inm].dueno, 'solicitudes', '[data-a=aprobar]'];
        },
        n: () => Object.values(estado.solicitudes).filter((s) => s.estado === 'enviada').length,
      },
    ],
  },
  {
    id: 'contrato',
    t: 'Contrato y firmas',
    i: 'file-text',
    d: 'La solicitud aceptada se convierte en un contrato que firman ambas partes.',
    pasos: [
      {
        l: 'adm',
        auto: 1,
        t: 'Genera el contrato',
        q: 'El sistema toma los datos de la ficha y de la solicitud y arma las cláusulas.',
        e: ['Publicado', 'Reservado'],
        g: 'Contrato con precio, plazo y garantía congelados',
        r: 'La unidad deja de recibir solicitudes.',
        u: () => [unAdmin(), 'contratos', 'tbody tr'],
        n: () => contratosQue((c) => c.estado === 'firma').length,
      },
      {
        l: 'inq',
        t: 'Lee y firma',
        q: 'Abre el contrato completo y firma con su nombre.',
        e: ['Sin firma', 'Firma del inquilino'],
        g: 'Fecha de firma',
        r: 'En la demo la firma es simulada; la real necesita un proveedor autorizado.',
        u: () => deCon(primero(contratosQue((c) => c.estado === 'firma' && !c.firmaInq)), 'inq', '[data-a=firmar]'),
        n: () => contratosQue((c) => c.estado === 'firma' && !c.firmaInq).length,
      },
      {
        l: 'due',
        t: 'Firma',
        q: 'Revisa la firma del inquilino y agrega la suya.',
        e: ['Por firmar', 'Entrega e inventario'],
        g: 'Segunda firma e historial',
        r: 'No importa quién firme primero: hacen falta las dos.',
        u: () => deCon(primero(contratosQue((c) => c.estado === 'firma' && !c.firmaDue && c.firmaInq)), 'dueno', '[data-a=firmar]'),
        n: () => contratosQue((c) => c.estado === 'firma' && c.firmaInq && !c.firmaDue).length,
      },
      {
        l: 'due',
        t: 'Cancela si no sigue',
        q: 'Antes de entregar llaves, cualquiera de las partes puede desistir indicando el motivo.',
        e: ['Reservado', 'Publicado'],
        g: 'Motivo en el historial',
        r: 'Si la garantía ya se pagó, se devuelve completa.',
        u: () => deCon(primero(contratosQue((c) => ['firma', 'entrega'].includes(c.estado))), 'dueno', '[data-a=cancelarcontrato]'),
        n: () => contratosQue((c) => c.estado === 'cancelado').length,
      },
    ],
  },
  {
    id: 'entrega',
    t: 'Entrega e inventario',
    i: 'clipboard-check',
    d: 'Garantía, revisión objeto por objeto y entrega de llaves.',
    pasos: [
      {
        l: 'inq',
        t: 'Paga la garantía',
        q: 'La paga antes de recibir las llaves.',
        e: ['Garantía pendiente', 'Garantía pagada'],
        g: 'Pago de garantía en el historial',
        r: 'Sin garantía no se puede cerrar el acta de ingreso.',
        u: () => deCon(primero(contratosQue((c) => c.estado === 'entrega' && !c.garantiaPagada)), 'inq', '[data-a=garantia]'),
        n: () => contratosQue((c) => c.estado === 'entrega' && !c.garantiaPagada).length,
      },
      {
        l: 'inq',
        t: 'Revisa cada objeto',
        q: 'Marca el estado de cada mueble y equipo, con nota y foto si hace falta.',
        e: ['Sin revisar', 'Acta completa'],
        g: 'Estado, nota y foto por objeto',
        r: 'Si alguien cambia un objeto, las conformidades previas se anulan.',
        u: () => {
          const c = primero(contratosQue((x) => x.estado === 'entrega' && x.garantiaPagada && !x.actaIn?.inq));
          return deCon(c, 'inq', '.obj:not(.hecho) .seg', c && 'acta-' + c.id);
        },
        n: () => contratosQue((c) => c.estado === 'entrega' && c.garantiaPagada && !c.actaIn?.inq).length,
      },
      {
        l: 'due',
        t: 'Acepta el acta',
        q: 'Comprueba lo registrado por el inquilino y da su conformidad.',
        e: ['Una conformidad', 'Dos conformidades'],
        g: 'Conformidad con fecha',
        r: 'Ambas partes ven la misma acta.',
        u: () => {
          const c = primero(contratosQue((x) => x.estado === 'entrega'));
          return deCon(c, 'dueno', '.obj', c && 'acta-' + c.id);
        },
        n: () => contratosQue((c) => c.estado === 'entrega' && c.actaIn?.inq && !c.actaIn?.due).length,
      },
      {
        l: 'adm',
        auto: 1,
        t: 'Activa el alquiler',
        q: 'El sistema activa el contrato y empieza a generar los cobros mensuales.',
        e: ['Reservado', 'Alquilado'],
        g: 'Contrato activo y puntos por acta',
        r: 'El inquilino suma puntos por aceptar el acta.',
        u: () => [unAdmin(), 'panel', '.kpis'],
        n: () => contratosQue((c) => c.estado === 'activo').length,
      },
    ],
  },
  {
    id: 'cobro',
    t: 'Cobro mensual y facturas',
    i: 'wallet',
    d: 'Un pago, una liquidación y dos facturas distintas.',
    pasos: [
      {
        l: 'adm',
        auto: 1,
        t: 'Genera el cobro',
        q: 'Doce días antes de cada mes, el sistema crea el cobro con alquiler, expensas, servicio y seguro.',
        e: ['Al día', 'Por vencer'],
        g: 'Cobro del mes',
        r: 'Vence cuatro días después de iniciar el mes de contrato.',
        u: () => {
          const x = primero(cobrosQue((y) => y.estado === 'pendiente' && y.atraso <= 0));
          return x && [x.contrato.inq, 'alquiler', '.deuda'];
        },
        n: () => cobrosQue((x) => x.estado === 'pendiente' && x.atraso <= 0).length,
      },
      {
        l: 'inq',
        t: 'Paga',
        q: 'Elige QR, tarjeta, transferencia o efectivo en un punto autorizado.',
        e: ['Por vencer', 'Pagado o por confirmar'],
        g: 'Canal, fecha y tarifa aplicada',
        r: 'QR y tarjeta se registran al instante. Los demás canales esperan confirmación.',
        u: () => {
          const x = primero(cobrosQue((y) => y.estado === 'pendiente'));
          return x && [x.contrato.inq, 'alquiler', '[data-a=pagar]'];
        },
        n: () => cobrosQue((x) => x.estado === 'pendiente').length,
      },
      {
        l: 'adm',
        t: 'Confirma el ingreso',
        q: 'Compara la transferencia o el efectivo con el banco y confirma. Si el dinero no llegó, lo rechaza con el motivo.',
        e: ['Por confirmar', 'Pagado'],
        g: 'Ingreso confirmado, con la fecha en que la persona avisó',
        r: 'Si el equipo demora en confirmar, el inquilino no pierde puntualidad.',
        u: () => [unAdmin(), 'cobranza', '[data-a=confirmar]'],
        n: () => cobrosQue((x) => x.estado === 'confirmar').length,
      },
      {
        l: 'adm',
        auto: 1,
        t: 'Liquida y factura el servicio',
        q: 'Descuenta comisión, canal, asistencia legal, seguro y fondo, y transfiere el neto. ALQUILER 360 factura solo su servicio.',
        e: ['Pagado', 'Liquidado'],
        g: 'Neto, cargos y factura de servicio',
        r: 'Lo ya pagado conserva la tarifa vigente ese día.',
        u: () => [unAdmin(), 'facturacion', '.quien'],
        n: () => cobrosQue((x) => x.estado === 'pagado').length,
      },
      {
        l: 'due',
        t: 'Factura el alquiler',
        q: 'Emite su factura al inquilino y registra el número.',
        e: ['Factura pendiente', 'Factura registrada'],
        g: 'Número de factura del alquiler',
        r: 'El propietario factura el alquiler completo, no el neto.',
        u: () => {
          const x = primero(cobrosQue((y) => y.estado === 'pagado' && !y.facAlq));
          return x && [x.contrato.dueno, 'cobros', '[data-a=facturar]'];
        },
        n: () => cobrosQue((x) => x.estado === 'pagado' && !x.facAlq).length,
      },
    ],
  },
  {
    id: 'mora',
    t: 'Mora y acuerdos',
    i: 'handshake',
    d: 'Cuatro etapas: primero el diálogo, lo legal al final.',
    pasos: [
      {
        l: 'adm',
        auto: 1,
        t: 'Avisa del atraso',
        q: 'Desde el primer día de atraso el cobro pasa a mora y se ve en Cobranza.',
        e: ['Por vencer', 'Aviso'],
        g: 'Días de atraso',
        r: 'Los primeros días de gracia no llevan recargo.',
        u: () => {
          const x = primero(enMora(1, 5));
          return x && [x.contrato.inq, 'alquiler', '.deuda'];
        },
        n: () => enMora(1, 5).length,
      },
      {
        l: 'adm',
        t: 'Conversa',
        q: 'El equipo llama o escribe para entender qué pasó y deja constancia.',
        e: ['Aviso', 'Diálogo'],
        g: 'Gestión con autor, fecha y mensaje',
        r: 'Después de la gracia corre un recargo diario con tope.',
        u: () => {
          const x = primero(enMora(6, 10));
          return [unAdmin(), 'cobranza', x ? `[data-a=gestion][data-id="${x.id}"]` : '.escalera'];
        },
        n: () => enMora(6, 10).length,
      },
      {
        l: 'inq',
        t: 'Propone un acuerdo',
        q: 'Divide la deuda en cuotas y explica su situación. También ve opciones más económicas.',
        e: ['Diálogo', 'Acuerdo propuesto'],
        g: 'Cuotas, primera fecha y mensaje',
        r: 'Puede proponerlo en cualquier etapa.',
        u: () => {
          const x = primero(cobrosQue((y) => y.estado === 'pendiente' && y.atraso > 0 && !y.acuerdo));
          return x && [x.contrato.inq, 'alquiler', '[data-a=acuerdo]'];
        },
        n: () => cobrosQue((x) => x.estado === 'pendiente' && x.atraso > 0 && !x.acuerdo).length,
      },
      {
        l: 'due',
        t: 'Responde',
        q: 'Acepta o rechaza. Si acepta, el recargo se detiene y se paga una cuota cada 15 días.',
        e: ['Acuerdo propuesto', 'Acuerdo vigente'],
        g: 'Respuesta y nueva fecha',
        r: 'La respuesta llega como mensaje al inquilino.',
        u: () => {
          const x = primero(cobrosQue((y) => y.acuerdo?.estado === 'propuesto'));
          return x && [x.contrato.dueno, 'cobros', '[data-a=acepta]'];
        },
        n: () => cobrosQue((x) => x.estado === 'pendiente' && x.acuerdo?.estado === 'propuesto').length,
      },
      {
        l: 'inq',
        t: 'Paga las cuotas',
        q: 'Paga una cuota por vez hasta completar el mes.',
        e: ['Acuerdo vigente', 'Pagado'],
        g: 'Monto abonado y cuotas pagadas',
        r: 'Si una cuota se atrasa, vuelve a correr el recargo.',
        u: () => {
          const x = primero(cobrosQue((y) => y.estado === 'pendiente' && y.acuerdo?.estado === 'aceptado'));
          return x && [x.contrato.inq, 'alquiler', '[data-a=pagar]'];
        },
        n: () => cobrosQue((x) => x.estado === 'pendiente' && x.acuerdo?.estado === 'aceptado').length,
      },
      {
        l: 'adm',
        t: 'Deriva a lo legal',
        q: 'Tras más de veinte días sin acuerdo, pasa a mediación y carta formal.',
        e: ['Acuerdo', 'Asistencia legal'],
        g: 'Historial completo de gestiones',
        r: 'El inquilino todavía puede pagar o proponer un acuerdo.',
        u: () => {
          const x = primero(enMora(21, 9999));
          return x && [unAdmin(), 'cobranza', `[data-a=gestion][data-id="${x.id}"]`];
        },
        n: () => enMora(21, 9999).length,
      },
    ],
  },
  {
    id: 'reparar',
    t: 'Mantenimiento',
    i: 'wrench',
    d: 'Un problema con foto, un responsable y un costo claro.',
    pasos: [
      {
        l: 'inq',
        t: 'Reporta el problema',
        q: 'Describe qué pasa, elige área y urgencia, y agrega una foto.',
        e: ['Sin reporte', 'Abierto'],
        g: 'Reporte con foto y urgencia',
        r: 'Las dos partes pueden reportar.',
        u: () => {
          const c = activoDe();
          return c && [c.inq, 'alquiler', '[data-a=ticket]'];
        },
        n: () => Object.values(estado.tickets).filter((t) => t.estado === 'abierto').length,
      },
      {
        l: 'due',
        t: 'Asigna un técnico',
        q: 'Indica quién va, cuánto se estima y quién paga.',
        e: ['Abierto', 'En proceso'],
        g: 'Técnico, costo y responsable',
        r: 'El desgaste normal es del propietario; el mal uso, del inquilino.',
        u: () => {
          const t = primero(Object.values(estado.tickets).filter((x) => x.estado === 'abierto'));
          return t && [estado.contratos[t.con].dueno, 'mantenimiento', '[data-a=atender]'];
        },
        n: () => Object.values(estado.tickets).filter((t) => t.estado === 'abierto').length,
      },
      {
        l: 'due',
        t: 'Cierra el reporte',
        q: 'Anota qué se hizo y el costo final.',
        e: ['En proceso', 'Resuelto'],
        g: 'Trabajo hecho y costo final',
        r: 'Administración ve todos los reportes y puede cerrar por el propietario.',
        u: () => {
          const t = primero(Object.values(estado.tickets).filter((x) => x.estado === 'proceso'));
          return t && [estado.contratos[t.con].dueno, 'mantenimiento', `[data-a=atender][data-id="${t.id}"]`];
        },
        n: () => Object.values(estado.tickets).filter((t) => t.estado === 'proceso').length,
      },
    ],
  },
  {
    id: 'encargo',
    t: 'Encargar a un gestor',
    i: 'handshake',
    d: 'El propietario delega el inmueble y acuerda cuánto gana el gestor.',
    pasos: [
      {
        l: 'due',
        t: 'Propone el encargo',
        q: 'Elige un gestor y ofrece un porcentaje por alquilar y otro por dejar listo el inmueble.',
        e: ['Sin gestor', 'Propuesta enviada'],
        g: 'Porcentajes y mensaje',
        r: 'Un inmueble tiene un solo gestor a la vez.',
        u: () => {
          const p = primero(inmueblesQue((x) => !x.gestor && !encargosQue((e) => e.inm === x.id && ['activo', 'propuesto'].includes(e.estado)).length));
          return p && [p.dueno, 'inmuebles', `[data-a=encargar][data-id="${p.id}"]`];
        },
      },
      {
        l: 'ges',
        t: 'Acepta el encargo',
        q: 'Revisa las condiciones con un ejemplo de lo que ganaría y responde.',
        e: ['Propuesta enviada', 'Encargo activo'],
        g: 'Fecha y respuesta',
        r: 'Desde ese momento atiende solicitudes, visitas y reservas.',
        u: () => {
          const e = primero(encargosQue((x) => x.estado === 'propuesto'));
          return e && [e.gestor, 'encargo-' + e.id, '[data-a=encargook]'];
        },
        n: () => encargosQue((e) => e.estado === 'propuesto').length,
      },
      {
        l: 'ges',
        t: 'Organiza su día',
        q: 'Ve quién entra, quién sale, qué falta preparar y cuánto tiene por cobrar.',
        e: ['Inicio del día', 'Tareas claras'],
        g: 'Nada',
        r: 'No firma contratos, no cambia precios y no elimina fichas.',
        u: () => {
          const e = primero(encargosQue((x) => x.estado === 'activo'));
          return e && [e.gestor, 'hoy', '.dos .panel'];
        },
        n: () => encargosQue((e) => e.estado === 'activo').length,
      },
      {
        l: 'adm',
        t: 'Paga las comisiones',
        q: 'Transfiere al gestor lo acumulado y lo registra.',
        e: ['Comisión pendiente', 'Comisión pagada'],
        g: 'Fecha de pago por concepto',
        r: 'La comisión nace cuando el alquiler ya se cobró, y se descuenta del neto del propietario.',
        u: () => [unAdmin(), 'pagos', '[data-a=pagargestor]'],
        n: () => Object.values(estado.comisiones).filter((c) => !c.pagada).length,
      },
    ],
  },
  {
    id: 'dias',
    t: 'Alquilar por días',
    i: 'calendar',
    d: 'Reserva, pago, entrada y salida de una estadía de una noche a tres meses.',
    pasos: [
      {
        l: 'inq',
        t: 'Pide las fechas',
        q: 'Elige entrada y salida, y ve el total con servicio y depósito.',
        e: ['Fechas libres', 'Reserva pedida'],
        g: 'Fechas, personas y precio',
        r: 'La semana completa usa su propio precio. No se pueden pedir noches ocupadas.',
        u: () => {
          const p = pubDe((x) => x.mods.includes('dia'));
          return p && [buscador()?.id, 'ficha-' + p.id, '[data-a=reservar]'];
        },
      },
      {
        l: 'ges',
        t: 'Acepta la reserva',
        q: 'Responde el gestor o, si no hay, el propietario.',
        e: ['Reserva pedida', 'Por pagar'],
        g: 'Respuesta y plazo de pago',
        r: 'Las fechas se guardan hasta el día siguiente. Sin pago, quedan libres.',
        u: () => {
          const e = primero(estadiasQue((x) => x.estado === 'pedida'));
          return enEstadia(e, e && anfitrion(e), 'aceptar');
        },
        n: () => estadiasQue((e) => e.estado === 'pedida').length,
      },
      {
        l: 'inq',
        t: 'Paga y confirma',
        q: 'Paga alquiler, servicio y depósito.',
        e: ['Por pagar', 'Confirmada'],
        g: 'Canal y fecha de pago',
        r: 'Cancela gratis hasta el plazo que muestra la ficha. Después se retienen las noches indicadas.',
        u: () => {
          const e = primero(estadiasQue((x) => x.estado === 'aceptada'));
          return enEstadia(e, e?.inq, 'pagar');
        },
        n: () => estadiasQue((e) => e.estado === 'aceptada').length,
      },
      {
        l: 'ges',
        t: 'Recibe al huésped',
        q: 'Entrega las llaves y registra la entrada.',
        e: ['Confirmada', 'En curso'],
        g: 'Entrada y comisión por alquilar',
        r: 'No se puede registrar si el inmueble todavía no está listo.',
        u: () => {
          const e = primero(estadiasQue((x) => x.estado === 'pagada'));
          return e && [anfitrion(e), 'estadia-' + e.id, '.paso'];
        },
        n: () => estadiasQue((e) => e.estado === 'pagada').length,
      },
      {
        l: 'ges',
        t: 'Registra la salida',
        q: 'Recibe las llaves y abre la preparación.',
        e: ['En curso', 'Terminada'],
        g: 'Salida e historial',
        r: 'El depósito se decide al revisar el inmueble.',
        u: () => {
          const e = primero(estadiasQue((x) => x.estado === 'encurso'));
          return enEstadia(e, e && anfitrion(e), 'salida');
        },
        n: () => estadiasQue((e) => e.estado === 'encurso').length,
      },
    ],
  },
  {
    id: 'preparar',
    t: 'Dejar listo el inmueble',
    i: 'sparkles',
    d: 'Limpieza, revisión e insumos antes del próximo alquiler, por días o por meses.',
    pasos: [
      {
        l: 'ges',
        t: 'Marca las tareas',
        q: 'Recorre la lista de limpieza, inventario, servicios y llaves, con fotos.',
        e: ['Por empezar', 'En proceso'],
        g: 'Tareas hechas y fotos',
        r: 'Sin gestor, la hace el propietario.',
        u: () => {
          const l = primero(preparacionesQue((x) => x.estado !== 'lista'));
          return l && [l.responsable, 'preparacion-' + l.id, '.tareas'];
        },
        n: () => preparacionesQue((l) => l.estado !== 'lista').length,
      },
      {
        l: 'ges',
        t: 'Repone y termina',
        q: 'Anota cuánto material higiénico hay, lo que compró y si hubo daños.',
        e: ['En proceso', 'Lista'],
        g: 'Existencias, compras y daños',
        r: 'Cada insumo debe llegar a su mínimo. Un daño necesita foto y explicación.',
        u: () => {
          const l = primero(preparacionesQue((x) => x.estado !== 'lista'));
          return l && [l.responsable, 'preparacion-' + l.id, 'form .pri'];
        },
      },
      {
        l: 'adm',
        t: 'Devuelve el depósito',
        q: 'Transfiere al huésped el depósito menos los daños.',
        e: ['Por devolver', 'Devuelto'],
        g: 'Fecha y monto devuelto',
        r: 'El gestor gana su porcentaje por preparar y recupera las compras.',
        u: () => [unAdmin(), 'pagos', 'section:nth-of-type(2)'],
        n: () => estadiasQue((e) => e.devolucion > 0 && !e.devueltoEn).length,
      },
    ],
  },
  {
    id: 'reputacion',
    t: 'Reputación y premios',
    i: 'award',
    d: 'Pagar a tiempo y cuidar el inmueble tiene beneficios.',
    pasos: [
      {
        l: 'adm',
        auto: 1,
        t: 'Calcula la nota',
        q: 'Combina pago puntual, cuidado, trato, antigüedad e identidad verificada.',
        e: ['Hechos registrados', 'Nota y nivel'],
        g: 'Nada extra: se recalcula siempre',
        r: 'No usa edad, origen ni familia.',
        u: () => [unAdmin(), 'ranking', '.rank article'],
        n: () => Object.values(estado.usuarios).filter((u) => u.rol === 'inquilino').length,
      },
      {
        l: 'inq',
        t: 'Consulta su nota',
        q: 'Ve de dónde sale cada punto y qué mejorar.',
        e: ['Nota y nivel', 'Perfil claro'],
        g: 'Nada',
        r: 'Sin historial se parte de 70 en pago puntual.',
        u: () => {
          const c = activoDe();
          return c && [c.inq, 'puntos', '.rep'];
        },
      },
      {
        l: 'inq',
        t: 'Canjea un premio',
        q: 'Usa sus puntos en descuentos o servicios.',
        e: ['Puntos disponibles', 'Premio canjeado'],
        g: 'Canje, puntos y aplicación',
        r: 'Los descuentos se aplican al próximo pago pendiente.',
        u: () => {
          const u = Object.values(estado.usuarios)
            .filter((x) => x.rol === 'inquilino')
            .map((x) => [x.id, reputacion(x.id).puntos])
            .sort((a, b) => b[1] - a[1])[0];
          return [u[0], 'puntos', '[data-a=canjear].pri'];
        },
        n: () => Object.keys(estado.canjes).length,
      },
      {
        l: 'due',
        t: 'La usa para decidir',
        q: 'Al recibir una solicitud ve la nota y el historial de pago.',
        e: ['Solicitud recibida', 'Decisión informada'],
        g: 'Nada',
        r: 'Solo la ve quien recibió la solicitud.',
        u: () => {
          const s = primero(Object.values(estado.solicitudes).filter((x) => x.estado === 'enviada'));
          return s && [estado.inmuebles[s.inm].dueno, 'solicitudes', '.rk'];
        },
      },
    ],
  },
  {
    id: 'compra',
    t: 'Opción a compra',
    i: 'landmark',
    d: 'Parte del alquiler se abona al precio acordado.',
    pasos: [
      {
        l: 'inq',
        t: 'Elige la modalidad',
        q: 'La ficha muestra precio, porcentaje que se abona y plazo.',
        e: ['Alquiler anual', 'Con opción a compra'],
        g: 'Precio, abono y plazo en el contrato',
        r: 'El precio queda fijo desde la firma.',
        u: () => {
          const p = pubDe((x) => x.mods.includes('opcion'));
          return p && [buscador()?.id, 'ficha-' + p.id, '.opc.panel'];
        },
        n: () => inmueblesQue((p) => p.estado === 'publicado' && p.mods.includes('opcion')).length,
      },
      {
        l: 'inq',
        t: 'Paga cada mes',
        q: 'Cada alquiler pagado suma un abono y baja el saldo.',
        e: ['Saldo inicial', 'Saldo menor'],
        g: 'Meses pagados y abono',
        r: 'Los meses en mora no abonan hasta pagarse.',
        u: () => {
          const c = activoDe((x) => x.modalidad === 'opcion');
          return deCon(c, 'inq', '.opc.panel');
        },
        n: () => contratosQue((c) => c.modalidad === 'opcion' && c.estado === 'activo').length,
      },
      {
        l: 'due',
        t: 'Sigue el avance',
        q: 'Ve cuánto se abonó y cuánto falta financiar.',
        e: ['En curso', 'Lista para ejercer'],
        g: 'Nada',
        r: 'Ejercer la opción y la escritura se hacen fuera de la demo, con abogado y notaría.',
        u: () => {
          const c = activoDe((x) => x.modalidad === 'opcion');
          return deCon(c, 'dueno', '.opc.panel');
        },
        n: () => contratosQue((c) => c.modalidad === 'opcion' && c.estado === 'activo').length,
      },
    ],
  },
  {
    id: 'salida',
    t: 'Renovación, salida y garantía',
    i: 'key-round',
    d: 'Se renueva el plazo o se compara el inventario y se devuelve la garantía.',
    pasos: [
      {
        l: 'inq',
        t: 'Renueva el plazo',
        q: 'Una parte propone cuántos meses agregar y la otra acepta o no.',
        e: ['Plazo por terminar', 'Plazo ampliado'],
        g: 'Meses agregados e historial',
        r: 'El alquiler se mantiene igual. El sistema avisa 60 días antes del fin.',
        u: () => {
          const c = activoDe((x) => !x.renovacion);
          return deCon(c, 'inq', '[data-a=renovar]');
        },
        n: () => contratosQue((c) => c.renovacion).length,
      },
      {
        l: 'inq',
        t: 'Avisa la salida',
        q: 'Cualquiera de las partes elige el día desde el contrato.',
        e: ['Activo', 'En salida'],
        g: 'Fecha de fin y acta nueva',
        r: 'Con 30 días de aviso se paga solo hasta la salida, por días. Quien avisó puede anularla si nadie aceptó el acta.',
        u: () => {
          const c = activoDe();
          return deCon(c, 'inq', '[data-a=salir]');
        },
        n: () => contratosQue((c) => c.estado === 'activo').length,
      },
      {
        l: 'inq',
        t: 'Revisa el inventario',
        q: 'Compara cada objeto con el acta de ingreso.',
        e: ['Acta vacía', 'Acta completa'],
        g: 'Estado de salida por objeto',
        r: 'Daño nuevo: 40% del valor. Faltante: 100%. También se descuentan alquileres sin pagar.',
        u: () => {
          const c = primero(contratosQue((x) => x.estado === 'salida' && !x.actaOut?.inq));
          return deCon(c, 'inq', '.obj .seg', c && 'acta-' + c.id);
        },
        n: () => contratosQue((c) => c.estado === 'salida' && !c.actaOut?.inq).length,
      },
      {
        l: 'due',
        t: 'Da su conformidad',
        q: 'Revisa daños y descuento propuesto. Si corrige algo, el inquilino vuelve a aceptar.',
        e: ['Una conformidad', 'Dos conformidades'],
        g: 'Conformidad y descuento',
        r: 'Si una parte no responde, Administración puede cerrar por mediación.',
        u: () => {
          const c = primero(contratosQue((x) => x.estado === 'salida' && x.actaOut?.inq));
          return deCon(c, 'dueno', '[data-a=conforme]', c && 'acta-' + c.id);
        },
        n: () => contratosQue((c) => c.estado === 'salida' && c.actaOut?.inq && !c.actaOut?.due).length,
      },
      {
        l: 'adm',
        auto: 1,
        t: 'Cierra y republica',
        q: 'El sistema cierra el contrato y vuelve a publicar la unidad. Con gestor, primero se prepara.',
        e: ['Alquilado', 'Publicado'],
        g: 'Liquidación e historial',
        r: 'La garantía se devuelve hasta 15 días después. El historial se conserva para la reputación.',
        u: () => {
          const c = primero(contratosQue((x) => x.estado === 'cerrado'));
          return c && [unAdmin(), 'contrato-' + c.id, '.paso'];
        },
        n: () => contratosQue((c) => c.estado === 'cerrado').length,
      },
    ],
  },
  {
    id: 'administrar',
    t: 'Administración diaria',
    i: 'chart-column',
    d: 'La rutina del equipo de ALQUILER 360.',
    pasos: [
      {
        l: 'adm',
        t: 'Mira la operación',
        q: 'Ve lo cobrado, la mora y las tareas por atender del día.',
        e: ['Inicio del día', 'Tareas claras'],
        g: 'Nada',
        r: 'Los datos se actualizan con cada acción de cualquier usuario.',
        u: () => [unAdmin(), 'panel', '.kpis'],
      },
      {
        l: 'adm',
        t: 'Verifica identidades',
        q: 'Revisa las identidades pendientes y las marca como verificadas.',
        e: ['Sin verificar', 'Verificada'],
        g: 'Marca de verificación',
        r: 'En la demo es simulada y vale el 10% de la nota.',
        u: () => [unAdmin(), 'ranking', '[data-a=verusuario]'],
        n: () => Object.values(estado.usuarios).filter((u) => !u.verif).length,
      },
      {
        l: 'adm',
        t: 'Ajusta tarifas',
        q: 'Cambia comisión, impuestos, recargo o puntos.',
        e: ['Tarifa vigente', 'Tarifa nueva'],
        g: 'Tarifas y reglas',
        r: 'Afecta a fichas y cobros pendientes, no a lo pagado.',
        u: () => [unAdmin(), 'tarifas', '.tarifas'],
      },
      {
        l: 'adm',
        t: 'Adelanta el tiempo',
        q: 'Solo en la demo: avanza días para probar vencimientos y mora.',
        e: ['Hoy', 'Otra fecha'],
        g: 'Días adelantados',
        r: 'Se vuelve a hoy con un botón.',
        u: () => [unAdmin(), 'panel', '[data-a=tiempo]'],
      },
      {
        l: 'due',
        t: 'Recibe su resumen',
        q: 'El propietario ve su neto, ocupación, mora y pendientes.',
        e: ['Operación al día', 'Propietario informado'],
        g: 'Nada',
        r: 'Solo ve sus propias unidades.',
        u: () => ['d2', 'resumen', '.kpis'],
      },
    ],
  },
];

export const FUNCIONES = {
  Inquilino: [
    'key-round',
    [
      ['Buscar con filtros y mapa', 'solicitar'],
      ['Ver el costo mensual completo', 'solicitar'],
      ['Pedir visita y enviar solicitud', 'solicitar'],
      ['Firmar el contrato', 'contrato'],
      ['Pagar garantía y revisar inventario', 'entrega'],
      ['Pagar por QR, tarjeta, transferencia o efectivo', 'cobro'],
      ['Proponer un acuerdo de pago', 'mora'],
      ['Reportar problemas con foto', 'reparar'],
      ['Ver su nota y canjear premios', 'reputacion'],
      ['Seguir su opción a compra', 'compra'],
      ['Reservar por días o semanas', 'dias'],
      ['Renovar o avisar la salida', 'salida'],
    ],
  ],
  Propietario: [
    'house',
    [
      ['Publicar y editar fichas', 'publicar'],
      ['Cargar el inventario', 'publicar'],
      ['Pausar o poner en mantenimiento', 'publicar'],
      ['Comparar y responder solicitudes', 'solicitar'],
      ['Firmar el contrato', 'contrato'],
      ['Aceptar actas de ingreso y salida', 'entrega'],
      ['Ver cobros, cargos y neto', 'cobro'],
      ['Registrar su factura de alquiler', 'cobro'],
      ['Responder acuerdos de pago', 'mora'],
      ['Asignar técnicos y cerrar reportes', 'reparar'],
      ['Calcular su neto antes de publicar', 'publicar'],
      ['Encargar un inmueble a un gestor', 'encargo'],
      ['Ofrecer por días y por meses', 'dias'],
    ],
  ],
  'Gestor de alquiler': [
    'briefcase',
    [
      ['Aceptar encargos con su comisión', 'encargo'],
      ['Ver su día: entradas y salidas', 'encargo'],
      ['Editar fichas e inventario', 'publicar'],
      ['Responder solicitudes y visitas', 'solicitar'],
      ['Aceptar reservas por días', 'dias'],
      ['Recibir y despedir huéspedes', 'dias'],
      ['Preparar con lista de tareas', 'preparar'],
      ['Reponer material higiénico', 'preparar'],
      ['Atender reportes y mora', 'reparar'],
      ['Seguir sus comisiones', 'encargo'],
    ],
  ],
  'ALQUILER 360': [
    'shield-check',
    [
      ['Aprobar u observar fichas', 'publicar'],
      ['Confirmar o rechazar pagos', 'cobro'],
      ['Mediar en la salida', 'salida'],
      ['Liquidar netos y facturar el servicio', 'cobro'],
      ['Gestionar la mora por etapas', 'mora'],
      ['Mediar en conversaciones', 'mora'],
      ['Supervisar contratos y mantenimiento', 'reparar'],
      ['Calcular el ranking de inquilinos', 'reputacion'],
      ['Verificar identidades', 'administrar'],
      ['Definir tarifas y reglas', 'administrar'],
      ['Devolver depósitos y garantías', 'preparar'],
      ['Pagar comisiones a gestores', 'encargo'],
      ['Ver interesados registrados', 'administrar'],
    ],
  ],
};
