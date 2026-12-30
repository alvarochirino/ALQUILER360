-- Gestor de alquiler, estadías por día o semana, preparación del inmueble, comisiones,
-- notificaciones y salida con preaviso de 30 días.

-- ============================================================ Gestor de alquiler
alter table usuarios drop constraint usuarios_rol_check;
alter table usuarios add constraint usuarios_rol_check check (rol in ('inquilino', 'propietario', 'gestor', 'admin'));

create table encargos (                                 -- un propietario confía un inmueble a un gestor
  id            text primary key,
  serie         bigint generated always as identity,
  inmueble_id   text not null references inmuebles on delete cascade,
  gestor_id     text not null references usuarios,
  comision      numeric(5,2) not null check (comision between 0 and 50),     -- % de cada alquiler o estadía cobrada
  preparacion   numeric(5,2) not null check (preparacion between 0 and 50),  -- % por dejar listo el inmueble
  mensaje       text not null default '',
  estado        text not null check (estado in ('propuesto', 'activo', 'rechazado', 'terminado')),
  fecha         date not null,
  fin           date
);
create unique index encargos_uno_vigente on encargos (inmueble_id) where estado in ('propuesto', 'activo');
create index encargos_gestor on encargos (gestor_id);

-- ============================================================ Estadías por día o semana
alter table inmuebles
  add column precio_dia      numeric(12,2),              -- solo con la modalidad "dia"
  add column precio_semana   numeric(12,2),              -- siete noches; null = siete veces el precio por noche
  add column deposito        numeric(12,2) not null default 0, -- se devuelve al salir, menos los daños
  add column capacidad       smallint not null default 2,
  add column hora_entrada    text not null default '15:00',
  add column hora_salida     text not null default '11:00';

create table estadias (
  id            text primary key,
  serie         bigint generated always as identity,
  inmueble_id   text not null references inmuebles,
  inquilino_id  text not null references usuarios,
  entrada       date not null,
  salida        date not null check (salida > entrada),
  personas      smallint not null check (personas > 0),
  mensaje       text not null default '',
  alquiler      numeric(12,2) not null,                 -- importes congelados al reservar
  servicio      numeric(12,2) not null,
  deposito      numeric(12,2) not null,
  tarifas       jsonb not null,
  estado        text not null check (estado in ('pedida', 'aceptada', 'confirmar', 'pagada', 'encurso', 'terminada', 'rechazada', 'cancelada')),
  vence         date,                                   -- hasta cuándo se guarda la fecha sin pagar
  canal         text not null default '',
  pagado        date,
  danos         numeric(12,2) not null default 0,       -- descontado del depósito
  devolucion    numeric(12,2),                          -- por devolver al inquilino
  devuelto_en   date,
  historial     jsonb not null default '[]',            -- [[fecha, texto]]
  fecha         date not null
);
create index estadias_inmueble on estadias (inmueble_id);
create index estadias_inquilino on estadias (inquilino_id);

-- ============================================================ Preparación entre un alquiler y el siguiente
create table insumos (                                  -- material higiénico y de limpieza de cada inmueble
  id            text not null,
  inmueble_id   text not null references inmuebles on delete cascade,
  orden         integer not null,
  nombre        text not null,
  stock         integer not null check (stock >= 0),
  minimo        integer not null check (minimo >= 0),   -- lo que debe haber para recibir a alguien
  primary key (inmueble_id, id)
);

create table preparaciones (
  id            text primary key,
  serie         bigint generated always as identity,
  inmueble_id   text not null references inmuebles on delete cascade,
  estadia_id    text references estadias,
  contrato_id   text references contratos,
  responsable_id text not null references usuarios,     -- gestor o, si no hay, propietario
  estado        text not null check (estado in ('pendiente', 'proceso', 'lista')),
  tareas        jsonb not null,                         -- [{ id, texto, hecha }]
  fotos         text[] not null default '{}',
  nota          text not null default '',
  base          numeric(12,2) not null default 0,       -- importe sobre el que se calcula el honorario
  honorario     numeric(12,2) not null default 0,
  gastos        numeric(12,2) not null default 0,       -- compras de insumos, se reembolsan
  fecha         date not null,
  terminada     date
);
create unique index preparaciones_una_abierta on preparaciones (inmueble_id) where estado <> 'lista';

create table comisiones (                               -- lo que gana el gestor
  id            text primary key,
  serie         bigint generated always as identity,
  gestor_id     text not null references usuarios,
  inmueble_id   text not null references inmuebles,
  origen        text not null,                          -- cobro, estadia, preparacion, gastos, ajuste
  origen_id     text not null,
  concepto      text not null,
  monto         numeric(12,2) not null,
  fecha         date not null,
  pagada        date,
  unique (origen, origen_id)
);
create index comisiones_gestor on comisiones (gestor_id);

-- ============================================================ Salida con preaviso y devoluciones
alter table contratos
  add column salida_aviso    date,                      -- cuándo se avisó
  add column cobro_hasta     date,                      -- último día que se cobra; el mes final va por días
  add column devuelto_en     date;                      -- cuándo se devolvió la garantía

-- ============================================================ Conversaciones de estadías y encargos
alter table mensajes drop constraint mensajes_check;
alter table mensajes
  add column estadia_id text references estadias on delete cascade,
  add column encargo_id text references encargos on delete cascade,
  add constraint mensajes_check check (num_nonnulls(solicitud_id, contrato_id, estadia_id, encargo_id) = 1);
create index mensajes_estadia on mensajes (estadia_id);
create index mensajes_encargo on mensajes (encargo_id);

-- ============================================================ Notificaciones
create table notificaciones (
  id            bigint generated always as identity primary key,
  usuario_id    text not null references usuarios on delete cascade,
  titulo        text not null,
  texto         text not null,
  ruta          text not null default '',               -- pantalla que abre, por ejemplo contrato-c1
  clave         text,                                   -- evita repetir un mismo recordatorio
  leida         boolean not null default false,
  enviada       boolean not null default false,         -- ya pasó por el envío a celulares
  creada        timestamptz not null default now(),
  unique (usuario_id, clave)
);
create index notificaciones_usuario on notificaciones (usuario_id, id desc);
create index notificaciones_por_enviar on notificaciones (id) where not enviada;

create table dispositivos (                             -- celulares que reciben avisos
  token         text primary key,                       -- ExponentPushToken[...]
  usuario_id    text not null references usuarios on delete cascade,
  sesion_hash   text references sesiones on delete cascade, -- al cerrar la sesión deja de recibir
  plataforma    text not null,
  creado        timestamptz not null default now()
);
create index dispositivos_usuario on dispositivos (usuario_id);

create table push_recibos (                             -- comprobantes por revisar, ver servicios/push.js
  id            text primary key,
  token         text not null,
  creado        timestamptz not null default now()
);

-- ============================================================ Tarifas acordadas en diciembre de 2026
-- Seguros, asistencia legal y fondo quedan en 0 hasta que el servicio exista; el recargo baja a 0,08% diario.
-- Solo cambia lo que todavía tiene el valor inicial.
update configuracion set tarifas = tarifas
  || case when (tarifas->>'legal')::numeric = 35 then '{"legal": 0}'::jsonb else '{}' end
  || case when (tarifas->>'fondo')::numeric = 2 then '{"fondo": 0}'::jsonb else '{}' end
  || case when (tarifas->>'seguroProp')::numeric = 1.2 then '{"seguroProp": 0}'::jsonb else '{}' end
  || case when (tarifas->>'seguroInq')::numeric = 0.9 then '{"seguroInq": 0}'::jsonb else '{}' end
  || case when (tarifas->>'moraDia')::numeric = 0.1 then '{"moraDia": 0.08}'::jsonb else '{}' end;
