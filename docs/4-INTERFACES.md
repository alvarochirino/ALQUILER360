# Interfaz web

La web **se adapta** a computadora, tableta y celular, y sirve a los cuatro perfiles. La app para instalar, con las tareas diarias de inquilinos, propietarios y gestores, está en la [guía móvil](7-APP-MOVIL.md).

| Tamaño | Qué cambia |
|---|---|
| Computadora (más de 900 px) | Menú a la izquierda, tablas completas, buscador con mapa al lado |
| Tableta y celular (hasta 900 px) | Menú abajo con cinco opciones, mapa o lista, ventanas que suben desde abajo |
| Celular (hasta 600 px) | Una columna, botones a todo el ancho, cada fila de una tabla se ve como tarjeta |

El tema sigue al dispositivo, o la persona elige claro u oscuro. Los cambios por tamaño están en `frontend/src/estilos/movil.css` (los del manual, en `demo.css`).

## Pantallas

Al entrar, cada persona ve primero lo suyo: el inquilino su alquiler, el propietario su resumen, el gestor el trabajo de hoy y Administración la operación.

La dirección tiene la forma `#pantalla-id`, por ejemplo `#ficha-p01`. Cada una es un archivo en `frontend/src/pantallas`.

| Perfil | Pantallas |
|---|---|
| Público | `inicio` portada, `explorar` buscador, `ficha` inmueble, `calculadora` cuánto queda neto |
| Inquilino | `alquiler` mi alquiler, `guardados`, `puntos` |
| Propietario | `resumen`, `inmuebles`, `editar` ficha, `inventario`, `solicitudes`, `cobros` |
| Gestor | `hoy`, `preparaciones`, `comisiones`; comparte `inmuebles`, `inventario` y `solicitudes` con el propietario |
| Administración | `panel` operación, `cobranza`, `pagos` transferencias por hacer y confirmar, `facturacion`, `verificacion`, `contratos`, `comisiones` gestores, `ranking`, `tarifas`, `cuentas`, `interesados` |
| Compartidas | `estadias` reservas, `estadia` una reserva, `preparacion`, `encargo`, `contrato`, `acta`, `avisos`, `mensajes`, `chat`, `mantenimiento`, `cuenta` |
| Solo demo | `manual`, `datos`, `pruebas` |

## Cómo está hecha una pantalla

```js
export const vista = (id) => h`<h1>Hola</h1>`;  // qué se muestra
export function alMontar(id) { }                // opcional: mapas y movimiento
```

- `h` protege los datos: lo que escribe una persona nunca se ejecuta como código.
- Un botón se crea con `boton('pagar', 'Pagar ahora', 'pri', { id })`. La función `pagar` está en `frontend/src/acciones/cobros.js`.

**Pantalla nueva:** crea el archivo, agrégalo en `pantallas/index.js` y ponlo en `navegacion/menu.js`.

## Colores y estilos

Los colores, tamaños y sombras están en `frontend/src/estilos/variables.css`, y qué estilo lleva cada elemento, en `superficies.css`. La [guía de línea gráfica](8-DISENO.md) explica cuándo usar cada uno. Cada línea tiene el color claro y el oscuro:

```css
--pri: light-dark(#0f4c5c, #7fd0dd);   /* principal */
--ac: light-dark(#b5391a, #ff8f70);    /* acento */
```

## Fotos

Hay dos maneras de cambiarlas:

- **Desde el sistema:** el propietario entra a **Inmuebles > Editar** y sube o quita fotos. Es lo que se usa con inmuebles verdaderos. En la demo, reiniciar los datos deja las originales.
- **Las de muestra**, que vienen con el proyecto: con la lista de abajo.

### Colocar una tanda de fotos de muestra

1. Deja los originales en su carpeta (`Tanda_6`, `Tanda_7`...), con cualquier nombre; la carpeta debe llevar la palabra `Tanda` o `Bloque`.
2. Mira qué muestra cada uno y anótalo en `frontend/fotos/lista.json`: a la izquierda, la foto del sistema; a la derecha, el archivo original.

   ```json
   "p13-fachada": "Tanda_4/p13-fachada.jpg",
   ```
3. Ejecuta `npm run fotos`. Recorta, ajusta el peso, crea la versión liviana y dice qué originales no ubicaste y qué fotos siguen pendientes.
4. Ejecuta `npm run build` y recarga con `Ctrl + F5`.

Guíate por lo que se ve, no por el nombre: en varias tandas muchos nombres no correspondían a la imagen. Para mover una foto de lugar, cambia la lista y repite el paso 3.

| Nombre | Qué es | Tamaño |
|---|---|---|
| `p01-fachada`, `-sala`, `-cocina`, `-dormitorio`, `-bano`, `-patio` | Unidades 1 a 12 | 1920 × 1280 px |
| `p04-comedor`, `p10-terraza`, `p14-ambiente`... | Ambientes propios de una sola unidad | 1920 × 1280 px |
| `p13-fachada` a `p50-fachada` | Fachada de las demás | 1920 × 1280 px |
| `x01-sala`, `x01-cocina`, `x01-oficina`... | Interiores que comparten las unidades 13 a 50 | 1920 × 1280 px |
| `portada`, `portada-celular` | Portada en computadora y en celular | 2400 × 1120 y 1080 × 1740 px |
| `compartir` | Vista previa al enviar el enlace | 1200 × 630 px |

- Qué fotos muestra cada unidad se define en `backend/src/datos-demo`: `semilla.js` para la 1 a la 12 y `FOTOS_PROPIAS` en `unidades.js` para darle interiores propios a otra. Tras cambiarlo, reinicia los datos de prueba.
- Las carpetas `Tanda...` y `Bloque...` no se suben a GitHub. Guarda una copia: el sistema solo necesita `frontend/public/img`.

Las fotos que suben los usuarios se achican a 1600 px y se guardan en la base de datos.
