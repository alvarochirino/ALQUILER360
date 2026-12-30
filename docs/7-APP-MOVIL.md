# App móvil

Una sola app para Android y iPhone, en la carpeta `movil/`, hecha con [Expo](https://expo.dev) (SDK 58). Al entrar, cada persona ve las pestañas de su perfil: inquilino, propietario o gestor de alquiler.

> **Por qué una app y no dos.** Una misma persona puede alquilar un departamento y ofrecer otro; con una app instala una sola vez, y tú publicas, actualizas y pagas una sola ficha en la tienda. Si más adelante quieres dos, se separan con dos perfiles de compilación sin duplicar código.

## Cómo se comunican la web y la app

```mermaid
flowchart LR
  W[Web<br>frontend/] -->|cookie de sesión| A
  M[App<br>movil/] -->|token de sesión| A
  A[API única<br>backend/ en Railway] --> B[(PostgreSQL)]
  A -->|avisos| E[Servicio de Expo] -->|notificación| M
  C[compartido/<br>reglas y cálculos] -.-> W
  C -.-> M
  C -.-> A
```

- **Los datos están en un solo lugar.** La app no guarda copias: pide `GET /api/v1/estado`, igual que la web. Lo que se hace en un lado aparece en el otro en un máximo de 20 segundos, o al instante si la persona hizo la acción.
- **Las reglas también.** Precios, mora, reservas, siguiente paso y pendientes salen de `compartido/`. Los permisos se revisan siempre en el servidor.
- **Sesión:** la app envía `X-Cliente: movil` al entrar, guarda el token cifrado en el teléfono y lo manda como `Authorization: Bearer`. Se puede tener la web y la app abiertas a la vez.
- **Sin internet** la app avisa y no guarda acciones para después: así nadie cree que pagó o aceptó algo que no llegó.

## Qué se hace en cada lado

| Caso de uso | App | Web |
|---|---|---|
| **Todos** | | |
| Entrar, crear cuenta, cambiar datos y clave | Sí | Sí |
| Mensajes y avisos | Sí, con notificación | Sí |
| **Inquilino** | | |
| Buscar, guardar favoritos, ver fechas libres | Sí, en lista | Sí, con mapa |
| Reservar por días, pagar y cancelar | Sí | Sí |
| Solicitar por meses, pedir visita | Sí | Sí |
| Firmar, pagar garantía y alquiler, proponer acuerdo | Sí | Sí |
| Revisar el acta con fotos, reportar un problema | Sí, con cámara | Sí |
| Renovar o avisar la salida; puntos y premios | Sí | Sí |
| **Propietario** | | |
| Resumen y pendientes del día | Sí | Sí, con gráfico |
| Responder reservas, solicitudes y visitas | Sí | Sí |
| Pausar o publicar, encargar a un gestor | Sí | Sí |
| Firmar, responder acuerdos, gestionar mora, registrar factura | Sí | Sí |
| Publicar y editar fichas, precios, mapa e inventario | | Sí |
| Calculadora de costos | | Sí |
| **Gestor de alquiler** | | |
| Agenda de entradas y salidas, pendientes | Sí | Sí |
| Aceptar encargos; responder reservas y solicitudes | Sí | Sí |
| Registrar la entrada y la salida del huésped | Sí | Sí |
| Preparar el inmueble: tareas, fotos, insumos, daños | Sí, con cámara | Sí |
| Ver comisiones | Sí | Sí |
| Editar la ficha y el inventario | | Sí |
| **Administración** | | |
| Avisos y mensajes | Sí | Sí |
| Pagos, cobranza, verificación, tarifas y cuentas | | Sí |

El criterio: en la app está lo que se resuelve de pie, en el inmueble o en un minuto. Lo que pide teclado, mapa o tablas grandes queda en la web.

## Pestañas por perfil

| Perfil | Al entrar | Abajo | En "Más" |
|---|---|---|---|
| Sin cuenta | Entrar | Entrar, Explorar | |
| Inquilino | Alquileres | Explorar, Alquileres, Mensajes | Puntos, reportes, datos |
| Propietario | Resumen | Resumen, Inmuebles, Reservas, Mensajes | Solicitudes, cobros, preparar, gestores, mantenimiento |
| Gestor | Hoy | Hoy, Reservas, Preparar, Inmuebles | Solicitudes, mensajes, alquileres, comisiones, mantenimiento |

## Probarla en tu celular mientras programas

1. Instala **Expo Go** en el celular y conéctalo a la misma red Wi-Fi que la computadora.
2. Enciende el sistema en la carpeta principal: `npm run build` y `npm start`.
3. En otra terminal:
   ```
   cd movil
   npm install
   ```
4. Copia `movil/.env.example` como `movil/.env` y escribe la IP de tu computadora (la muestra `ipconfig`), por ejemplo `EXPO_PUBLIC_SERVIDOR=http://192.168.0.10:3000`.
5. `npm start` y escanea el código QR.

Las notificaciones no funcionan en Expo Go: hace falta el APK.

## Crear el APK

Se compila en los servidores de Expo; no hace falta Android Studio. Necesitas una cuenta gratuita en [expo.dev](https://expo.dev), el proyecto ya publicado en Railway y el código en Git (Expo sube la carpeta principal completa, porque la app usa `compartido/`).

1. Entra a la carpeta y a tu cuenta:
   ```
   cd movil
   npx eas-cli@latest login
   npx eas-cli@latest init
   ```
   `init` crea el proyecto en Expo y anota su `projectId` en `app.json`. Sin él no hay notificaciones.
2. Guarda la dirección del servidor. Repite el comando con `--environment production` para la versión de tienda:
   ```
   npx eas-cli@latest env:create --name EXPO_PUBLIC_SERVIDOR --value https://tu-direccion.up.railway.app --environment preview --visibility plaintext
   ```
3. Compila:
   ```
   npx eas-cli@latest build -p android --profile preview
   ```
   Al terminar da un enlace y un QR para instalar el APK. La primera vez pregunta por la firma de Android: acepta que Expo la genere y la guarde.

| Perfil de `eas.json` | Para qué |
|---|---|
| `preview` | APK para instalar directo y probar |
| `production` | Archivo AAB para Google Play |
| `development` | APK para programar con notificaciones; requiere `npx expo install expo-dev-client` |

> `bo.alquiler360.app` es el identificador de la app (`app.json`). Cámbialo ahora si quieres otro: después de publicarla en una tienda ya no se puede.

## Notificaciones

El servidor guarda cada aviso y lo envía por el servicio de Expo. Si el envío falla, la persona igual lo ve en **Avisos**, en la web y en la app. Al tocar la notificación se abre la reserva, el contrato o la preparación.

Para Android hay que conectar Firebase una sola vez ([guía de Expo](https://docs.expo.dev/push-notifications/fcm-credentials/)):

1. En [Firebase](https://console.firebase.google.com) crea un proyecto y agrega una app Android con el identificador `bo.alquiler360.app`.
2. Descarga `google-services.json`, ponlo en `movil/` y agrega en `app.json`, dentro de `android`: `"googleServicesFile": "./google-services.json"`.
3. En Firebase, **Configuración > Cuentas de servicio > Generar clave privada**. Sube ese archivo con `npx eas-cli@latest credentials` (Android > Google Service Account > FCM V1). **No lo guardes en el proyecto**: es secreto.
4. Compila otra vez el APK, instálalo y acepta el permiso.

Para comprobarlo, entra con dos cuentas: que una escriba un mensaje a la otra. Si no llega, toca **Más > Activar notificaciones** en la app: dice qué falta.

`EXPO_TOKEN` en Railway es opcional. Se usa si activas la seguridad reforzada de envíos en tu cuenta de Expo.

### Qué se notifica

| A quién | Cuándo |
|---|---|
| Inquilino | Respuesta a su reserva, solicitud o visita; pago confirmado o rechazado; cobro por vencer o atrasado; entrada y salida; devolución; avance de su reporte |
| Propietario | Solicitudes y reservas nuevas; pagos; acuerdos; reportes; inmueble listo; ficha aprobada u observada |
| Gestor | Encargo propuesto; reservas y solicitudes; huésped que entra o sale; inmueble por preparar; comisión pagada |
| Todos | Mensajes, firmas, renovaciones, salida y fin del plazo |

## Carpetas

```
movil/
├── app.json  eas.json     Nombre, identificador, permisos y formas de compilar
├── assets/                Ícono y pantalla de inicio
└── src/
    ├── app/               Una pantalla por archivo; (tabs)/ son las pestañas
    ├── partes/            Reservas, contratos, cobros, preparación...
    ├── componentes/       Botón, campo, calendario, foto, colores y temas (tema.js)
    └── datos/             Conexión, sesión, fotos y notificaciones
```

La app usa la misma [línea gráfica](8-DISENO.md) que la web, con tema automático, claro u oscuro en **Más**.

`movil/` tiene su propio `package.json` y no forma parte de la instalación principal: Railway no la descarga ni la compila.

| Comando (en `movil/`) | Qué hace |
|---|---|
| `npm start` | Enciende la app para programar |
| `npm run lint` | Revisa el código |
| `npm run revisar` | Comprueba versiones y configuración |
| `npx expo install <paquete>` | Agrega una librería en la versión correcta |

## Actualizar

Un cambio en el servidor o en la web llega solo al publicar en Railway. Un cambio en `movil/` o en una regla de `compartido/` que muestra la app necesita un APK nuevo. Las versiones instaladas siguen funcionando mientras no se quiten rutas de `/api/v1`: agrega, no cambies lo que ya existe.
