# Publicar en Railway

Railway instala, compila y enciende el proyecto solo: usa `npm run build` y `npm start`. Las tablas se crean al primer arranque. Un mismo servicio entrega la web y la API que usa la app. La carpeta `movil/` no se instala ni se compila aquí.

> No agregues `railway.json` ni `railway.toml`: Railway dejó de aceptarlos en servicios nuevos (revisado en diciembre de 2026). No hacen falta.

## 1. Subir el código a GitHub

En Visual Studio Code: ícono **Control de código fuente** > **Inicializar repositorio** > escribe un mensaje > **Confirmar** > **Publicar rama** > **repositorio privado**.

El archivo `.env` no se sube, porque tiene claves. Ya está excluido.

## 2. Crear el proyecto

1. En [railway.com](https://railway.com): **New Project > Deploy from GitHub repo** y elige tu repositorio. El primer intento fallará con el mensaje "Falta DATABASE_URL"; es normal.
2. Si Railway propone tres servicios (`backend`, `frontend` y `compartido`), deja solo `@alquiler360/backend` y elimina los otros dos: ese servicio entrega también la web. En sus **Settings** pon:
   - **Root Directory**: vacío (la carpeta principal).
   - **Build Command**: `npm run build`
   - **Start Command**: `npm start`
   - **Watch Paths**: vacío, para que publique también los cambios de `frontend/` y `compartido/`.
3. En el mismo proyecto: **+ New > Database > PostgreSQL**.

## 3. Variables

En el servicio de la aplicación (no en la base), pestaña **Variables**:

| Variable | Para la demo | Para el producto |
|---|---|---|
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` | `${{Postgres.DATABASE_URL}}` |
| `DATOS_DEMO` | `true` | `false` |
| `ACCESO_DEMO` | `true` | `false` |
| `ADMIN_CORREO` | tu correo | tu correo |
| `ADMIN_CLAVE` | una clave tuya, de 10 caracteres o más | una clave tuya, de 10 caracteres o más |

`EXPO_TOKEN` es opcional: solo si activas la seguridad reforzada de envíos en tu cuenta de Expo ([guía móvil](7-APP-MOVIL.md)).

No definas `PORT` (la pone Railway) ni `CLAVE_DEMO` (sin ella, los usuarios ficticios no pueden entrar con clave).

Aplica los cambios con **Deploy**.

## 4. Dirección web

**Settings > Networking > Generate Domain**. Si pide un puerto, usa el que propone Railway. En la misma sección puedes agregar tu propio dominio.

Recomendado: **Settings > Deploy > Healthcheck Path** = `/api/salud`. Así Railway reemplaza la versión anterior solo si la nueva funciona.

## 5. Comprobar

- `https://tu-direccion/api/salud` responde `{"ok":true}`.
- Entra como Administración con tu correo y clave.

## Conectar la app

Usa la dirección `https://` del paso 4 como `EXPO_PUBLIC_SERVIDOR` al crear el APK: [guía móvil](7-APP-MOVIL.md).

## Demo y producto: usa dos proyectos

En la demo cualquiera elige un perfil sin clave, ve todos los datos ficticios y puede reiniciarlos. **No la uses con personas reales.** Para el producto crea otro proyecto con su propia base. El sistema se niega a arrancar en modo demo si encuentra cuentas reales.

## Actualizar

Cada vez que confirmas y subes cambios a GitHub, Railway publica la nueva versión. Los datos se conservan y los cambios de la base se aplican solos al arrancar. La app instalada no necesita actualizarse, salvo que cambies algo en `movil/`.

## Antes de recibir personas reales

- Activa las **copias de seguridad** de PostgreSQL en Railway y prueba restaurar una.
- Completa lo que figura como simulado en el [README](../README.md).
- Publica un aviso de privacidad: el sistema guarda ingresos, contratos y conversaciones.
- Las fotos subidas van a la base de datos. Con muchos inmuebles conviene pasarlas a un almacén de archivos.

## Si algo falla

Mira **Deployments > View logs**.

| Mensaje | Solución |
|---|---|
| Falta DATABASE_URL | Revisa la variable del paso 3; el nombre `Postgres` debe coincidir con el de tu base |
| ADMIN_CLAVE todavía es la clave de ejemplo | Escribe una clave propia |
| La base de datos todavía no responde | Espera unos 30 segundos mientras PostgreSQL enciende. Si sigue, revisa que la base esté activa |
| Hay cuentas reales en la base | Pon `ACCESO_DEMO=false` o usa otra base para la demo |
