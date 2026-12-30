-- Completa los procesos que quedaban sin salida: cancelar, renovar, anular la salida,
-- pagar en cuotas, rechazar pagos, retirar solicitudes y liquidar la garantía con deudas.

-- Contratos: se pueden cancelar antes de entregar llaves
alter table contratos drop constraint contratos_estado_check;
alter table contratos add constraint contratos_estado_check check (estado in ('firma', 'entrega', 'activo', 'salida', 'cerrado', 'cancelado'));
drop index contratos_uno_vigente;
create unique index contratos_uno_vigente on contratos (inmueble_id) where estado not in ('cerrado', 'cancelado');

alter table contratos
  add column salida_por        text references usuarios,   -- quién inició la salida (puede anularla)
  add column renovacion_meses  smallint check (renovacion_meses between 1 and 36), -- renovación propuesta, sin responder
  add column renovacion_por    text references usuarios,   -- quién la propuso; responde la otra parte
  add column liquidacion       jsonb;                      -- detalle del cierre: daños, deuda, adelantos y devolución

-- Solicitudes: el inquilino las puede retirar
alter table solicitudes drop constraint solicitudes_estado_check;
alter table solicitudes add constraint solicitudes_estado_check check (estado in ('enviada', 'aprobada', 'rechazada', 'cancelada'));

-- Cobros: pagos parciales (cuotas de un acuerdo o garantía aplicada)
alter table cobros
  add column abonado          numeric(12,2) not null default 0 check (abonado >= 0),          -- ya recibido a cuenta
  add column recargo_abonado  numeric(12,2) not null default 0 check (recargo_abonado >= 0);  -- recargos cobrados en cuotas anteriores
alter table cobro_acuerdos add column pagadas smallint not null default 0;                    -- cuotas ya pagadas

-- Una misma hora de visita no se da a dos personas. Si ya había repetidas queda la confirmada o la más antigua.
update visitas set estado = 'cancelada' where id in (
  select id from (
    select id, row_number() over (partition by inmueble_id, fecha, hora order by (estado = 'confirmada') desc, serie) as orden
    from visitas where estado in ('pedida', 'confirmada')
  ) as repetidas where orden > 1
);
create unique index visitas_hora_unica on visitas (inmueble_id, fecha, hora) where estado in ('pedida', 'confirmada');
