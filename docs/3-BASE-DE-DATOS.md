# Base de datos

PostgreSQL, 30 tablas, más una que recuerda qué migraciones se aplicaron. La web y la app usan esta misma base. Importes en bolivianos y fechas en hora de Bolivia. El esquema está en `backend/src/base-datos/migraciones`: `001_esquema_inicial.sql` crea las tablas, `002_cierre_de_procesos.sql` agrega cancelación, renovación, cuotas y liquidación, `003_gestor_y_estadias.sql` agrega gestores, reservas por días, preparación, comisiones y notificaciones, y `004_cancelacion_por_inmueble.sql` permite una política de cancelación propia.

## Cómo se relacionan

```mermaid
erDiagram
  usuarios ||--o{ inmuebles : "es dueño de"
  inmuebles ||--o{ inmueble_fotos : tiene
  inmuebles ||--o{ inventario_objetos : tiene
  usuarios ||--o{ solicitudes : envía
  inmuebles ||--o{ solicitudes : recibe
  inmuebles ||--o{ visitas : recibe
  inmuebles ||--o{ contratos : "se alquila con"
  usuarios ||--o{ contratos : "firma como inquilino"
  contratos ||--o{ actas : "ingreso y salida"
  actas ||--o{ acta_objetos : revisa
  contratos ||--o{ cobros : genera
  cobros ||--o| cobro_acuerdos : "puede tener"
  cobros ||--o{ cobro_gestiones : registra
  contratos ||--o{ tickets : reporta
  tickets ||--o{ ticket_historial : registra
  solicitudes ||--o{ mensajes : conversa
  contratos ||--o{ mensajes : conversa
  usuarios ||--o{ canjes : canjea
  inmuebles ||--o{ encargos : "se confía en"
  usuarios ||--o{ encargos : "atiende como gestor"
  inmuebles ||--o{ estadias : "se reserva en"
  usuarios ||--o{ estadias : reserva
  inmuebles ||--o{ insumos : tiene
  inmuebles ||--o{ preparaciones : "se prepara en"
  estadias ||--o| preparaciones : origina
  usuarios ||--o{ comisiones : gana
  estadias ||--o{ mensajes : conversa
  encargos ||--o{ mensajes : conversa
  usuarios ||--o{ notificaciones : recibe
  usuarios ||--o{ dispositivos : usa
```

## Tres cosas que conviene saber

1. **Los cobros futuros no se guardan.** Se calculan mes a mes con `compartido/cobros.js`. La tabla `cobros` guarda solo lo ocurrido: pagos, avisos, acuerdos y gestiones. Lo pagado conserva la tarifa de ese día.
2. **La base impide errores graves por sí misma**: dos contratos vigentes para el mismo inmueble, dos solicitudes abiertas de la misma persona, dos visitas a la misma hora, dos encargos o dos preparaciones a la vez, estados que no existen.
3. **Las claves no se guardan**, solo su cifrado irreversible (scrypt).

## Cómo cambiar la base

1. Crea un archivo nuevo en la misma carpeta, por ejemplo `005_agregar_telefono.sql`, con `alter table usuarios add column telefono text;`.
2. Reinicia el servidor: se aplica solo, una vez.
3. Agrega el dato en `backend/src/repositorios`, valídalo en `backend/src/utiles/validar.js` y muéstralo en `frontend/src/pantallas` y, si hace falta, en `movil/src`.

No edites un archivo de migración que ya se aplicó en Railway.

## Datos ficticios

50 unidades, 43 usuarios, 23 contratos, 141 cobros registrados, 29 solicitudes, 6 visitas, 7 reportes, 7 reservas por días, 5 encargos y 2 preparaciones. Las fechas se acomodan al día en que se carga la base, para que siempre haya cobros al día y en mora.

- Se cargan solos la primera vez si `DATOS_DEMO=true`.
- En tu computadora, `npm run bd:reiniciar` borra la base local y la vuelve a cargar.

## Tablas

### usuarios

Personas y su perfil.

| Columna | Tipo | Notas |
|---|---|---|
| id | text | clave |
| serie | bigint | orden de creación |
| rol | text | inquilino, propietario, gestor, admin |
| nombre | text |  |
| correo | text |  |
| clave_hash | text | scrypt; null = no puede entrar con clave |
| oficio | text |  |
| ingreso | numeric(12,2) | ingreso mensual declarado (inquilinos) |
| verificado | boolean | identidad verificada por Administración |
| desde | date |  |
| trato | smallint |  |
| cuidado | smallint |  |
| es_demo | boolean | persona ficticia de la base de prueba |

### sesiones

Quién tiene la sesión abierta.

| Columna | Tipo | Notas |
|---|---|---|
| token_hash | text | clave; sha256 del token de la web o de la app |
| usuario_id | text | → usuarios |
| con_clave | boolean | false = perfil de prueba elegido sin clave |
| expira | timestamptz |  |

### inmuebles

Fichas de los inmuebles.

| Columna | Tipo | Notas |
|---|---|---|
| id | text | clave |
| serie | bigint | orden de creación |
| dueno_id | text | → usuarios |
| titulo | text |  |
| tipo | text | depto, casa, mono, cuarto, oficina, local |
| zona | text |  |
| direccion | text | referencia aproximada, sin número de puerta |
| lat | double precision |  |
| lng | double precision |  |
| canon | numeric(12,2) |  |
| expensas | numeric(12,2) |  |
| garantia_meses | smallint |  |
| min_meses | smallint |  |
| modalidades | text[] | dia, mes, anual, opcion |
| precio_dia | numeric(12,2) | por noche |
| precio_semana | numeric(12,2) | siete noches; null = siete veces el precio por noche |
| deposito | numeric(12,2) | se devuelve al salir, menos los daños |
| capacidad | smallint | personas por estadía |
| cancel_dias | smallint | días antes de la entrada para cancelar gratis; null = el valor general |
| cancel_noches | smallint | noches que se retienen después; null = el valor general |
| hora_entrada, hora_salida | text |  |
| opcion_precio | numeric(14,2) | solo con opción a compra |
| opcion_abono | numeric(5,2) | % del alquiler que se abona al precio |
| opcion_plazo | smallint | meses |
| dormitorios | smallint |  |
| banos | smallint |  |
| m2 | numeric(8,2) |  |
| parqueos | smallint |  |
| amoblado | boolean |  |
| mascotas | boolean |  |
| servicios | text[] |  |
| cond_estructura | smallint |  |
| cond_pintura | smallint |  |
| cond_electrica | smallint |  |
| cond_agua | smallint |  |
| cond_carpinteria | smallint |  |
| descripcion | text |  |
| calificacion | numeric(3,1) |  |
| opiniones | integer |  |
| estado | text | revision, observado, publicado, reservado, alquilado, pausado, mantenimiento |
| verificado | boolean |  |
| observacion | text | qué debe corregir el propietario |
| disponible | date |  |
| caso_demo | text | situación que representa en la base de prueba |

### inmueble_fotos

Fotos de cada ficha, en orden.

| Columna | Tipo | Notas |
|---|---|---|
| inmueble_id | text | → inmuebles |
| orden | smallint | 0 = portada |
| url | text |  |

### inventario_objetos

Muebles y equipos, con estado y valor de reposición.

| Columna | Tipo | Notas |
|---|---|---|
| inmueble_id | text | → inmuebles |
| id | text |  |
| orden | integer |  |
| ambiente | text |  |
| objeto | text |  |
| cantidad | integer |  |
| estado | smallint | 0 nuevo, 1 bueno, 2 usado, 3 con daño |
| valor | numeric(12,2) | valor de reposición por unidad |

### solicitudes

Pedidos de alquiler.

| Columna | Tipo | Notas |
|---|---|---|
| id | text | clave |
| serie | bigint | orden de creación |
| inmueble_id | text | → inmuebles |
| inquilino_id | text | → usuarios |
| modalidad | text | mes, anual, opcion |
| desde | date |  |
| meses | smallint |  |
| personas | smallint |  |
| mensaje | text |  |
| estado | text | enviada, aprobada, rechazada, cancelada |
| fecha | date |  |

### visitas

Pedidos de visita.

| Columna | Tipo | Notas |
|---|---|---|
| id | text | clave |
| serie | bigint | orden de creación |
| inmueble_id | text | → inmuebles |
| inquilino_id | text | → usuarios |
| fecha | date |  |
| hora | text |  |
| estado | text | pedida, confirmada, cancelada |

### contratos

Contratos, con el precio congelado.

| Columna | Tipo | Notas |
|---|---|---|
| id | text | clave |
| serie | bigint | orden de creación |
| inmueble_id | text | → inmuebles |
| inquilino_id | text | → usuarios |
| dueno_id | text | → usuarios |
| modalidad | text | mes, anual, opcion |
| inicio | date |  |
| meses | smallint |  |
| canon | numeric(12,2) | precio congelado al aceptar la solicitud |
| expensas | numeric(12,2) |  |
| garantia | numeric(12,2) |  |
| garantia_pagada | boolean |  |
| personas | smallint |  |
| opcion_precio | numeric(14,2) |  |
| opcion_abono | numeric(5,2) |  |
| opcion_plazo | smallint |  |
| estado | text | firma, entrega, activo, salida, cerrado, cancelado |
| firma_inquilino | date |  |
| firma_dueno | date |  |
| fin | date | fecha de salida; detiene los cobros nuevos |
| devuelto | numeric(12,2) | garantía devuelta al cerrar o cancelar |
| salida_por | text | → usuarios; quién inició la salida |
| renovacion_meses | smallint | renovación propuesta, sin responder |
| renovacion_por | text | → usuarios; quién la propuso |
| liquidacion | jsonb | detalle del cierre: daños, deuda, adelantos, devolución |
| salida_aviso | date | cuándo se avisó la salida |
| cobro_hasta | date | último día que se cobra |
| devuelto_en | date | cuándo se devolvió la garantía |

### contrato_historial

Qué pasó en cada contrato y cuándo.

| Columna | Tipo | Notas |
|---|---|---|
| id | bigint | clave |
| contrato_id | text | → contratos |
| fecha | date |  |
| texto | text |  |

### actas

Acta de ingreso y de salida de cada contrato.

| Columna | Tipo | Notas |
|---|---|---|
| contrato_id | text | → contratos |
| tipo | text | ingreso, salida |
| fecha | date |  |
| conforme_inquilino | boolean |  |
| conforme_dueno | boolean |  |

### acta_objetos

Estado de cada objeto en un acta.

| Columna | Tipo | Notas |
|---|---|---|
| contrato_id | text |  |
| tipo | text |  |
| objeto_id | text | objeto del inventario o parte del inmueble |
| estado | smallint | 4 = falta |
| nota | text |  |
| foto | text |  |

### cobros

Pagos y avisos de pago por mes.

| Columna | Tipo | Notas |
|---|---|---|
| id | text | clave; contrato + "-" + número de mes |
| contrato_id | text | → contratos |
| numero | smallint |  |
| estado | text | pendiente, confirmar, pagado |
| canal | text |  |
| pagado | date |  |
| aviso | date | cuándo avisó el inquilino que pagó |
| tarifas | jsonb | tarifas vigentes el día del pago |
| factura_servicio | boolean |  |
| factura_alquiler | text | número de factura del propietario |
| liquidado | boolean | neto transferido al propietario |
| descuento | numeric(12,2) | por premios canjeados |
| nueva_fecha | date | vencimiento pactado en un acuerdo |
| abonado | numeric(12,2) | ya recibido a cuenta |
| recargo_abonado | numeric(12,2) | recargos cobrados en cuotas anteriores |

### cobro_acuerdos

Acuerdo de pago por atraso.

| Columna | Tipo | Notas |
|---|---|---|
| cobro_id | text | clave; → cobros |
| cuotas | smallint |  |
| fecha | date |  |
| mensaje | text |  |
| estado | text | propuesto, aceptado |
| pagadas | smallint | cuotas ya pagadas |

### cobro_gestiones

Contactos hechos por mora.

| Columna | Tipo | Notas |
|---|---|---|
| id | bigint | clave |
| cobro_id | text | → cobros |
| fecha | date |  |
| texto | text |  |

### tickets

Reportes de mantenimiento.

| Columna | Tipo | Notas |
|---|---|---|
| id | text | clave |
| serie | bigint | orden de creación |
| contrato_id | text | → contratos |
| titulo | text |  |
| detalle | text |  |
| area | text |  |
| urgencia | text | alta, media, baja |
| estado | text | abierto, proceso, resuelto |
| costo | numeric(12,2) |  |
| paga | text | propietario, inquilino o fondo de mantenimiento |
| fecha | date |  |
| fotos | text[] |  |

### ticket_historial

Avance de cada reporte.

| Columna | Tipo | Notas |
|---|---|---|
| id | bigint | clave |
| ticket_id | text | → tickets |
| fecha | date |  |
| texto | text |  |

### mensajes

Conversaciones de solicitudes, contratos, reservas y encargos. Cada mensaje pertenece a una sola.

| Columna | Tipo | Notas |
|---|---|---|
| id | bigint | clave |
| solicitud_id | text | → solicitudes |
| contrato_id | text | → contratos |
| estadia_id | text | → estadias |
| encargo_id | text | → encargos |
| autor_id | text | → usuarios |
| fecha | date |  |
| texto | text |  |

### canjes

Premios canjeados con puntos.

| Columna | Tipo | Notas |
|---|---|---|
| id | text | clave |
| serie | bigint | orden de creación |
| inquilino_id | text | → usuarios |
| premio_id | text |  |
| nombre | text |  |
| puntos | integer |  |
| fecha | date |  |
| usado | boolean | ya se aplicó a un cobro o se entregó |

### configuracion

Tarifas vigentes y fecha de la demo.

| Columna | Tipo | Notas |
|---|---|---|
| id | smallint | clave; una sola fila |
| ancla | date | fecha con la que se cargó la base de prueba |
| dias | integer | días adelantados en la demo |
| tarifas | jsonb | ver TARIFAS_BASE en compartido/catalogos.js |

### interesados

Personas reales que dejaron sus datos.

| Columna | Tipo | Notas |
|---|---|---|
| id | bigint | clave |
| nombre | text |  |
| contacto | text |  |
| perfil | text |  |
| zona | text |  |
| mensaje | text |  |
| fecha | date |  |
| acepto | timestamptz | cuándo autorizó que lo contacten |

### pruebas

Resultados de la guía de pruebas (solo demo).

| Columna | Tipo | Notas |
|---|---|---|
| id | text | clave |
| resultado | text | ok, mal |
| nota | text |  |
| fecha | date |  |

### fotos

Fotos subidas desde la web y la app.

| Columna | Tipo | Notas |
|---|---|---|
| id | text | clave |
| usuario_id | text | → usuarios |
| contenido | bytea |  |
| creada | timestamptz |  |

### encargos

Inmuebles confiados a un gestor.

| Columna | Tipo | Notas |
|---|---|---|
| id | text | clave |
| serie | bigint | orden de creación |
| inmueble_id | text | → inmuebles |
| gestor_id | text | → usuarios |
| comision | numeric(5,2) | % de cada alquiler o estadía cobrada |
| preparacion | numeric(5,2) | % por dejar listo el inmueble |
| mensaje | text |  |
| estado | text | propuesto, activo, rechazado, terminado |
| fecha | date |  |
| fin | date |  |

### estadias

Reservas por días o semanas.

| Columna | Tipo | Notas |
|---|---|---|
| id | text | clave |
| serie | bigint | orden de creación |
| inmueble_id | text | → inmuebles |
| inquilino_id | text | → usuarios |
| entrada | date |  |
| salida | date |  |
| personas | smallint |  |
| mensaje | text |  |
| alquiler | numeric(12,2) | importes congelados al reservar |
| servicio | numeric(12,2) |  |
| deposito | numeric(12,2) |  |
| tarifas | jsonb |  |
| estado | text | pedida, aceptada, confirmar, pagada, encurso, terminada, rechazada, cancelada |
| vence | date | hasta cuándo se guarda la fecha sin pagar |
| canal | text |  |
| pagado | date |  |
| danos | numeric(12,2) | descontado del depósito |
| devolucion | numeric(12,2) | por devolver al inquilino |
| devuelto_en | date |  |
| historial | jsonb | [[fecha, texto]] |
| fecha | date |  |

### insumos

Material de higiene y limpieza de cada inmueble.

| Columna | Tipo | Notas |
|---|---|---|
| id | text |  |
| inmueble_id | text | → inmuebles |
| orden | integer |  |
| nombre | text |  |
| stock | integer |  |
| minimo | integer | lo que debe haber para recibir a alguien |

### preparaciones

Trabajo entre un alquiler y el siguiente.

| Columna | Tipo | Notas |
|---|---|---|
| id | text | clave |
| serie | bigint | orden de creación |
| inmueble_id | text | → inmuebles |
| estadia_id | text | → estadias |
| contrato_id | text | → contratos |
| responsable_id | text | → usuarios; gestor o, si no hay, propietario |
| estado | text | pendiente, proceso, lista |
| tareas | jsonb | [{ id, texto, hecha }] |
| fotos | text[] |  |
| nota | text |  |
| base | numeric(12,2) | importe sobre el que se calcula el honorario |
| honorario | numeric(12,2) |  |
| gastos | numeric(12,2) | compras de insumos, se reembolsan |
| fecha | date |  |
| terminada | date |  |

### comisiones

Lo que gana cada gestor.

| Columna | Tipo | Notas |
|---|---|---|
| id | text | clave |
| serie | bigint | orden de creación |
| gestor_id | text | → usuarios |
| inmueble_id | text | → inmuebles |
| origen | text | cobro, estadia, preparacion, gastos, ajuste |
| origen_id | text |  |
| concepto | text |  |
| monto | numeric(12,2) |  |
| fecha | date |  |
| pagada | date |  |

### notificaciones

Avisos de cada persona.

| Columna | Tipo | Notas |
|---|---|---|
| id | bigint | clave |
| usuario_id | text | → usuarios |
| titulo | text |  |
| texto | text |  |
| ruta | text | pantalla que abre, por ejemplo contrato-c1 |
| clave | text | evita repetir un mismo recordatorio |
| leida | boolean |  |
| enviada | boolean | ya pasó por el envío a celulares |
| creada | timestamptz |  |

### dispositivos

Celulares que reciben notificaciones.

| Columna | Tipo | Notas |
|---|---|---|
| token | text | clave; ExponentPushToken[...] |
| usuario_id | text | → usuarios |
| sesion_hash | text | → sesiones; al cerrar la sesión deja de recibir |
| plataforma | text |  |
| creado | timestamptz |  |

### push_recibos

Comprobantes de envío por revisar.

| Columna | Tipo | Notas |
|---|---|---|
| id | text | clave |
| token | text |  |
| creado | timestamptz |  |
