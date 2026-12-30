# Línea gráfica

ALQUILER 360 se reconoce por tres cosas: **petróleo** para lo importante, **coral** en detalles chicos y **fotos grandes y limpias**. Todo lo demás es blanco, gris suave y líneas finas.

La web y la app comparten colores y letra. Si cambias un color, cámbialo en los dos archivos:

| | Web | App |
|---|---|---|
| Colores y sombra | `frontend/src/estilos/variables.css` | `movil/src/componentes/tema.js` |
| Qué elemento lleva cada estilo | `frontend/src/estilos/superficies.css` | `movil/src/componentes/base.jsx` |
| Luz de la foto principal | `frontend/src/nucleo/luz.js` | `movil/src/componentes/foto.jsx` |

## Un estilo por elemento

| Elemento | Cómo va |
|---|---|
| **Tarjeta o panel** | Fondo blanco y línea fina, sin sombra |
| **Lista o tabla** | Siempre dentro de una tarjeta, con su título adentro. Nunca suelta sobre el fondo |
| **Dato principal** | Tarjeta petróleo con letra blanca. Una por pantalla |
| **Recuadro dentro de una tarjeta** | Gris petróleo claro, sin línea ni sombra |
| **Campo** | Fondo blanco y contorno |
| **Botón principal** | Petróleo. Uno por paso |
| **Botón secundario** | Blanco con contorno |
| **Lo que va sobre una foto** (corazón, calificación) | Fondo liso, para que siempre se lea |
| **Ventanas y globo del mapa** | Los únicos con sombra: están encima de la página |

Las pantallas se arman en **bento**: primero el dato más importante, más grande, y lo demás alrededor.

Dos efectos, cada uno en un solo lugar:

- **Movimiento suave:** la foto de la portada web. Se apaga si la persona pidió menos movimiento.
- **Luz de color:** la foto principal de cada ficha.

Reglas:

- Nunca dos recursos en el mismo elemento: si lleva línea, no lleva sombra.
- Nada tapa el contenido. Las pestañas y el precio van fijos abajo, de borde a borde. En el mapa, un precio que taparía a otro queda como punto hasta acercar.
- Sin relieves ni vidrio: se probaron y recargaban la pantalla.

## Letra

Figtree, en tres pesos: 400 texto, 600 énfasis y botones, 700 títulos y cifras.

| Uso | Web | App |
|---|---|---|
| Portada | 40 a 64 px | |
| Título de pantalla | 28 a 40 px | 28 |
| Cifra principal | 32 a 40 px | 32 |
| Precio, título de un inmueble | 24 px | 24 |
| Título de panel o tarjeta | 20 px | 20 |
| Texto y botones | 16 px | 16 |
| Detalle | 14 px | 14 |
| Etiqueta (mínimo) | 12 px | 12 |

## Espacios

Todo se mide en **8 px**, con 4 y 12 para ajustes finos.

| Medida | Uso |
|---|---|
| 8 | Entre un título y su texto |
| 12 | Entre botones, entre ícono y texto |
| 16 | Margen de un panel y borde de la pantalla en celular |
| 24 | Entre paneles |
| 32 a 48 | Entre secciones |
| 48 | Alto mínimo de todo lo que se toca |

Esquinas: 12 en campos y botones, 16 en miniaturas y recuadros, 20 en tarjetas, 24 en fotos grandes.

## Tema claro y oscuro

Hay tres opciones: **Automático** (sigue al dispositivo), **Claro** y **Oscuro**. En la web se elige con el botón de sol o luna de arriba o en **Mi cuenta**; en la app, en **Más**. Queda guardado en cada dispositivo.

| Color | Claro | Oscuro | Uso |
|---|---|---|---|
| Principal | `#0f4c5c` | `#7fd0dd` | Botones, enlaces, lo elegido |
| Acento | `#b5391a` | `#ff8f70` | Avisos y detalles, con medida |
| Fondo | `#f4f7f7` | `#0f1d22` | Página |
| Superficie | `#ffffff` | `#16282f` | Paneles y tarjetas |
| Texto | `#10272e` | `#eaf3f3` | |
| Texto secundario | `#4b6066` | `#a5bbbf` | |

Verde, amarillo y rojo se usan solo para estados: listo, en espera, problema. Si cambias un color, mantén un contraste de 4,5 a 1 con su fondo en los dos temas.

## Usarlo en una pantalla nueva

**Web:** usa las clases que ya existen (`panel`, `kpis`, `linea`...); traen el fondo, la línea y el tema. Los tamaños y colores salen de las variables, por ejemplo `var(--t5)` y `var(--sup)`.

**App:** arma la pantalla con las piezas de `base.jsx` y pide los colores al tema activo:

```jsx
const C = useColores();
<Panel titulo="Garantía">
  <Fila t="Monto" v={bs(2000)} />
</Panel>
```

No escribas un color directo en una pantalla: no cambiaría con el tema.
