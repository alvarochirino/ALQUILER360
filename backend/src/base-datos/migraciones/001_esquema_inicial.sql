-- ALQUILER 360 · Esquema inicial (PostgreSQL)
-- Los importes están en bolivianos (Bs). Las fechas son de calendario, hora de Bolivia.

-- ============================================================ Personas y acceso
create table usuarios (
  id            text primary key,
  serie         bigint generated always as identity,    -- orden de creación
  rol           text not null check (rol in ('inquilino', 'propietario', 'admin')),
  nombre        text not null,
  correo        text,
  clave_hash    text,                                   -- scrypt; null = no puede entrar con clave
  oficio        text not null default '',
  ingreso       numeric(12,2),                          -- ingreso mensual declarado (inquilinos)
  verificado    boolean not null default false,         -- identidad verificada por Administración
  desde         date not null,
  trato         smallint check (trato between 0 and 100),
  cuidado       smallint check (cuidado between 0 and 100),
  es_demo       boolean not null default false          -- persona ficticia de la base de prueba
);
create unique index usuarios_correo_unico on usuarios (lower(correo));

create table sesiones (
  token_hash    text primary key,                       -- sha256 del token que viaja en la cookie
  usuario_id    text not null references usuarios on delete cascade,
  con_clave     boolean not null,                       -- false = perfil de prueba elegido sin clave
  expira        timestamptz not null
);
create index sesiones_usuario on sesiones (usuario_id);

-- ============================================================ Inmuebles
create table inmuebles (
  id                 text primary key,
  serie              bigint generated always as identity, -- orden de creación
  dueno_id           text not null references usuarios,
  titulo             text not null,
  tipo               text not null check (tipo in ('depto', 'casa', 'mono', 'cuarto', 'oficina', 'local')),
  zona               text not null,
  direccion          text not null,                     -- referencia aproximada, sin número de puerta
  lat                double precision not null,
  lng                double precision not null,
  canon              numeric(12,2) not null check (canon >= 0),
  expensas           numeric(12,2) not null default 0 check (expensas >= 0),
  garantia_meses     smallint not null check (garantia_meses between 1 and 3),
  min_meses          smallint not null check (min_meses between 1 and 60),
  modalidades        text[] not null,                   -- mes, anual, opcion
  opcion_precio      numeric(14,2),                     -- solo con opción a compra
  opcion_abono       numeric(5,2),                      -- % del alquiler que se abona al precio
  opcion_plazo       smallint,                          -- meses
  dormitorios        smallint not null,
  banos              smallint not null,
  m2                 numeric(8,2) not null,
  parqueos           smallint not null default 0,
  amoblado           boolean not null default false,
  mascotas           boolean not null default false,
  servicios          text[] not null default '{}',
  cond_estructura    smallint not null check (cond_estructura between 1 and 5),
  cond_pintura       smallint not null check (cond_pintura between 1 and 5),
  cond_electrica     smallint not null check (cond_electrica between 1 and 5),
  cond_agua          smallint not null check (cond_agua between 1 and 5),
  cond_carpinteria   smallint not null check (cond_carpinteria between 1 and 5),
  descripcion        text not null,
  calificacion       numeric(3,1) not null default 0,
  opiniones          integer not null default 0,
  estado             text not null check (estado in ('revision', 'observado', 'publicado', 'reservado', 'alquilado', 'pausado', 'mantenimiento')),
  verificado         boolean not null default false,
  observacion        text not null default '',          -- qué debe corregir el propietario
  disponible         date not null,
  caso_demo          text                               -- situación que representa en la base de prueba
);
create index inmuebles_dueno on inmuebles (dueno_id);
create index inmuebles_estado on inmuebles (estado);

create table inmueble_fotos (
  inmueble_id   text not null references inmuebles on delete cascade,
  orden         smallint not null,                      -- 0 = portada
  url           text not null,
  primary key (inmueble_id, orden)
);

create table inventario_objetos (
  inmueble_id   text not null references inmuebles on delete cascade,
  id            text not null,
  orden         integer not null,
  ambiente      text not null,
  objeto        text not null,
  cantidad      integer not null check (cantidad > 0),
  estado        smallint not null check (estado between 0 and 3), -- 0 nuevo, 1 bueno, 2 usado, 3 con daño
  valor         numeric(12,2) not null default 0,       -- valor de reposición por unidad
  primary key (inmueble_id, id)
);

-- ============================================================ Solicitudes y visitas
create table solicitudes (
  id            text primary key,
  serie         bigint generated always as identity,    -- orden de creación
  inmueble_id   text not null references inmuebles on delete cascade,
  inquilino_id  text not null references usuarios,
  modalidad     text not null check (modalidad in ('mes', 'anual', 'opcion')),
  desde         date not null,
  meses         smallint not null check (meses between 1 and 60),
  personas      smallint not null check (personas between 1 and 15),
  mensaje       text not null,
  estado        text not null check (estado in ('enviada', 'aprobada', 'rechazada')),
  fecha         date not null
);
create index solicitudes_inmueble on solicitudes (inmueble_id);
create index solicitudes_inquilino on solicitudes (inquilino_id);
create unique index solicitudes_una_abierta on solicitudes (inmueble_id, inquilino_id) where estado = 'enviada';

create table visitas (
  id            text primary key,
  serie         bigint generated always as identity,    -- orden de creación
  inmueble_id   text not null references inmuebles on delete cascade,
  inquilino_id  text not null references usuarios,
  fecha         date not null,
  hora          text not null,
  estado        text not null check (estado in ('pedida', 'confirmada', 'cancelada'))
);
create index visitas_inmueble on visitas (inmueble_id);
create index visitas_inquilino on visitas (inquilino_id);

-- ============================================================ Contratos y actas
create table contratos (
  id                 text primary key,
  serie              bigint generated always as identity, -- orden de creación
  inmueble_id        text not null references inmuebles,
  inquilino_id       text not null references usuarios,
  dueno_id           text not null references usuarios,
  modalidad          text not null check (modalidad in ('mes', 'anual', 'opcion')),
  inicio             date not null,
  meses              smallint not null,
  canon              numeric(12,2) not null,            -- precio congelado al aceptar la solicitud
  expensas           numeric(12,2) not null,
  garantia           numeric(12,2) not null,
  garantia_pagada    boolean not null default false,
  personas           smallint not null,
  opcion_precio      numeric(14,2),
  opcion_abono       numeric(5,2),
  opcion_plazo       smallint,
  estado             text not null check (estado in ('firma', 'entrega', 'activo', 'salida', 'cerrado')),
  firma_inquilino    date,
  firma_dueno        date,
  fin                date,                              -- fecha de salida; detiene los cobros nuevos
  devuelto           numeric(12,2)                      -- garantía devuelta al cerrar
);
create index contratos_inmueble on contratos (inmueble_id);
create index contratos_inquilino on contratos (inquilino_id);
create index contratos_dueno on contratos (dueno_id);
create unique index contratos_uno_vigente on contratos (inmueble_id) where estado <> 'cerrado';

create table contrato_historial (
  id            bigint generated always as identity primary key,
  contrato_id   text not null references contratos on delete cascade,
  fecha         date not null,
  texto         text not null
);
create index contrato_historial_contrato on contrato_historial (contrato_id);

create table actas (
  contrato_id        text not null references contratos on delete cascade,
  tipo               text not null check (tipo in ('ingreso', 'salida')),
  fecha              date,
  conforme_inquilino boolean not null default false,
  conforme_dueno     boolean not null default false,
  primary key (contrato_id, tipo)
);

create table acta_objetos (
  contrato_id   text not null,
  tipo          text not null,
  objeto_id     text not null,                          -- objeto del inventario o parte del inmueble
  estado        smallint not null check (estado between 0 and 4), -- 4 = falta
  nota          text not null default '',
  foto          text,
  primary key (contrato_id, tipo, objeto_id),
  foreign key (contrato_id, tipo) references actas on delete cascade
);

-- ============================================================ Cobros, acuerdos y mora
-- Los cobros se calculan mes a mes (compartido/cobros.js). Aquí se guarda solo lo ocurrido.
create table cobros (
  id                 text primary key,                  -- contrato + "-" + número de mes
  contrato_id        text not null references contratos on delete cascade,
  numero             smallint not null,
  estado             text not null default 'pendiente' check (estado in ('pendiente', 'confirmar', 'pagado')),
  canal              text not null default '',
  pagado             date,
  aviso              date,                              -- cuándo avisó el inquilino que pagó
  tarifas            jsonb,                             -- tarifas vigentes el día del pago
  factura_servicio   boolean not null default false,
  factura_alquiler   text not null default '',          -- número de factura del propietario
  liquidado          boolean not null default false,    -- neto transferido al propietario
  descuento          numeric(12,2) not null default 0,  -- por premios canjeados
  nueva_fecha        date,                              -- vencimiento pactado en un acuerdo
  unique (contrato_id, numero)
);

create table cobro_acuerdos (
  cobro_id      text primary key references cobros on delete cascade,
  cuotas        smallint not null check (cuotas between 1 and 4),
  fecha         date not null,
  mensaje       text not null default '',
  estado        text not null check (estado in ('propuesto', 'aceptado'))
);

create table cobro_gestiones (
  id            bigint generated always as identity primary key,
  cobro_id      text not null references cobros on delete cascade,
  fecha         date not null,
  texto         text not null
);
create index cobro_gestiones_cobro on cobro_gestiones (cobro_id);

-- ============================================================ Mantenimiento
create table tickets (
  id            text primary key,
  serie         bigint generated always as identity,    -- orden de creación
  contrato_id   text not null references contratos on delete cascade,
  titulo        text not null,
  detalle       text not null,
  area          text not null,
  urgencia      text not null check (urgencia in ('alta', 'media', 'baja')),
  estado        text not null check (estado in ('abierto', 'proceso', 'resuelto')),
  costo         numeric(12,2) not null default 0,
  paga          text not null,                          -- propietario, inquilino o fondo de mantenimiento
  fecha         date not null,
  fotos         text[] not null default '{}'
);
create index tickets_contrato on tickets (contrato_id);

create table ticket_historial (
  id            bigint generated always as identity primary key,
  ticket_id     text not null references tickets on delete cascade,
  fecha         date not null,
  texto         text not null
);
create index ticket_historial_ticket on ticket_historial (ticket_id);

-- ============================================================ Mensajes y premios
create table mensajes (
  id              bigint generated always as identity primary key,
  solicitud_id    text references solicitudes on delete cascade,
  contrato_id     text references contratos on delete cascade,
  autor_id        text not null references usuarios,
  fecha           date not null,
  texto           text not null,
  check (num_nonnulls(solicitud_id, contrato_id) = 1)   -- cada mensaje va en una solicitud o en un contrato
);
create index mensajes_solicitud on mensajes (solicitud_id);
create index mensajes_contrato on mensajes (contrato_id);

create table canjes (
  id            text primary key,
  serie         bigint generated always as identity,    -- orden de creación
  inquilino_id  text not null references usuarios,
  premio_id     text not null,
  nombre        text not null,
  puntos        integer not null,
  fecha         date not null,
  usado         boolean not null default false          -- ya se aplicó a un cobro
);
create index canjes_inquilino on canjes (inquilino_id);

-- ============================================================ Configuración y captación
create table configuracion (
  id            smallint primary key default 1 check (id = 1), -- una sola fila
  ancla         date not null,                          -- fecha con la que se cargó la base de prueba
  dias          integer not null default 0,             -- días adelantados en la demo
  tarifas       jsonb not null                          -- ver TARIFAS_BASE en compartido/catalogos.js
);

create table interesados (
  id            bigint generated always as identity primary key,
  nombre        text not null,
  contacto      text not null,
  perfil        text not null,
  zona          text not null default '',
  mensaje       text not null default '',
  fecha         date not null,
  acepto        timestamptz not null default now()      -- cuándo autorizó que lo contacten
);

create table pruebas (                                  -- resultados de la "Guía de pruebas" de la demo
  id            text primary key,
  resultado     text not null check (resultado in ('ok', 'mal')),
  nota          text not null default '',
  fecha         date not null
);

create table fotos (                                    -- fotos subidas desde la app
  id            text primary key,
  usuario_id    text references usuarios on delete set null,
  contenido     bytea not null,
  creada        timestamptz not null default now()
);

-- Número que sube con cada cambio: las pantallas abiertas lo consultan para actualizarse
create sequence cambios_seq;
