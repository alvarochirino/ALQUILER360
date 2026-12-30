// Texto y color de cada estado: [texto, color]. Color: ok, esp (en espera), mal, neu. Los usan la web y la app.
export const ESTADOS_INMUEBLE = {
  publicado: ['Publicado', 'ok'],
  revision: ['En revisión', 'esp'],
  alquilado: ['Alquilado', 'neu'],
  reservado: ['Reservado', 'esp'],
  pausado: ['Pausado', 'neu'],
  observado: ['Con observaciones', 'mal'],
  mantenimiento: ['En mantenimiento', 'esp'],
};

export const ESTADOS_CONTRATO = {
  firma: ['Por firmar', 'esp'],
  entrega: ['Entrega e inventario', 'esp'],
  activo: ['Activo', 'ok'],
  salida: ['En salida', 'esp'],
  cerrado: ['Cerrado', 'neu'],
  cancelado: ['Cancelado', 'neu'],
};

export const ESTADOS_SOLICITUD = { enviada: ['En evaluación', 'esp'], aprobada: ['Aprobada', 'ok'], rechazada: ['No aceptada', 'neu'], cancelada: ['Retirada', 'neu'] };

export const ESTADOS_VISITA = { pedida: ['Por confirmar', 'esp'], confirmada: ['Confirmada', 'ok'], cancelada: ['Cancelada', 'neu'] };

export const ESTADOS_TICKET = { abierto: ['Abierto', 'mal'], proceso: ['En proceso', 'esp'], resuelto: ['Resuelto', 'ok'] };

export const ESTADOS_ENCARGO = { propuesto: ['Por responder', 'esp'], activo: ['Activo', 'ok'], rechazado: ['No aceptado', 'neu'], terminado: ['Terminado', 'neu'] };

export const ESTADOS_ESTADIA = {
  pedida: ['Por responder', 'esp'],
  aceptada: ['Por pagar', 'esp'],
  confirmar: ['Pago por confirmar', 'esp'],
  pagada: ['Confirmada', 'ok'],
  encurso: ['En curso', 'ok'],
  terminada: ['Terminada', 'neu'],
  rechazada: ['No aceptada', 'neu'],
  cancelada: ['Cancelada', 'neu'],
};

export const ESTADOS_PREPARACION = { pendiente: ['Por empezar', 'mal'], proceso: ['En proceso', 'esp'], lista: ['Lista', 'ok'] };

export const estadoCobro = (x) =>
  x.estado === 'pagado'
    ? ['Pagado', 'ok']
    : x.estado === 'confirmar'
      ? ['Por confirmar', 'esp']
      : x.atraso > 0
        ? [`${x.atraso} ${x.atraso === 1 ? 'día' : 'días'} de atraso`, 'mal']
        : ['Por vencer', 'neu'];
