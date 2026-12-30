// Catálogos y valores iniciales del sistema. Un solo lugar para backend y frontend.

/** Tarifas y reglas iniciales. Administración las cambia en la pantalla "Tarifas". */
export const TARIFAS_BASE = {
  // Cargos al propietario
  comision: 7, // % del alquiler
  canal: 0.5, // % del alquiler
  legal: 0, // Bs al mes; se cobra cuando el servicio exista
  fondo: 0, // % del alquiler; opcional
  seguroProp: 0, // % del alquiler; 0 hasta tener contrato con una aseguradora
  // Cargos al inquilino
  servicio: 2.5, // % del alquiler
  seguroInq: 0, // % del alquiler; 0 hasta tener contrato con una aseguradora
  // Impuestos del propietario (estimación)
  iva: 13,
  it: 3,
  rciva: 13,
  // Política de mora
  gracia: 5, // días sin recargo
  moraDia: 0.08, // % diario; cerca de 2,4% al mes
  moraTope: 10, // % máximo del alquiler
  // Valores que se proponen al encargar un inmueble a un gestor; cada encargo puede acordar otros
  gestorComision: 10, // % de cada alquiler cobrado
  gestorPreparacion: 8, // % por dejarlo listo
  // Cancelación de reservas por días; cada inmueble puede tener la suya
  cancelDias: 3, // hasta cuántos días antes se cancela gratis
  cancelNoches: 1, // noches que se retienen después
  // Puntos del inquilino
  puntosPago: 100,
  puntosActa: 50,
};

/** Premios que el inquilino canjea con sus puntos. */
export const PREMIOS = [
  { id: 'r1', nombre: '10% menos en el cargo de servicio', puntos: 300, detalle: 'Se aplica al siguiente cobro.' },
  { id: 'r2', nombre: 'Revisión preventiva de aire acondicionado', puntos: 600, detalle: 'Una visita técnica sin costo.' },
  { id: 'r3', nombre: 'Media garantía en tu próximo alquiler', puntos: 1200, detalle: 'Sujeto a aceptación del propietario.' },
  { id: 'r4', nombre: 'Un mes sin cargo de servicio', puntos: 1500, detalle: 'Se aplica al siguiente cobro.' },
];
/** Parte del cargo de servicio que descuenta cada premio en el siguiente cobro. */
export const DESCUENTO_PREMIO = { r1: 0.1, r4: 1 };

export const SERVICIOS = {
  aire: 'Aire acondicionado',
  internet: 'Internet',
  piscina: 'Piscina',
  churrasquera: 'Churrasquera',
  lavanderia: 'Lavandería',
  seguridad: 'Seguridad 24 h',
  tanque: 'Tanque de agua',
  generador: 'Generador eléctrico',
  solar: 'Paneles solares',
  gas: 'Gas domiciliario',
  patio: 'Patio o jardín',
  ascensor: 'Ascensor',
  accesible: 'Acceso sin gradas',
};

export const MODALIDADES = { dia: 'Por días o semanas', mes: 'Por meses', anual: 'Anual', opcion: 'Con opción a compra' };

export const TIPOS = {
  depto: 'Departamento',
  casa: 'Casa',
  mono: 'Monoambiente',
  cuarto: 'Habitación',
  oficina: 'Oficina',
  local: 'Local comercial',
};
export const esComercial = (inmueble) => ['oficina', 'local'].includes(inmueble.tipo);

/** Estado de un objeto del inventario: la posición en la lista es el valor guardado. */
export const ESTADOS_OBJ = ['Nuevo', 'Bueno', 'Usado', 'Con daño'];
/** En un acta se agrega "Falta" (valor 4). */
export const ESTADO_CON_DANO = 3;
export const ESTADO_FALTA = 4;

/** Partes del inmueble que se califican de 1 a 5. */
export const CONDICIONES = {
  estructura: 'Estructura y techo',
  pintura: 'Pintura',
  electrica: 'Instalación eléctrica',
  agua: 'Agua y desagües',
  carpinteria: 'Puertas y ventanas',
};

/** Un contrato terminado ya no ocupa el inmueble. */
export const contratoVigente = (contrato) => !['cerrado', 'cancelado'].includes(contrato.estado);

export const ROLES = ['inquilino', 'propietario', 'gestor', 'admin'];
export const NOMBRE_ROL = { inquilino: 'Inquilino', propietario: 'Propietario', gestor: 'Gestor de alquiler', admin: 'Administración' };

/** Qué se revisa para volver a habilitar un inmueble. */
export const TAREAS_PREPARACION = [
  { id: 'limpieza', texto: 'Limpieza general y ventilación' },
  { id: 'bano', texto: 'Baños limpios y desinfectados' },
  { id: 'cocina', texto: 'Cocina, vajilla y refrigerador limpios' },
  { id: 'ropa', texto: 'Ropa de cama y toallas limpias' },
  { id: 'insumos', texto: 'Material higiénico repuesto' },
  { id: 'inventario', texto: 'Inventario completo y sin daños nuevos' },
  { id: 'servicios', texto: 'Luz, agua, gas, aire e internet funcionan' },
  { id: 'llaves', texto: 'Llaves o accesos listos para entregar' },
];
/** Insumos con los que empieza un inmueble por días: [nombre, mínimo]. */
export const INSUMOS_BASE = [
  ['Papel higiénico (rollos)', 4],
  ['Jabón de tocador', 2],
  ['Champú (sobres)', 4],
  ['Bolsas de basura', 5],
  ['Detergente de vajilla', 1],
  ['Papel toalla (rollos)', 1],
];
export const AREAS_TICKET = ['Plomería', 'Electricidad', 'Climatización', 'Techos y filtraciones', 'Cerrajería', 'Equipos del inventario', 'Otro'];
export const URGENCIAS = ['alta', 'media', 'baja'];
export const PAGADORES = ['propietario', 'inquilino', 'fondo de mantenimiento'];
export const HORAS_VISITA = ['09:00', '11:00', '15:00', '17:00', '18:30'];
export const GESTIONES_MORA = ['Recordatorio', 'Llamada', 'Propuesta de acuerdo', 'Opciones más económicas', 'Derivar a asistencia legal'];
/** Los canales inmediatos se registran al instante; los otros esperan confirmación de Administración. */
export const CANALES_PAGO = ['qr', 'transferencia', 'tarjeta', 'efectivo'];
export const CANALES_INMEDIATOS = ['qr', 'tarjeta'];
/** Canal con el que quedan los cobros cubiertos por la garantía al cerrar. No lo elige nadie. */
export const CANAL_GARANTIA = 'garantia';

/** Fotos admitidas: las incluidas en frontend/public/img o las subidas a la base de datos. */
export const PATRON_FOTO = /^(img\/[\w-]+\.jpg|\/api\/fotos\/[\w-]+)$/;
/** Versión liviana para tarjetas y miniaturas (npm run fotos la crea). Las que suben los usuarios ya vienen reducidas. */
export const fotoLiviana = (foto) => String(foto || '').replace(/^img\//, 'img/mini/');
/** Las fotos incluidas son de muestra: se avisa en la ficha. */
export const esFotoDeMuestra = (foto) => String(foto || '').startsWith('img/');
