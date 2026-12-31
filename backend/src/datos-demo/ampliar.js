// Genera las unidades 13 a 50 y todo lo que ocurre alrededor de ellas: contratos, cobros, mora, tickets y mensajes
import { CONDICIONES, PREMIOS, TARIFAS_BASE } from '@alquiler360/compartido/catalogos.js';
import { sumaDias, sumaMeses } from '@alquiler360/compartido/fechas.js';
import { INV_BANO, INV_COCINA, INV_CUARTO, INV_DORM, INV_OFI, INV_SALA, inventarioDesde } from './inventarios.js';
import { DESCRIPCION, FILAS, FOTOS_PROPIAS, PERSONAS_D, PERSONAS_I, POSICION } from './unidades.js';

export function ampliarConUnidades(B, f) {
  const { usuarios, inmuebles, contratos, cobros, solicitudes, visitas, tickets, chats, canjes } = B;
  const SERV = {
    depto: ['aire', 'internet', 'ascensor', 'seguridad', 'piscina', 'generador', 'gas'],
    casa: ['patio', 'tanque', 'gas', 'churrasquera', 'aire', 'accesible', 'solar'],
    mono: ['aire', 'internet', 'lavanderia', 'seguridad', 'piscina'],
    cuarto: ['internet', 'lavanderia', 'patio'],
    oficina: ['aire', 'internet', 'ascensor', 'seguridad', 'accesible'],
    local: ['accesible', 'tanque', 'gas'],
  };
  const n2 = (n) => String(n).padStart(2, '0');
  PERSONAS_D.forEach((x, i) => {
    const [id, nombre] = x.split('|');
    usuarios[id] = { id, rol: 'propietario', nombre, verif: true, desde: f(-620 + i * 70) };
  });
  PERSONAS_I.forEach(([id, nombre, oficio, ingreso], i) => {
    usuarios[id] = {
      id,
      rol: 'inquilino',
      nombre,
      oficio,
      ingreso: +ingreso,
      verif: i % 6 !== 5,
      desde: f(i < 20 ? -560 + i * 17 : -40 + i),
      trato: 78 + ((i * 7) % 21),
      cuidado: 80 + ((i * 11) % 20),
    };
  });
  const actaDe0 = (p, dia, parcial) => {
    const l = p.inventario.length ? p.inventario : Object.keys(CONDICIONES).map((k) => ({ id: k, estado: Math.max(0, Math.min(2, 5 - p.cond[k])) }));
    return {
      fecha: f(dia),
      items: Object.fromEntries((parcial ? l.slice(0, Math.ceil(l.length / 2)) : l).map((o) => [o.id, { estado: o.estado, nota: '' }])),
      inq: !parcial,
      due: !parcial,
    };
  };
  FILAS.forEach(([id, tipo, zona, titulo, canon, expensas, dorm, banos, m2, parq, amob, masc, dueno, caso, inq], i) => {
    const c = 3 + ((i * 7) % 3);
    const com = ['oficina', 'local'].includes(tipo);
    const inte = com
      ? [`x${n2((i % 3) + 1)}-oficina`]
      : [`x${n2((i % 10) + 1)}-sala`, `x${n2(((i * 3) % 6) + 1)}-cocina`, `x${n2(((i * 7) % 10) + 1)}-dormitorio`, `p${n2(((i * 5) % 12) + 1)}-bano`];
    const p = (inmuebles[id] = {
      id,
      dueno,
      titulo,
      tipo,
      zona,
      dir: `${zona}, referencia aproximada`,
      lat: POSICION[id][0],
      lng: POSICION[id][1],
      canon: +canon,
      expensas: +expensas,
      garantia: +canon > 7000 ? 2 : 1,
      minMeses: tipo === 'cuarto' || tipo === 'mono' ? 3 : 6,
      mods: ['p21', 'p35'].includes(id) ? ['anual', 'opcion'] : i % 3 ? ['mes', 'anual'] : ['anual'],
      dorm: +dorm,
      banos: +banos,
      m2: +m2,
      parq: +parq,
      amob: amob === '1',
      mascotas: masc === '1',
      serv: SERV[tipo].filter((_, k) => (k * 3 + i) % 4 !== 1),
      cond: {
        estructura: Math.min(5, c + 1),
        pintura: caso === 'man' ? 2 : c,
        electrica: Math.min(5, c + (i % 2)),
        agua: caso === 'man' ? 2 : c,
        carpinteria: Math.min(5, c + ((i + 1) % 2)),
      },
      desc: `${titulo}. ${DESCRIPCION[tipo].join(' ')}`,
      nota: ['rev', 'obs'].includes(caso) ? 0 : +(7.6 + ((i * 5) % 19) / 10).toFixed(1),
      res: ['rev', 'obs'].includes(caso) ? 0 : 2 + ((i * 7) % 23),
      fotos: (FOTOS_PROPIAS[id]?.map((x) => (x.includes('-') ? x : `${id}-${x}`)) || [
        `${id}-fachada`,
        ...(tipo === 'local'
          ? [`x${n2((i % 2) + 1)}-local`, `p${n2((i % 12) + 1)}-bano`]
          : tipo === 'oficina'
            ? [...inte, `p${n2((i % 12) + 1)}-bano`]
            : inte),
      ]).map((x) => `img/${x}.jpg`),
      inventario:
        amob === '1' && id !== 'p46'
          ? inventarioDesde(
              tipo === 'oficina'
                ? INV_OFI
                : tipo === 'cuarto'
                  ? INV_CUARTO
                  : [tipo === 'mono' ? '' : INV_SALA, INV_COCINA, INV_DORM, i % 2 ? INV_BANO : ''].filter(Boolean).join(';'),
            )
          : [],
      estado: 'publicado',
      verificado: true,
      disponible: f((i % 5) * 6),
      hist: [],
      caso,
    });
    if (p.mods.includes('opcion')) p.opcion = { precio: Math.round((p.canon * 155) / 1000) * 1000, abono: 35, plazo: 48 };
    if (caso === 'rev') Object.assign(p, { estado: 'revision', verificado: false });
    if (caso === 'pau') p.estado = 'pausado';
    if (caso === 'man') Object.assign(p, { estado: 'mantenimiento', obs: 'Pintura y desagües en reparación.' });
    if (caso === 'obs') {
      p.fotos = p.fotos.slice(0, 2);
      Object.assign(p, { estado: 'observado', verificado: false, obs: 'Agrega al menos cuatro fotos e indica el estado del baño.' });
    }
    if (!inq) return;

    // Contrato según el caso. "atraso" fija cuándo venció el mes que se está cobrando
    const k = 'k' + id.slice(1);
    const ini = { m3: -7, m8: -12, m15: -19, m35: -39, acu: -21, ven: -1, conf: -6, tic: -11, opc: -14 }[caso] ?? -12;
    const prev = caso === 'opc' ? 16 : 3 + (i % 6);
    const pagaMes = !['m3', 'm8', 'm15', 'm35', 'acu', 'ven', 'conf'].includes(caso);
    const nuevo = ['f0', 'f1', 'e0', 'e1'].includes(caso);
    const cerrado = caso === 'pubc';
    const inicio = nuevo ? f(9) : cerrado ? sumaMeses(f(-40), -6) : sumaMeses(f(ini), -prev);
    const u = usuarios[inq].nombre;
    const dn = usuarios[dueno].nombre;
    const firm = nuevo ? f(-2) : sumaDias(inicio, -6);
    const ct = (contratos[k] = {
      id: k,
      inm: id,
      inq,
      dueno,
      modalidad: caso === 'opc' ? 'opcion' : p.mods[0],
      inicio,
      meses: caso === 'opc' ? 48 : 12,
      canon: p.canon,
      expensas: p.expensas,
      garantia: p.canon * p.garantia,
      garantiaPagada: !['f0', 'f1', 'e0'].includes(caso),
      personas: 1 + (i % 4),
      estado: nuevo ? (caso[0] === 'f' ? 'firma' : 'entrega') : 'activo',
      firmaInq: caso === 'f0' ? '' : firm,
      firmaDue: caso[0] === 'f' ? '' : firm,
      hist: [[sumaDias(firm, -2), 'Solicitud aceptada y contrato generado']],
    });
    if (ct.firmaInq) ct.hist.push([firm, `${u} firmó el contrato (simulado)`]);
    if (ct.firmaDue) ct.hist.push([firm, `${dn} firmó el contrato (simulado)`]);
    if (caso === 'opc') ct.opcion = { ...p.opcion };
    p.estado = nuevo ? 'reservado' : cerrado ? 'publicado' : 'alquilado';
    solicitudes['s' + k] = {
      id: 's' + k,
      inm: id,
      inq,
      modalidad: ct.modalidad,
      desde: ct.inicio,
      meses: ct.meses,
      personas: ct.personas,
      mensaje: 'Me interesa el inmueble y puedo presentar mis respaldos.',
      estado: 'aprobada',
      fecha: sumaDias(firm, -4),
    };
    if (caso === 'e0') ct.actaIn = { items: {}, inq: false, due: false };
    if (caso === 'e1') ct.actaIn = actaDe0(p, 0, true);
    if (nuevo) return;
    ct.actaIn = { ...actaDe0(p, 0), fecha: inicio };
    ct.hist.push([inicio, 'Llaves entregadas, contrato activo']);
    const total = cerrado ? 6 : pagaMes ? prev + 1 : prev;
    for (let n = 1; n <= total; n++) {
      const v = sumaDias(sumaMeses(inicio, n - 1), 4);
      cobros[`${k}-${n}`] = {
        id: `${k}-${n}`,
        con: k,
        estado: 'pagado',
        pagado: sumaDias(v, n === 2 && i % 4 === 0 ? 6 : -(i % 3)),
        canal: ['qr', 'transferencia', 'tarjeta', 'efectivo'][(i + n) % 4],
        t: { ...TARIFAS_BASE },
        facServ: true,
        facAlq: n === total && i % 2 ? '' : String(1000 + i * 20 + n),
        liquidado: true,
      };
    }
    const act = `${k}-${prev + 1}`;
    const G = (l) => l.map(([d, t]) => [f(d), t]);
    if (caso === 'conf') cobros[act] = { id: act, con: k, estado: 'confirmar', canal: 'transferencia', aviso: f(-1), facAlq: '' };
    if (caso === 'm8') {
      cobros[act] = {
        id: act,
        con: k,
        estado: 'pendiente',
        gestion: G([
          [-4, 'Recordatorio, por Equipo ALQUILER 360'],
          [-1, 'Llamada, por Equipo ALQUILER 360'],
        ]),
      };
      chats[k] = { id: k, msgs: [['a1', f(-1), `Hola ${u.split(' ')[0]}, ¿te ayudamos con un plan para el alquiler pendiente?`]] };
    }
    if (caso === 'm15') {
      cobros[act] = {
        id: act,
        con: k,
        estado: 'pendiente',
        gestion: G([
          [-9, 'Recordatorio, por Equipo ALQUILER 360'],
          [-4, 'Propuesta de acuerdo, por Equipo ALQUILER 360'],
        ]),
        acuerdo: { cuotas: 3, fecha: f(6), msg: 'Bajaron mis ventas. Puedo pagar en tres partes.', estado: 'propuesto' },
      };
      chats[k] = {
        id: k,
        msgs: [
          ['a1', f(-4), 'Podemos dividir la deuda en cuotas. ¿Qué fecha te conviene?'],
          [inq, f(-2), 'Propongo pagar en tres partes desde la próxima semana.'],
        ],
      };
    }
    if (caso === 'acu') {
      cobros[act] = {
        id: act,
        con: k,
        estado: 'pendiente',
        gestion: G([[-10, 'Propuesta de acuerdo, por Equipo ALQUILER 360']]),
        acuerdo: { cuotas: 2, fecha: f(5), msg: 'Cobro mi obra a fin de semana.', estado: 'aceptado' },
        nuevaFecha: f(5),
      };
      chats[k] = {
        id: k,
        msgs: [
          [inq, f(-5), '¿Puedo pagar en dos partes?'],
          [dueno, f(-4), 'Acuerdo aceptado: 2 cuotas.'],
        ],
      };
    }
    if (caso === 'm35') {
      cobros[act] = {
        id: act,
        con: k,
        estado: 'pendiente',
        gestion: G([
          [-31, 'Recordatorio, por Equipo ALQUILER 360'],
          [-25, 'Llamada, por Equipo ALQUILER 360'],
          [-15, 'Opciones más económicas, por Equipo ALQUILER 360'],
          [-3, 'Derivar a asistencia legal, por Equipo ALQUILER 360'],
        ]),
      };
      chats[k] = {
        id: k,
        msgs: [
          ['a1', f(-15), 'Te enviamos tres opciones más económicas para revisar.'],
          ['a1', f(-3), 'El caso pasó a mediación. Todavía puedes proponer un acuerdo.'],
        ],
      };
    }
    if (cerrado) {
      const o = p.inventario[2];
      const items = Object.fromEntries(p.inventario.map((x) => [x.id, { estado: x.estado, nota: '' }]));
      if (i % 2) items[o.id] = { estado: 3, nota: 'Rayado y con una pata floja.' };
      const des = i % 2 ? o.valor * o.cant * 0.4 : 0;
      const fin = sumaDias(sumaMeses(inicio, 6), -1);
      Object.assign(ct, { estado: 'cerrado', fin, actaOut: { fecha: fin, items, inq: true, due: true }, devuelto: ct.garantia - des, devueltoEn: i % 2 ? null : sumaDias(fin, 5) });
      ct.hist.push([fin, 'Contrato cerrado y garantía liquidada']);
    }
    if (caso === 'sal0' || caso === 'sal1') {
      const a = caso === 'sal1' ? { ...actaDe0(p, -1), due: false } : { items: {}, inq: false, due: false };
      if (caso === 'sal1') a.items.pintura = { estado: 3, nota: 'Mancha de humedad en la sala.' };
      Object.assign(ct, { estado: 'salida', fin: f(-1), salidaPor: inq, actaOut: a });
      ct.hist.push([f(-1), 'Salida iniciada por ' + u]);
    }
  });

  const S1 = (id, inm, inq, estado, d, mensaje, meses = 12) => {
    solicitudes[id] = {
      id,
      inm,
      inq,
      modalidad: inmuebles[inm].mods[0],
      desde: f(12),
      meses,
      personas: 1 + (meses % 3),
      mensaje,
      estado,
      fecha: f(d),
    };
    chats[id] = { id, msgs: [[inq, f(d), mensaje]] };
  };
  S1('s10', 'p14', 'u25', 'enviada', -1, 'Trabajo a tres cuadras y busco algo para todo el año.');
  S1('s11', 'p14', 'u26', 'enviada', -2, 'Vivo sola, sin mascotas. ¿Incluye el parqueo?');
  S1('s12', 'p19', 'u27', 'enviada', 0, 'Trabajo en casa y necesito buena conexión.');
  S1('s13', 'p47', 'u28', 'enviada', -3, 'Busco una casa sin gradas para mí y mi hermana.', 6);
  S1('s14', 'p22', 'u29', 'rechazada', -8, 'Me gustaría conocer la casa este fin de semana.');
  S1('s15', 'p34', 'u30', 'enviada', -1, 'Me mudo por trabajo en enero.');
  S1('s16', 'p31', 'u16', 'rechazada', -20, 'Quisiera volver a la misma habitación.', 6);
  [
    ['v10', 'p14', 'u25', 1, '11:00', 'confirmada'],
    ['v11', 'p19', 'u27', 2, '17:00', 'pedida'],
    ['v12', 'p47', 'u28', 3, '09:00', 'pedida'],
    ['v13', 'p34', 'u30', 1, '15:00', 'confirmada'],
    ['v14', 'p28', 'u29', 4, '18:30', 'pedida'],
  ].forEach(([id, inm, inq, d, hora, estado]) => {
    visitas[id] = { id, inm, inq, fecha: f(d), hora, estado };
  });
  const T1 = (id, con, titulo, detalle, area, urg, estado, costo, paga, d, h) => {
    const u = usuarios[contratos[con].inq].nombre;
    tickets[id] = {
      id,
      con,
      titulo,
      detalle,
      area,
      urg,
      estado,
      costo,
      paga,
      fecha: f(d),
      fotos: [],
      hist: [[f(d), 'Reportado por ' + u], ...h.map(([x, t]) => [f(x), t])],
    };
  };
  T1(
    't3',
    'k18',
    'No hay agua en toda la casa',
    'La bomba del tanque dejó de funcionar esta mañana.',
    'Plomería',
    'alta',
    'abierto',
    0,
    'propietario',
    0,
    [],
  );
  T1(
    't4',
    'k15',
    'Enchufe con chispa en la sala de reuniones',
    'Saltó al conectar un equipo. Dejamos de usarlo.',
    'Electricidad',
    'alta',
    'proceso',
    260,
    'propietario',
    -2,
    [[-1, 'Técnico electricista asignado, costo estimado Bs 260']],
  );
  T1('t5', 'k13', 'Cambio de cerradura', 'La llave se traba al abrir.', 'Cerrajería', 'media', 'resuelto', 220, 'propietario', -18, [
    [-16, 'Cerrajero asignado, costo estimado Bs 200'],
    [-15, 'Resuelto: se cambió el cilindro.'],
  ]);
  T1(
    't6',
    'k30',
    'Silla del escritorio rota',
    'Se quebró el respaldo por el uso.',
    'Equipos del inventario',
    'baja',
    'resuelto',
    210,
    'inquilino',
    -25,
    [
      [-22, 'Reposición acordada con la inquilina'],
      [-20, 'Resuelto: se repuso la silla.'],
    ],
  );
  T1(
    't7',
    'k21',
    'Filtración en el techo del lavadero',
    'Gotea cuando llueve fuerte.',
    'Techos y filtraciones',
    'media',
    'proceso',
    650,
    'fondo de mantenimiento',
    -5,
    [[-3, 'Cuadrilla asignada, costo estimado Bs 650']],
  );
  chats.k18 = { id: 'k18', msgs: [['u8', f(0), 'Buen día, nos quedamos sin agua. ¿Pueden enviar a alguien hoy?']] };
  chats.k40 = { id: 'k40', msgs: [['u22', f(-1), 'Hola, ya terminé de embalar. ¿Cuándo revisamos el inventario?']] };
  canjes.k1 = { id: 'k1', inq: 'u10', premio: 'r2', nombre: PREMIOS[1].nombre, puntos: 600, fecha: f(-9), usado: false };
}
