# ALQUILER 360

Plataforma para alquilar inmuebles **por días, semanas o meses** y administrarlos: buscador, reservas, contratos, inventario, cobros, mora, mantenimiento y comisiones. Tiene una web para todos los perfiles y una app para inquilinos, propietarios y gestores de alquiler. Las dos usan el mismo servidor y los mismos datos.

## Abrirlo en tu computadora

Necesitas [Node.js](https://nodejs.org) 22.12 o más nuevo y [Visual Studio Code](https://code.visualstudio.com).

1. Descomprime el ZIP. En Visual Studio Code: **Archivo > Abrir carpeta** y elige `alquiler360`.
2. Abre la terminal: **Terminal > Nueva terminal**.
3. Instala las piezas (solo la primera vez):
   ```
   npm install
   ```
4. Copia el archivo `.env.example` y llámalo `.env`.
5. Enciende el sistema:
   ```
   npm run dev
   ```
6. Entra a **http://localhost:5173**

No hay que instalar una base de datos: en tu computadora se crea sola en la carpeta `.datos-locales`, con las 50 unidades y los 43 usuarios. Cuando guardas un archivo del código, la página se actualiza sola. Para apagar, `Ctrl + C` en la terminal.

## Carpetas

```
alquiler360/
├── frontend/              La web, que se adapta a computadora, tableta y celular
│   ├── public/img/        Fotos
│   ├── public/mapa/       Calles y lugares de Santa Cruz
│   └── src/
│       ├── pantallas/     Una pantalla por archivo, ordenadas por perfil
│       │   ├── publico/          portada, buscador, ficha, calculadora
│       │   ├── inquilino/        mi alquiler, guardados, puntos
│       │   ├── propietario/      resumen, inmuebles, solicitudes, cobros...
│       │   ├── gestor/           hoy, preparación, comisiones, encargos
│       │   ├── administracion/   operación, cobranza, tarifas, ranking...
│       │   ├── compartidas/      contrato, acta, mensajes, mantenimiento...
│       │   └── demo/             manual dinámico, base de datos, guía de pruebas
│       ├── componentes/   Piezas que se repiten: tarjeta, formulario, gráfico...
│       ├── acciones/      Qué pasa al tocar un botón o enviar un formulario
│       ├── estilos/       Colores (variables.css), diseño y versión móvil (movil.css)
│       ├── mapa/  navegacion/  estado/  nucleo/
├── backend/               El servidor
│   ├── src/
│   │   ├── rutas/         Direcciones de la API
│   │   ├── servicios/     Reglas de negocio y permisos
│   │   ├── repositorios/  Consultas a la base de datos
│   │   ├── base-datos/    Conexión y migraciones (el esquema)
│   │   ├── datos-demo/    Las 50 unidades y los 43 usuarios
│   │   ├── intermedios/   Sesión, límites y errores
│   │   └── utiles/        Validación, claves
│   └── pruebas/
├── movil/                 La app para Android y iPhone (se instala aparte)
├── compartido/            Reglas que usan todos: precios, cobros, reservas, garantía, puntos
└── docs/                  Guías
```

## Dónde cambiar cada cosa

| Quiero cambiar | Archivo |
|---|---|
| Colores | `frontend/src/estilos/variables.css` |
| Textos o distribución de una pantalla | `frontend/src/pantallas/...` |
| Diseño en celular | `frontend/src/estilos/movil.css` |
| Menús de la web | `frontend/src/navegacion/menu.js` |
| Pestañas y pantallas de la app | `movil/src/app` |
| Qué tareas pendientes ve cada persona | `compartido/tareas.js` |
| Fotos | `frontend/public/img` (ver [guía de interfaces](docs/4-INTERFACES.md)) |
| Tarifas, premios, tareas de preparación, listas | `compartido/catalogos.js` |
| Cálculo de costos, mora, garantía o puntos | `compartido/` |
| Quién puede hacer qué | `backend/src/servicios` |
| Datos ficticios | `backend/src/datos-demo` |
| Tablas | `backend/src/base-datos/migraciones` (agregar un archivo nuevo) |

## Guías

1. [Reglas de negocio](docs/1-REGLAS-DE-NEGOCIO.md)
2. [Usuarios y permisos](docs/2-USUARIOS.md)
3. [Base de datos](docs/3-BASE-DE-DATOS.md)
4. [Interfaces web y móvil](docs/4-INTERFACES.md)
5. [API](docs/5-API.md)
6. [Publicar en Railway](docs/6-PUBLICAR-EN-RAILWAY.md)
7. [App móvil: cómo se conecta, APK y notificaciones](docs/7-APP-MOVIL.md)
8. [Línea gráfica: estilos, letra, espacios y temas](docs/8-DISENO.md)

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Enciende todo para trabajar |
| `npm test` | Revisa las reglas de negocio y los permisos |
| `npm run build` y `npm start` | Prepara y enciende la versión final en http://localhost:3000 |
| `npm run bd:reiniciar` | Borra la base local y vuelve a cargar los datos ficticios (apaga antes `npm run dev`) |

La app tiene sus propios comandos en la [guía móvil](docs/7-APP-MOVIL.md).

## Qué falta para operar con dinero y personas reales

El sistema funciona completo, pero estas partes están **simuladas**:

- **Pagos con QR y tarjeta**: falta conectar un banco o pasarela. En modo producto están ocultos y se cobra por transferencia o efectivo, con confirmación de Administración.
- **Firma del contrato**: es escribir el nombre. El texto del contrato debe revisarlo un abogado.
- **Facturas**: se registra el número; no se emiten ante Impuestos Nacionales.
- **Verificación de identidad**: Administración la marca a mano.
- **Transferencias a propietarios y gestores, y devoluciones a inquilinos**: el sistema calcula los montos y Administración registra que los hizo; no mueve dinero.
- **Seguros, asistencia legal y fondo de mantenimiento**: sus tarifas están en 0 hasta que el servicio exista.

Todavía no hay correos automáticos; los avisos llegan a la web y como notificación a la app. Si alguien **olvidó su clave**, Administración le da una temporal en la pantalla **Cuentas**. Las tarifas y los porcentajes son valores de partida por confirmar.
