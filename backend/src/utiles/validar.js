import { AREAS_TICKET, CANALES_PAGO, CONDICIONES, GESTIONES_MORA, HORAS_VISITA, MODALIDADES, PAGADORES, PATRON_FOTO, SERVICIOS, TARIFAS_BASE, TIPOS, URGENCIAS } from '@alquiler360/compartido/catalogos.js';
import { z } from 'zod';

z.config(z.locales.es());

// ---------- Piezas
const linea = (max) => z.string().trim().min(1).max(max);
const opcional = (max) => z.string().trim().max(max).default('');
const entero = (min, max) => z.coerce.number().int().min(min).max(max);
const monto = (max = 100_000_000) => z.coerce.number().min(0).max(max);
const fecha = z.iso.date();
const una = (lista) => z.enum(lista);
const claves = (objeto) => z.enum(Object.keys(objeto));
const foto = z.string().regex(PATRON_FOTO);
const fotoSubida = z.string().regex(/^\/api\/fotos\/[\w-]+$/);
const sinRepetir = (lista) => lista.transform((x) => [...new Set(x)]);
const correo = z.email().max(120).transform((x) => x.toLowerCase());
const clave = z.string().min(8).max(200);

const hora = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const MENSUALES = Object.keys(MODALIDADES).filter((m) => m !== 'dia');
const motivo = z.object({ motivo: linea(300) });
/** Límites de cada tarifa: porcentajes hasta 100, días hasta 60, montos y puntos hasta 100.000. */
const ENTERAS = { cancelDias: 60, cancelNoches: 30 };
const topeTarifa = (t) => (t === 'gracia' ? 60 : t.startsWith('gestor') ? 50 : ['legal', 'puntosPago', 'puntosActa'].includes(t) ? 100_000 : 100);

// ---------- Un esquema por acción
export const esquemas = {
  ingresar: z.object({ correo: z.string().trim().max(120), clave: z.string().max(200) }),
  registrarse: z.object({ nombre: linea(80), correo, clave, rol: una(['inquilino', 'propietario', 'gestor']), oficio: opcional(60), ingreso: monto().default(0) }),
  entrarComoPerfil: z.object({ id: linea(40) }),
  perfil: z.object({ nombre: linea(80), oficio: opcional(60), ingreso: monto().default(0) }),
  cambiarClave: z.object({ actual: z.string().max(200), nueva: clave }),

  ficha: z.object({
    titulo: linea(70),
    tipo: claves(TIPOS),
    zona: linea(40),
    dir: linea(90),
    desc: linea(700),
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
    canon: z.coerce.number().min(100).max(200_000),
    expensas: monto(200_000),
    garantia: entero(1, 3),
    minMeses: entero(1, 60),
    dorm: entero(0, 12),
    banos: entero(1, 12),
    m2: z.coerce.number().min(8).max(5000),
    parq: entero(0, 10),
    mods: sinRepetir(z.array(claves(MODALIDADES)).min(1)),
    opcion: z.object({ precio: monto(), abono: monto(100) }).optional(),
    precioDia: monto(50_000).nullish(),
    precioSemana: monto(300_000).nullish(),
    deposito: monto(50_000).default(0),
    capacidad: entero(1, 30).default(2),
    horaEntrada: hora.default('15:00'),
    horaSalida: hora.default('11:00'),
    amob: z.boolean(),
    mascotas: z.boolean(),
    serv: sinRepetir(z.array(claves(SERVICIOS))),
    cond: z.object(Object.fromEntries(Object.keys(CONDICIONES).map((c) => [c, entero(1, 5)]))),
    fotos: z.array(foto).min(1).max(12),
  }),
  estadoInmueble: z.object({ estado: una(['publicado', 'pausado', 'mantenimiento']) }),
  cancelacionInmueble: z.object({ dias: z.number().int().min(0).max(ENTERAS.cancelDias).nullable(), noches: z.number().int().min(0).max(ENTERAS.cancelNoches).nullable() }),
  observacion: z.object({ observacion: linea(300) }),
  objeto: z.object({ amb: linea(40), obj: linea(60), cant: entero(1, 500), estado: entero(0, 3), valor: monto() }),

  solicitud: z.object({ inmueble: linea(40), modalidad: una(MENSUALES), desde: fecha, meses: entero(1, 60), personas: entero(1, 15), mensaje: linea(500) }),
  visita: z.object({ inmueble: linea(40), fecha, hora: una(HORAS_VISITA) }),

  encargo: z.object({ inmueble: linea(40), gestor: linea(40), comision: monto(50), preparacion: monto(50), mensaje: opcional(400) }),
  porcentajes: z.object({ comision: monto(50), preparacion: monto(50) }),
  respuestaEncargo: z.object({ acepta: z.boolean() }),
  estadia: z.object({ inmueble: linea(40), entrada: fecha, salida: fecha, personas: entero(1, 30), mensaje: opcional(400) }),
  motivoEstadia: motivo,
  preparacion: z.object({ inmueble: linea(40) }),
  avancePreparacion: z.object({ tareas: z.record(z.string().max(40), z.boolean()).default({}), fotos: z.array(fotoSubida).max(12).optional(), nota: z.string().trim().max(400).optional() }),
  finPreparacion: z.object({ insumos: z.record(z.string().max(40), entero(0, 999)).default({}), gastos: monto(20_000).default(0), danos: monto(50_000).default(0), nota: opcional(400) }),
  insumos: z.object({ insumos: z.array(z.object({ id: z.string().max(40).optional(), nombre: linea(60), stock: entero(0, 999), minimo: entero(0, 999) })).max(30) }),
  salida: z.object({ fecha: fecha.optional() }),
  dispositivo: z.object({ token: z.string().regex(/^Expo(nent)?PushToken\[[\w-]{10,60}\]$/), plataforma: una(['android', 'ios']) }),

  cancelacion: motivo,
  mediacion: motivo,
  renovacion: z.object({ meses: entero(1, 36) }),
  respuestaRenovacion: z.object({ acepta: z.boolean() }),
  firma: z.object({ nombre: linea(80) }),
  acta: z.object({ objetos: z.record(z.string().max(40), z.object({ estado: entero(0, 4), nota: z.string().trim().max(200).optional(), foto: fotoSubida.optional() })).refine((x) => Object.keys(x).length > 0, 'elige al menos un objeto') }),

  pago: z.object({ canal: una(CANALES_PAGO) }),
  pagoRechazado: motivo,
  acuerdo: z.object({ cuotas: entero(1, 3), fecha, mensaje: opcional(400) }),
  respuestaAcuerdo: z.object({ acepta: z.boolean() }),
  gestion: z.object({ tipo: una(GESTIONES_MORA), mensaje: linea(500) }),
  factura: z.object({ numero: linea(20) }),

  ticket: z.object({ contrato: linea(40), titulo: linea(70), detalle: linea(500), area: una(AREAS_TICKET), urgencia: una(URGENCIAS), fotos: z.array(fotoSubida).max(4).default([]) }),
  asignar: z.object({ tecnico: linea(60), costo: monto(), paga: una(PAGADORES) }),
  resolver: z.object({ costo: monto(), nota: linea(300) }),

  mensaje: z.object({ texto: linea(600) }),
  interesado: z.object({
    nombre: linea(80),
    contacto: linea(100),
    perfil: una(['inquilino', 'propietario', 'gestor', 'inmobiliaria', 'otro']),
    zona: opcional(80),
    msg: opcional(600),
    acepta: z.literal(true),
  }),
  tarifas: z.object(Object.fromEntries(Object.keys(TARIFAS_BASE).map((t) => [t, ENTERAS[t] ? entero(0, ENTERAS[t]) : monto(topeTarifa(t))]))),
  tiempo: z.object({ dias: entero(0, 365) }),
  prueba: z.object({ resultado: una(['ok', 'mal']), nota: opcional(500) }),
};
