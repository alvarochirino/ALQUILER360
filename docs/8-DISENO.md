# Línea gráfica

La web y la app comparten colores, letra, espacios y profundidad. Si cambias un color, cámbialo en los dos archivos:

| | Web | App |
|---|---|---|
| Colores y profundidad | `frontend/src/estilos/variables.css` | `movil/src/componentes/tema.js` |
| Qué elemento lleva cada estilo | `frontend/src/estilos/superficies.css` | `movil/src/componentes/base.jsx` |
| Luz de las fotos | `frontend/src/nucleo/luz.js` | `movil/src/componentes/foto.jsx` |

## Dónde va cada estilo

Cada uno tiene una sola función. Si algo no entra en esta tabla, va plano.

| Estilo | Para qué | Dónde está |
|---|---|---|
| **Bento grid** | Mostrar primero el dato más importante y lo demás alrededor | Portada, resúmenes, cifras y galería de fotos |
| **Neumorfismo** | Decir qué se toca y dónde se escribe | Sobresalen paneles, tarjetas y botones. Quedan hundidos los campos, los calendarios, las barras de avance y un panel dentro de otro |
| **Glassmorphism** | Que algo flote sin tapar lo de atrás | Barra de pestañas en celular, corazón y calificación sobre la foto, precio con botón en la ficha, fondo de las ventanas |
| **Parallax** | Dar profundidad a una foto grande | Solo en la portada web y en la foto principal de la ficha |
| **Retroiluminación** | Que la foto se integre con la pantalla | Fotos de inmuebles: cada una proyecta a su alrededor su propio color |

Reglas para que no se recargue:

- La luz viene siempre de arriba a la izquierda.
- Nunca hay dos relieves encimados: lo que va dentro de un panel es plano o hundido.
- El vidrio no lleva textos largos. En Android es casi opaco, porque el desenfoque consume mucho y el texto debe leerse igual.
- En la web, el parallax se apaga si la persona pidió menos movimiento en su dispositivo.
- Un botón principal por paso; los demás son secundarios o de texto.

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

Esquinas: 12 y 16 en campos, botones y miniaturas; 24 en paneles; 32 en las ventanas que suben.

## Tema claro y oscuro

Hay tres opciones: **Automático** (sigue al dispositivo), **Claro** y **Oscuro**. En la web se elige con el botón de sol o luna de arriba o en **Mi cuenta**; en la app, en **Más**. Queda guardado en cada dispositivo.

| Color | Claro | Oscuro | Uso |
|---|---|---|---|
| Principal | `#0f4c5c` | `#7fd0dd` | Botones, enlaces, lo elegido |
| Acento | `#b5391a` | `#ff8f70` | Avisos y detalles, con medida |
| Fondo | `#e9eff0` | `#0f1d22` | Página |
| Superficie | `#f3f7f7` | `#16282f` | Paneles y tarjetas |
| Texto | `#10272e` | `#eaf3f3` | |
| Texto secundario | `#4b6066` | `#a5bbbf` | |

Verde, amarillo y rojo se usan solo para estados: listo, en espera, problema. Si cambias un color, mantén un contraste de 4,5 a 1 con su fondo en los dos temas.

## Usarlo en una pantalla nueva

**Web:** usa las clases que ya existen (`panel`, `kpis`, `linea`...); traen el relieve y el tema. Los tamaños y sombras salen de las variables, por ejemplo `var(--t5)` y `var(--relieve)`.

**App:** arma la pantalla con las piezas de `base.jsx` y pide los colores al tema activo:

```jsx
const C = useColores();
<Panel titulo="Garantía">
  <Fila t="Monto" v={bs(2000)} />
</Panel>
```

No escribas un color directo en una pantalla: no cambiaría con el tema.
