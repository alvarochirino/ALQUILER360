# Usuarios y permisos

Hay cuatro perfiles con cuenta y un visitante sin cuenta. El servidor revisa los permisos en cada acción (carpeta `backend/src/servicios`), no solo la pantalla.

Qué hace cada uno al entrar y qué está en la web o en la app se resume en la [guía móvil](7-APP-MOVIL.md).

| Acción | Visitante | Inquilino | Propietario | Gestor | Administración |
|---|---|---|---|---|---|
| Buscar inmuebles, ver fichas, usar la calculadora | Sí | Sí | Sí | Sí | Sí |
| Dejar sus datos como interesado | Sí | Sí | Sí | Sí | Sí |
| Reservar por días, pagar la reserva | | Sí | | |  |
| Aceptar o rechazar reservas, registrar entrada y salida | | | Sí, lo suyo | Sí, lo encargado |  |
| Cancelar una reserva | | Sí, lo suyo | Sí, lo suyo | Sí, lo encargado | Sí |
| Solicitar por meses y retirarlo, pedir visita | | Sí | | |  |
| Aceptar o rechazar solicitudes, confirmar visitas | | | Sí, lo suyo | Sí, lo encargado |  |
| Cancelar una visita | | Sí, lo suyo | Sí, lo suyo | Sí, lo encargado |  |
| Pagar el alquiler, proponer un acuerdo, canjear puntos | | Sí, lo suyo | | |  |
| Responder un acuerdo de pago | | | Sí, lo suyo | | Sí |
| Publicar y eliminar inmuebles, fijar precios | | | Sí, lo suyo | |  |
| Editar la ficha (sin precios), inventario, pausar | | | Sí, lo suyo | Sí, lo encargado |  |
| Encargar un inmueble a un gestor | | | Sí, lo suyo | |  |
| Cambiar los porcentajes de un encargo | | | Sí, antes de que lo acepten | | Sí |
| Cambiar la cancelación de un inmueble | | | Sí, lo suyo | | Sí |
| Aceptar un encargo | | | | Sí |  |
| Terminar un encargo | | | Sí, lo suyo | Sí, lo suyo |  |
| Preparar el inmueble y sus insumos | | | Sí, lo suyo | Sí, lo encargado |  |
| Firmar, dar conformidad al acta, renovar, avisar o anular la salida | | Sí, lo suyo | Sí, lo suyo | |  |
| Revisar los objetos del acta | | Sí, lo suyo | Sí, lo suyo | Sí, lo encargado |  |
| Cancelar un contrato antes de la entrega | | Sí, lo suyo | Sí, lo suyo | | Sí |
| Reportar un problema | | Sí, lo suyo | Sí, lo suyo | Sí, lo encargado |  |
| Atender reportes, gestionar mora | | | Sí, lo suyo | Sí, lo encargado | Sí |
| Registrar la factura del alquiler | | | Sí, lo suyo | |  |
| Cerrar una salida por mediación | | | | | Sí |
| Confirmar o rechazar transferencias y efectivo | | | | | Sí |
| Registrar devoluciones y pagos a gestores | | | | | Sí |
| Aprobar u observar fichas, verificar identidades | | | | | Sí |
| Cambiar tarifas, entregar premios | | | | | Sí |
| Ver interesados y cuentas, dar una clave temporal | | | | | Sí, con clave |

Garantía: en la demo la paga el inquilino (simulado); en el producto la confirma Administración cuando recibe el dinero.

## Los dos modos

- **Demo** (`ACCESO_DEMO=true`): se elige un perfil sin clave y se ve todo, igual que en el prototipo. Es solo para datos ficticios.
- **Producto** (`ACCESO_DEMO=false`): cada persona crea su cuenta, entra con correo y clave, y recibe solo sus datos.

Por seguridad, el sistema no arranca en modo demo si la base ya tiene cuentas reales.

## Cuenta de Administración

El correo y la clave salen de `ADMIN_CORREO` y `ADMIN_CLAVE`. Para cambiar la clave, cambia la variable y reinicia. Nadie puede registrarse como Administración. Los otros tres perfiles crean su cuenta en la web o en la app.

## Si alguien olvidó su clave

En **Cuentas**, Administración busca a la persona y toca **Clave temporal**. La clave se muestra una sola vez y se cierran las sesiones abiertas de esa persona. Antes de dársela, comprueba que sea ella. Después puede cambiarla en su cuenta.

Cada persona edita su nombre, ocupación e ingreso en su cuenta. Si cambia el nombre, pierde la verificación de identidad hasta que Administración la revise otra vez.

## Los 43 usuarios ficticios

Entran con su correo y la clave común de `CLAVE_DEMO` (en tu computadora: `Prueba360demo`). El dominio `demo.test` está reservado para pruebas: no existe de verdad. Se definen en `backend/src/datos-demo`.

### Administración (1)

`a1`, Equipo ALQUILER 360. Entra con `ADMIN_CORREO` y `ADMIN_CLAVE`.

### Propietarios (10)

| Id | Nombre | Correo | Inmuebles | Contratos |
|---|---|---|---|---|
| `d1` | Rosa Justiniano | rosa.justiniano@demo.test | 4 | 0 |
| `d2` | Javier Peredo | javier.peredo@demo.test | 4 | 2 |
| `d3` | Lucía Barbery | lucia.barbery@demo.test | 4 | 1 |
| `d4` | Carlos Vaca | carlos.vaca@demo.test | 4 | 2 |
| `d5` | Ana María Roca | ana.maria.roca@demo.test | 5 | 3 |
| `d6` | Fernando Cuéllar | fernando.cuellar@demo.test | 5 | 2 |
| `d7` | Patricia Landívar | patricia.landivar@demo.test | 6 | 3 |
| `d8` | Hugo Melgar | hugo.melgar@demo.test | 6 | 2 |
| `d9` | Silvia Ortiz | silvia.ortiz@demo.test | 6 | 5 |
| `d10` | Ramiro Saucedo | ramiro.saucedo@demo.test | 6 | 3 |

### Gestores de alquiler (2)

| Id | Nombre | Correo | Encargos |
|---|---|---|---|
| `g1` | Mónica Salvatierra | monica.salvatierra@demo.test | 3 activos |
| `g2` | Bruno Céspedes | bruno.cespedes@demo.test | 1 activo y 1 por responder |

### Inquilinos (30)

| Id | Nombre | Correo | Ocupación | Ingreso (Bs) | Contratos | Solicitudes |
|---|---|---|---|---|---|---|
| `u1` | Camila Rojas | camila.rojas@demo.test | Contadora | 11.500 | 1 | 0 |
| `u2` | Diego Suárez | diego.suarez@demo.test | Técnico electricista | 5.200 | 1 | 1 |
| `u3` | Valeria Méndez | valeria.mendez@demo.test | Diseñadora gráfica | 9.000 | 0 | 1 |
| `u4` | Marco Antelo | marco.antelo@demo.test | Ingeniero civil | 17.000 | 1 | 0 |
| `u5` | Andrea Montero | andrea.montero@demo.test | Médica | 17.500 | 1 | 1 |
| `u6` | Estudio Lapacho | estudio.lapacho@demo.test | Empresa de diseño | 32.000 | 1 | 1 |
| `u7` | Jorge Aguilera | jorge.aguilera@demo.test | Administrador | 19.500 | 1 | 1 |
| `u8` | Natalia Paz | natalia.paz@demo.test | Docente | 13.500 | 1 | 1 |
| `u9` | Kevin Flores | kevin.flores@demo.test | Estudiante | 4.300 | 1 | 1 |
| `u10` | Gustavo Hurtado | gustavo.hurtado@demo.test | Empresario | 46.000 | 1 | 1 |
| `u11` | Mariela Castro | mariela.castro@demo.test | Enfermera | 7.200 | 1 | 1 |
| `u12` | Tienda Guapurú | tienda.guapuru@demo.test | Comercio | 24.000 | 1 | 1 |
| `u13` | Luis Mamani | luis.mamani@demo.test | Cocinero | 4.400 | 1 | 1 |
| `u14` | Roxana Vargas | roxana.vargas@demo.test | Comerciante | 5.600 | 1 | 1 |
| `u15` | Sofía Banegas | sofia.banegas@demo.test | Estudiante | 6.800 | 1 | 1 |
| `u16` | Pablo Quiroga | pablo.quiroga@demo.test | Estudiante | 3.900 | 1 | 2 |
| `u17` | Daniela Rivero | daniela.rivero@demo.test | Estudiante | 8.900 | 1 | 1 |
| `u18` | Óscar Pinto | oscar.pinto@demo.test | Ingeniero agrónomo | 18.500 | 1 | 1 |
| `u19` | Wilson Arce | wilson.arce@demo.test | Transportista | 6.900 | 1 | 1 |
| `u20` | Carla Ibáñez | carla.ibanez@demo.test | Secretaria | 8.700 | 1 | 1 |
| `u21` | Martín Salvatierra | martin.salvatierra@demo.test | Abogado | 27.500 | 1 | 1 |
| `u22` | Lorena Cabrera | lorena.cabrera@demo.test | Arquitecta | 19.000 | 1 | 1 |
| `u23` | Ernesto Choque | ernesto.choque@demo.test | Albañil | 4.900 | 1 | 1 |
| `u24` | Fabiola Terrazas | fabiola.terrazas@demo.test | Periodista | 10.800 | 1 | 1 |
| `u25` | Rodrigo Añez | rodrigo.anez@demo.test | Contador | 12.800 | 0 | 1 |
| `u26` | Gabriela Soliz | gabriela.soliz@demo.test | Fisioterapeuta | 9.800 | 0 | 1 |
| `u27` | Iván Cortez | ivan.cortez@demo.test | Programador | 16.500 | 0 | 1 |
| `u28` | Teresa Zabala | teresa.zabala@demo.test | Jubilada | 6.100 | 0 | 1 |
| `u29` | Mauricio Peña | mauricio.pena@demo.test | Vendedor | 5.900 | 0 | 1 |
| `u30` | Alejandra Justiniano | alejandra.justiniano@demo.test | Investigadora | 14.200 | 0 | 1 |
