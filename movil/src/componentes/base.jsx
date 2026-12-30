// Piezas de todas las pantallas. Dónde va cada estilo: docs/8-DISENO.md
import { Children, createContext, use, useRef, useState } from 'react';
import { ActivityIndicator, Animated, KeyboardAvoidingView, Platform, Pressable, RefreshControl, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTienda } from '../datos/tienda';
import { EspacioBarra } from './barra';
import { Foto } from './foto';
import { useHoja } from './hoja';
import { RADIO, porTema, useColores } from './tema';
import { Gris, Icono, Texto, Titulo } from './texto';
import { Vidrio } from './vidrio';

export * from './texto';
export { Foto };

export const ALTO_CABECERA = 56; // barra superior, para que el teclado no tape los campos
/**
 * Pantalla con desplazamiento. Al tirar hacia abajo se actualizan los datos.
 * @param pie botones que flotan abajo
 * @param portada (y) => contenido, con y = cuánto se bajó, para moverlo a otra velocidad
 */
export function Pantalla({ children, pie, portada }) {
  const C = useColores();
  const e = estilos(C);
  const { refrescar } = useTienda();
  const [girando, setGirando] = useState(false);
  const [y] = useState(() => new Animated.Value(0));
  const { top, bottom } = useSafeAreaInsets();
  const barra = use(EspacioBarra);
  const actualizar = async () => {
    setGirando(true);
    await refrescar();
    setGirando(false);
  };
  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={top + ALTO_CABECERA} style={{ flex: 1, backgroundColor: C.fondo }}>
      <Animated.ScrollView
        keyboardShouldPersistTaps="handled"
        onScroll={portada && Animated.event([{ nativeEvent: { contentOffset: { y } } }], { useNativeDriver: Platform.OS !== 'web' })}
        scrollEventThrottle={16}
        contentContainerStyle={[e.pantalla, { paddingBottom: barra + bottom + (pie ? 112 : 32) }]}
        refreshControl={<RefreshControl refreshing={girando} onRefresh={actualizar} colors={[C.pri]} tintColor={C.pri} />}
      >
        {portada?.(y)}
        {children}
      </Animated.ScrollView>
      {pie && (
        <View style={[e.pie, { bottom: bottom + 16 }]} pointerEvents="box-none">
          <Vidrio style={e.vidrio}>{pie}</Vidrio>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

/** Mientras la acción termina no se puede tocar otra vez; si falla, muestra el motivo. */
export function Boton({ texto, tipo = 'pri', icono, onPress, desactivado, etiqueta }) {
  const C = useColores();
  const e = estilos(C);
  const { aviso } = useHoja();
  const enCurso = useRef(false);
  const [ocupado, setOcupado] = useState(false);
  const [fondo, letra] = { pri: [C.pri, C.priT], sec: [C.sup, C.pri], txt: ['transparent', C.pri], pel: [C.mal, C.priT] }[tipo];
  const tocar = async () => {
    if (enCurso.current) return;
    enCurso.current = true;
    try {
      const tarea = onPress();
      if (!tarea?.then) return;
      setOcupado(true);
      await tarea;
    } catch (error) {
      aviso(error.message);
    } finally {
      enCurso.current = false;
      setOcupado(false);
    }
  };
  return (
    <Pressable
      onPress={tocar}
      disabled={ocupado || desactivado}
      accessibilityRole="button"
      accessibilityLabel={etiqueta || texto}
      accessibilityState={{ busy: ocupado, disabled: !!desactivado }}
      style={({ pressed }) => [
        e.boton,
        { backgroundColor: fondo, opacity: desactivado ? 0.5 : pressed && tipo !== 'sec' ? 0.8 : 1 },
        tipo === 'txt' ? { paddingHorizontal: 8 } : { boxShadow: pressed ? C.hundido : C.relieveS },
      ]}
    >
      {ocupado ? <ActivityIndicator color={letra} size="small" /> : icono && <Icono nombre={icono} tam={20} color={letra} />}
      {!!texto && (
        <Texto peso={600} color={letra} style={{ textAlign: 'center', flexShrink: 1 }}>
          {texto}
        </Texto>
      )}
    </Pressable>
  );
}

export function Chip({ estado: [texto, tono] }) {
  const C = useColores();
  const [letra, fondo] = C.tono[tono || ''];
  return (
    <View style={[estilos(C).chip, { backgroundColor: fondo }]}>
      <Texto peso={600} tam={12} color={letra}>
        {texto}
      </Texto>
    </View>
  );
}

/** "Garantía ........ Bs 2.000" */
export function Fila({ t, v, tono }) {
  const C = useColores();
  const e = estilos(C);
  const total = tono === 'tot';
  return (
    <View style={[e.fila, total && e.total]}>
      <Texto color={total ? C.tinta : C.gris} peso={total ? 700 : 400} style={{ flexShrink: 1 }}>
        {t}
      </Texto>
      <Texto peso={total ? 700 : 600} color={tono === 'ojo' ? C.mal : C.tinta} style={{ textAlign: 'right', flexShrink: 1 }}>
        {v}
      </Texto>
    </View>
  );
}

const EnPanel = createContext(false);
/** Superficie en relieve. Dentro de otro panel queda hundida: nunca hay dos relieves encimados. */
export function Panel({ titulo, children, style }) {
  const e = estilos(useColores());
  const dentro = use(EnPanel);
  return (
    <EnPanel value={true}>
      <View style={[e.panel, dentro && e.interior, style]}>
        {titulo && <Titulo>{titulo}</Titulo>}
        {children}
      </View>
    </EnPanel>
  );
}
/** Título y varias tarjetas debajo. Si el contenido son filas sueltas, usa Panel. */
export const Seccion = ({ titulo, children }) => (
  <View style={{ gap: 16 }}>
    {titulo && <Titulo>{titulo}</Titulo>}
    {children}
  </View>
);
/** Botones en fila. Si ninguno corresponde, no ocupa lugar. */
export const Acciones = ({ children }) =>
  Children.toArray(children).length > 0 && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>{children}</View>;

/** Mensaje de color dentro de una pantalla. */
export function Nota({ tono = '', children }) {
  const [letra, fondo] = useColores().tono[tono];
  return (
    <View style={{ backgroundColor: fondo, borderRadius: RADIO, padding: 16 }}>
      <Texto tam={14} color={letra}>
        {children}
      </Texto>
    </View>
  );
}
export function Cita({ children }) {
  const C = useColores();
  return (
    <View style={{ borderLeftWidth: 4, borderColor: C.acF, paddingLeft: 12 }}>
      <Texto>{children}</Texto>
    </View>
  );
}

/** Fila de una lista. Con onPress muestra la flecha. Fuera de un panel es una tarjeta. */
export function Linea({ titulo, texto, icono, foto, chip, derecha, onPress, resaltada }) {
  const C = useColores();
  const e = estilos(C);
  const dentro = use(EnPanel);
  const cuerpo = (
    <>
      {foto !== undefined && <Foto foto={foto} luz="s" style={{ width: 64, height: 64, borderRadius: 16 }} />}
      {icono && (
        <View style={e.icono}>
          <Icono nombre={icono} tam={20} color={C.pri} />
        </View>
      )}
      <View style={{ flex: 1, gap: 4, alignItems: 'flex-start' }}>
        <Texto peso={600}>{titulo}</Texto>
        {!!texto && <Gris>{texto}</Gris>}
        {chip && <Chip estado={chip} />}
      </View>
      {derecha}
      {onPress && <Icono nombre="chevron-right" tam={20} color={C.gris} />}
    </>
  );
  const estilo = [e.linea, !dentro && e.tarjeta, resaltada && { borderLeftWidth: 4, borderColor: C.acF }];
  if (!onPress) return <View style={estilo}>{cuerpo}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [estilo, pressed && (dentro ? { opacity: 0.6 } : { boxShadow: C.hundido })]}
    >
      {cuerpo}
    </Pressable>
  );
}

export function Avatar({ nombre = '?', tam = 48 }) {
  const C = useColores();
  return (
    <View
      style={{ width: tam, height: tam, borderRadius: tam / 2, backgroundColor: C.sup2, alignItems: 'center', justifyContent: 'center' }}
      importantForAccessibility="no-hide-descendants"
      aria-hidden
    >
      <Texto peso={700} color={C.pri} tam={tam > 48 ? 20 : 16}>
        {nombre
          .split(' ')
          .slice(0, 2)
          .map((x) => x[0])
          .join('')}
      </Texto>
    </View>
  );
}

/** Bento: el dato principal (tono "g") ocupa todo el ancho y los demás se reparten debajo. */
export const Kpis = ({ children }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>{children}</View>;
export function Kpi({ t, v, s, tono }) {
  const C = useColores();
  const e = estilos(C);
  const grande = tono === 'g';
  return (
    <View style={[e.kpi, grande && e.kpiGrande]}>
      <Texto tam={14} color={grande ? '#fff' : C.gris}>
        {t}
      </Texto>
      <Texto peso={700} tam={grande ? 32 : 20} color={grande ? '#fff' : tono === 'mal' ? C.mal : C.tinta}>
        {v}
      </Texto>
      <Texto tam={grande ? 14 : 12} color={grande ? '#fff' : C.gris}>
        {s}
      </Texto>
    </View>
  );
}
export function Avance({ parte }) {
  const C = useColores();
  return (
    <View
      style={{ height: 12, borderRadius: 6, backgroundColor: C.campo, boxShadow: C.hundido, padding: 2 }}
      accessibilityRole="progressbar"
      aria-valuenow={Math.round(parte * 100)}
    >
      <View style={{ width: `${Math.min(100, parte * 100)}%`, height: 8, borderRadius: 4, backgroundColor: C.pri }} />
    </View>
  );
}

export function Vacio({ icono, titulo, texto, children }) {
  const C = useColores();
  const e = estilos(C);
  return (
    <View style={{ alignItems: 'center', gap: 12, paddingVertical: 40, paddingHorizontal: 16 }}>
      <View style={e.vacio}>
        <Icono nombre={icono} tam={32} color={C.pri} />
      </View>
      <Titulo style={{ textAlign: 'center' }}>{titulo}</Titulo>
      {!!texto && <Gris style={{ textAlign: 'center', maxWidth: 320 }}>{texto}</Gris>}
      {children}
    </View>
  );
}

const estilos = porTema((C) => ({
  pantalla: { padding: 16, gap: 24, width: '100%', maxWidth: 720, alignSelf: 'center' },
  pie: { position: 'absolute', left: 16, right: 16, alignItems: 'center' },
  vidrio: {
    width: '100%',
    maxWidth: 688,
    borderRadius: 24,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    boxShadow: C.flota,
  },
  boton: {
    minHeight: 48,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 16,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chip: { borderRadius: 16, paddingHorizontal: 12, paddingVertical: 4, alignSelf: 'flex-start' },
  fila: { flexDirection: 'row', justifyContent: 'space-between', gap: 16, paddingVertical: 4 },
  total: { borderTopWidth: 1, borderColor: C.linea, marginTop: 8, paddingTop: 12 },
  panel: { backgroundColor: C.sup, borderRadius: 24, padding: 16, gap: 16, boxShadow: C.relieve },
  interior: { backgroundColor: C.campo, borderRadius: 16, boxShadow: C.hundido },
  linea: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingVertical: 4 },
  tarjeta: { backgroundColor: C.sup, borderRadius: 16, padding: 16, paddingVertical: 16, boxShadow: C.relieveS },
  icono: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.sup2, alignItems: 'center', justifyContent: 'center' },
  kpi: { flexGrow: 1, flexBasis: '40%', backgroundColor: C.sup, borderRadius: 24, padding: 16, gap: 4, boxShadow: C.relieve },
  kpiGrande: { flexBasis: '100%', backgroundColor: C.marca, padding: 24 },
  vacio: { width: 80, height: 80, borderRadius: 40, backgroundColor: C.sup, alignItems: 'center', justifyContent: 'center', boxShadow: C.relieve },
}));
