# API

Todas las rutas están en `backend/src/rutas/api.js` y empiezan con `/api`. Reciben y devuelven JSON. Los datos de cada una se validan en `backend/src/utiles/validar.js`.

- **Sesión:** cookie `a360_sesion`, que el JavaScript de la página no puede leer.
- **App móvil:** usa `/api/v1`, que es la misma API. Al entrar envía la cabecera `X-Cliente: movil`, guarda el `token` de la respuesta y lo manda después como `Authorization: Bearer <token>`.
- **Mantenerse al día:** `GET /estado?version=<la última recibida>` responde sin datos si nada cambió. La web y la app lo consultan cada 20 segundos.
- **Respuesta de una acción:** `{ "resultado": ..., "estado": ... }`. `estado` trae los datos ya actualizados.
- **Error:** `{ "error": "mensaje para la persona" }` con código 400 (dato inválido), 401 (falta entrar), 403 (sin permiso), 404 (no existe) o 409 (la situación cambió).

| Ruta | Qué hace | Quién |
|---|---|---|
| `GET /salud` | Comprueba servidor y base | Todos |
| `GET /estado` | Datos que puede ver la persona | Todos |
| `POST /acceso/ingresar` | Entrar con correo y clave | Todos |
| `POST /acceso/registrarse` | Crear cuenta (solo modo producto) | Todos |
| `POST /acceso/perfil-demo` | Elegir perfil sin clave (solo demo) | Todos |
| `POST /acceso/salir` | Cerrar sesión | Con cuenta |
| `POST /acceso/clave` | Cambiar la clave | Con cuenta |
| `PUT /acceso/perfil` | Editar nombre, ocupación e ingreso | Con cuenta |
| `POST /avisos/leer` | Marcar los avisos como leídos | Con cuenta |
| `PUT /dispositivos` | Registrar el celular que recibirá notificaciones | Con cuenta |
| `POST /interesados` | Dejar datos de contacto | Todos |
| `GET /interesados` | Lista de interesados | Administración con clave |
| `POST /fotos`, `GET /fotos/:id` | Subir y ver una foto JPG | Con cuenta; ver, quien tenga el enlace |
| `POST /inmuebles` | Publicar ficha | Propietario |
| `PUT /inmuebles/:id` | Editar ficha; los precios, solo el propietario | Propietario y gestor |
| `DELETE /inmuebles/:id` | Eliminar una ficha sin contratos | Propietario |
| `POST /inmuebles/:id/estado` | Pausar, mantenimiento, publicar | Propietario y gestor |
| `PUT /inmuebles/:id/insumos` | Lista y cantidades de insumos | Propietario y gestor |
| `PUT /inmuebles/:id/cancelacion` | Política de cancelación propia, o `null` para usar la general | Propietario y Administración |
| `POST /inmuebles/:id/aprobar`, `/observar` | Revisar ficha | Administración |
| `POST /inmuebles/:id/inventario`, `DELETE .../inventario/:objetoId` | Agregar y quitar objetos | Propietario y gestor |
| `POST /encargos` | Proponer un inmueble a un gestor | Propietario |
| `POST /encargos/:id/respuesta`, `/terminar` | Responder; terminar el encargo | Gestor; cualquiera de los dos |
| `PUT /encargos/:id` | Cambiar los porcentajes | Administración; el propietario, antes de que lo acepten |
| `POST /gestores/:id/pagar` | Registrar la transferencia de comisiones | Administración |
| `POST /estadias` | Reservar por días | Inquilino |
| `POST /estadias/:id/aceptar`, `/rechazar` | Responder | Propietario o gestor |
| `POST /estadias/:id/pagar` | Pagar o avisar el pago | Inquilino |
| `POST /estadias/:id/confirmar`, `/pago-rechazado` | Confirmar el ingreso o avisar que no llegó | Administración |
| `POST /estadias/:id/cancelar` | Cancelar según la política | Las partes y Administración |
| `POST /estadias/:id/entrada`, `/salida`, `/no-llego` | Registrar al huésped | Propietario o gestor |
| `POST /estadias/:id/devolucion` | Registrar la devolución | Administración |
| `POST /preparaciones`, `PATCH /preparaciones/:id`, `POST /preparaciones/:id/terminar` | Abrir, avanzar y terminar | Propietario o gestor |
| `POST /solicitudes` | Solicitar un alquiler | Inquilino |
| `POST /solicitudes/:id/aprobar`, `/rechazar` | Responder | Propietario o gestor |
| `POST /solicitudes/:id/retirar` | Retirar la solicitud | Inquilino |
| `POST /visitas`, `POST /visitas/:id/confirmar` | Pedir y confirmar visita | Inquilino; propietario o gestor |
| `POST /visitas/:id/cancelar` | Cancelar la visita | Inquilino, propietario o gestor |
| `POST /contratos/:id/firmar` | Firmar | Las dos partes |
| `POST /contratos/:id/garantia` | Registrar la garantía | Inquilino en la demo; Administración en el producto |
| `PATCH /contratos/:id/acta` | Revisar objetos | Las dos partes y el gestor |
| `POST /contratos/:id/acta/conformidad` | Aceptar el acta | Las dos partes |
| `POST /contratos/:id/cancelar` | Cancelar antes de entregar llaves | Las dos partes y Administración |
| `POST /contratos/:id/renovacion`, `/renovacion/respuesta` | Proponer y responder una renovación | Las dos partes |
| `POST /contratos/:id/salida`, `DELETE /contratos/:id/salida` | Avisar la salida con su fecha y anularla | Las dos partes; anula quien la inició |
| `POST /contratos/:id/salida/mediar` | Cerrar la salida por mediación | Administración |
| `POST /contratos/:id/devolucion` | Registrar la devolución de la garantía | Administración |
| `POST /cobros/:id/pagar` | Pagar o avisar el pago | Inquilino |
| `POST /cobros/:id/confirmar`, `/rechazar` | Confirmar el ingreso o avisar que no llegó | Administración |
| `POST /cobros/:id/acuerdo`, `/acuerdo/respuesta` | Proponer y responder un acuerdo | Inquilino; propietario o Administración |
| `POST /cobros/:id/gestiones` | Registrar contacto por mora | Propietario, gestor o Administración |
| `POST /cobros/:id/factura` | Registrar factura del alquiler | Propietario |
| `POST /tickets` | Reportar un problema | Las dos partes y el gestor |
| `POST /tickets/:id/asignar`, `/resolver` | Atender el reporte | Propietario, gestor o Administración |
| `POST /conversaciones/:id/mensajes` | Escribir | Las partes y Administración |
| `POST /premios/:id/canjear` | Canjear puntos | Inquilino |
| `POST /canjes/:id/entregar` | Marcar un premio como entregado | Administración |
| `PUT /tarifas`, `DELETE /tarifas` | Cambiar o restaurar tarifas | Administración |
| `POST /usuarios/:id/verificar` | Marcar identidad verificada | Administración |
| `GET /usuarios`, `POST /usuarios/:id/clave` | Ver cuentas y dar una clave temporal | Administración con clave |
| `POST /demo/tiempo`, `/demo/pruebas/:id`, `/demo/reiniciar` | Herramientas de la demo | Solo modo demo |
