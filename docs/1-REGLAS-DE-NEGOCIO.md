# Reglas de negocio

Los cálculos están en `compartido/` (los usan el servidor, la web y la app, así nunca difieren). Los pasos y permisos están en `backend/src/servicios/`. `npm test` comprueba estas reglas.

## Vida de un inmueble

`revisión → publicado → reservado → alquilado → publicado`

- Una ficha nueva entra **en revisión**. Administración la aprueba o la devuelve **observada**; al corregirla vuelve sola a revisión.
- El propietario puede **pausar** o poner **en mantenimiento** una ficha publicada.
- Al aceptar una solicitud queda **reservado**. Al entregar llaves, **alquilado**. Al cerrar el contrato vuelve a **publicado**; si tiene gestor o se alquila por días, antes pasa por **mantenimiento** hasta terminar su preparación.
- Cambiar el tipo, la ubicación o agregar fotos de una ficha aprobada la devuelve a **revisión**. El tipo y la ubicación no se pueden cambiar con un contrato en curso.
- Se puede **eliminar** una ficha en revisión, observada o pausada que nunca tuvo contratos.

## Solicitudes y visitas

- La fecha de inicio puede ser hasta 180 días después de que el inmueble esté disponible. El inquilino puede **retirar** la solicitud mientras no la respondan.
- Al entregar llaves, las demás solicitudes de ese inmueble se rechazan con un mensaje y sus visitas se cancelan.
- Cada persona tiene una sola visita vigente por inmueble, dentro de los próximos 60 días y en una hora libre. La cancela quien la pidió o el propietario.

## Alquiler por días o semanas (`estadias.js`)

Un inmueble puede ofrecerse por días, por meses o de las dos formas. Desde 90 noches corresponde un contrato por meses.

| Paso | Qué pasa |
|---|---|
| Pedida | El inquilino elige fechas libres. Todavía no paga |
| Aceptada | El propietario o su gestor acepta y las fechas se guardan **hasta el día siguiente** |
| Confirmada | Se pagó. Con transferencia o efectivo, Administración confirma primero |
| En curso | Se registró la entrada. Exige el inmueble listo y vacío |
| Terminada | Se registró la salida y se abre la **preparación** |

- **Precio:** semanas completas más noches sueltas; las sueltas nunca cuestan más que otra semana. Se suma 2,5% de servicio y el depósito, que se devuelve. El precio queda congelado al reservar.
- **Cancelar:** el valor general es devolver todo hasta 3 días antes y, después o si el huésped no llega, retener 1 noche. Administración cambia el general en **Tarifas**; el propietario o Administración pueden poner otro en la ficha de cada inmueble. Cada reserva conserva la política del día en que se hizo. Si cancela el propietario, el gestor o Administración, se devuelve todo.
- **Sin pago o sin respuesta** a tiempo, la reserva se cierra sola y libera las fechas.
- Se puede entrar el mismo día en que sale otra persona.

## Gestor de alquiler

Es quien ofrece y atiende un inmueble ajeno. El propietario le propone un **encargo** con dos porcentajes, y empieza cuando el gestor acepta.

| Gana | Valor general | Cuándo |
|---|---|---|
| Por alquilar | 10% | De cada alquiler mensual o estadía que se cobra |
| Por dejarlo listo | 8% | Del alquiler de la estadía, o de un mes si terminó un contrato, al completar la preparación |
| Reembolso de insumos | Lo que gastó | Al terminar la preparación |

- **Puede:** responder reservas, solicitudes y visitas, recibir y despedir huéspedes, preparar, reponer insumos, atender reportes, gestionar mora, revisar actas y corregir la ficha.
- **No puede:** firmar contratos, cambiar precios, aceptar acuerdos de pago, dar conformidad a un acta ni eliminar el inmueble. Eso es del propietario.
- **Los porcentajes se cambian** en tres lugares: Administración fija el valor general en **Tarifas** y puede cambiar el de cada encargo en **Gestores**; el propietario ajusta su propuesta mientras el gestor no la acepte. Un cambio vale solo para lo que se cobre desde ese momento y se avisa a las dos partes.
- La comisión se descuenta de lo que recibe el propietario. Administración transfiere al gestor y lo registra en **Pagos**.
- Cualquiera de los dos termina el encargo cuando quiera. Lo ya ganado se paga.

## Preparar el inmueble

1. Se abre sola al salir un huésped o cerrar un contrato con gestor o por días. También se puede abrir a mano.
2. La lista tiene ocho tareas: limpieza, baños, cocina, ropa, material higiénico, inventario, servicios y llaves (`TAREAS_PREPARACION`).
3. No se termina si falta una tarea o si un **insumo** está por debajo de su mínimo.
4. Los daños se descuentan del depósito, hasta su valor, con foto y explicación. El huésped la ve.
5. Al terminar, el inmueble vuelve a ofrecerse y queda anotado el depósito por devolver.

Mientras haya una preparación abierta no se puede registrar otra entrada.

## Vida de un contrato

| Etapa | Qué pasa | Para avanzar |
|---|---|---|
| Firma | Se genera al aceptar la solicitud, con el precio congelado | Firman las dos partes, en cualquier orden |
| Entrega | Se abre el acta de ingreso | Garantía pagada, inventario completo y conformidad de ambos |
| Activo | Corren los cobros mensuales | Una de las partes inicia la salida |
| Salida | Se fija la fecha, el último mes se cobra por días y se abre el acta de salida | Inventario completo y conformidad de ambos |
| Cerrado | Se liquida la garantía | |
| Cancelado | Alguien desistió antes de recibir las llaves | |

Si alguien cambia un objeto del acta, las conformidades anteriores se anulan.

- **Cancelar:** en firma o entrega, cualquiera de las partes o Administración. La garantía pagada se devuelve completa y el inmueble se libera.
- **Entrega tardía:** si las llaves se entregan después de la fecha pactada, el alquiler corre desde la entrega.
- **Renovar:** con el contrato activo, una parte propone meses y la otra responde. El precio no cambia. El sistema avisa 60 días antes del fin del plazo; si nadie hace nada, los cobros siguen mes a mes.
- **Anular la salida:** solo quien la inició, mientras nadie haya aceptado el acta de salida.
- **Mediar la salida:** si una parte no responde, Administración puede cerrar, siempre que el acta esté completa y la otra parte la haya aceptado.

### Salida y preaviso (`salida.js`)

- El **inquilino** elige cualquier día dentro de los próximos 90. Si avisa con menos de 30 días, paga hasta completar esos 30, sin pasar del plazo pactado.
- El **propietario** respeta 30 días de aviso o el fin del plazo, lo que llegue primero. Solo se cobran los días ocupados.
- El último mes se cobra **por días**.

### Liquidación al cerrar

1. No se cierra mientras haya un pago por confirmar.
2. De la garantía se descuenta el 100% del valor de lo que falta y el 40% de lo que se dañó durante el alquiler.
3. Con lo que queda se pagan los alquileres pendientes. El último mes se cobra solo hasta el día que corresponde según el preaviso.
4. Se devuelve el resto de la garantía más los meses o días pagados que no se usaron, hasta 15 días después de la salida. Administración registra la devolución.
5. Si la garantía no alcanza, el saldo queda anotado como **por cobrar**.

## Costos de un alquiler (`costos.js`)

| Concepto | Valor inicial | Quién lo paga |
|---|---|---|
| Uso de plataforma | 7% | Propietario |
| Canal de cobro | 0,5% | Propietario |
| Asistencia legal | Bs 0 al mes | Propietario |
| Seguro del inmueble | 0% | Propietario |
| Fondo de mantenimiento | 0% | Propietario |
| Servicio de plataforma | 2,5% | Inquilino |
| Seguro del inquilino | 0% | Inquilino |
| IVA, IT y RC-IVA (estimación) | 13%, 3% y 13% sobre el 87% | Propietario |

Ejemplo, alquiler de Bs 4.000 y expensas de Bs 250: el inquilino paga **Bs 4.350**, el propietario recibe **Bs 3.700** y, tras impuestos, le quedan **Bs 2.607,60**. Si tiene gestor al 10%, se restan Bs 400 más.

El propietario factura el alquiler. ALQUILER 360 factura solo sus servicios.

> Los seguros, la asistencia legal y el fondo están en 0 porque todavía no se prestan: no se cobra lo que no existe. Son valores de partida; Administración los cambia en la pantalla **Tarifas**; los valores iniciales están en `compartido/catalogos.js`. Los impuestos debe confirmarlos un contador.

## Cobros y mora (`cobros.js`)

- El cobro aparece 12 días antes de iniciar el mes y vence 4 días después de iniciado (el día 5 si el contrato empezó el 1).
- QR y tarjeta se registran al instante (solo en la demo). Transferencia y efectivo quedan **por confirmar** hasta que Administración ve el ingreso.
- Recargo: 0,08% diario (cerca de 2,4% al mes) tras 5 días de gracia, con tope del 10% del alquiler. Un acuerdo propuesto lo detiene; si lo rechazan, vence sin respuesta o no se cumple, vuelve a correr.
- **Acuerdo en cuotas:** hasta tres. La primera cuota es en la fecha pactada (hasta 45 días después) y las demás cada 15 días. La tarifa queda congelada.
- Si Administración confirma tarde un pago, vale el día en que el inquilino avisó: no se le suma atraso. Si el dinero no llegó, lo rechaza con un motivo y el cobro vuelve a pendiente.
- Lo pagado conserva la tarifa de ese día.

| Días de atraso | Etapa |
|---|---|
| 1 a 5 | Aviso, sin recargo |
| 6 a 10 | Diálogo |
| 11 a 20 | Acuerdo: plan de pagos o mudanza a algo más económico |
| 21 o más | Asistencia legal |

## Reputación y puntos (`reputacion.js`)

Nota de 0 a 100: pago puntual 50%, cuidado del inmueble 20%, trato 10%, antigüedad 10%, identidad verificada 10%. No usa edad, origen ni familia.

Niveles: Platino desde 90, Oro desde 80, Plata desde 65, Bronce por debajo, Nuevo sin historial.

Puntos: 100 por pago a tiempo y 50 por acta aceptada. Los pagos con acuerdo o cubiertos con la garantía no dan puntos. Un premio de descuento necesita un cobro pendiente; los demás los marca Administración como entregados. Se canjean por los premios de `catalogos.js`.

## Avisos y recordatorios

Cada paso avisa a quien debe actuar, en la web y en la app. Además, cada hora se revisa el calendario: cobros por vencer (3 días antes) o atrasados, fin de plazo (60 y 30 días antes), entradas y salidas, reservas vencidas y preparaciones pendientes. Un mismo recordatorio no se repite.
