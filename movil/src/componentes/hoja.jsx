// Hoja que sube desde abajo para formularios y confirmaciones, y avisos cortos. Una sola para toda la app.
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { porTema, useColores } from './tema';
import { Icono, Texto } from './texto';

const Contexto = createContext(null);
/** { abrir(titulo, contenido), cerrar(), aviso(texto) } */
export const useHoja = () => use(Contexto);

const DURACION_AVISO = 4500;

export function ProveedorHoja({ children }) {
  const C = useColores();
  const e = estilos(C);
  const [hoja, setHoja] = useState(null);
  const [texto, setTexto] = useState('');
  const reloj = useRef(null);
  const bordes = useSafeAreaInsets();

  const cerrar = useCallback(() => setHoja(null), []);
  const valor = useMemo(
    () => ({
      abrir: (titulo, contenido) => setHoja({ titulo, contenido }),
      cerrar,
      aviso(mensaje) {
        clearTimeout(reloj.current);
        setTexto(mensaje);
        reloj.current = setTimeout(() => setTexto(''), DURACION_AVISO);
      },
    }),
    [cerrar],
  );
  // El botón Atrás de Android cierra la hoja, no la pantalla
  useEffect(() => {
    if (!hoja) return;
    const atras = BackHandler.addEventListener('hardwareBackPress', () => {
      cerrar();
      return true;
    });
    return () => atras.remove();
  }, [hoja, cerrar]);

  return (
    <Contexto value={valor}>
      <View style={{ flex: 1 }} importantForAccessibility={hoja ? 'no-hide-descendants' : 'auto'} aria-hidden={!!hoja}>
        {children}
      </View>
      {hoja && (
        <KeyboardAvoidingView behavior="padding" style={e.capa}>
          <Pressable style={StyleSheet.absoluteFill} onPress={cerrar} accessibilityLabel="Cerrar" />
          <View style={[e.hoja, { marginTop: bordes.top + 24 }]} accessibilityViewIsModal role="dialog" aria-label={hoja.titulo}>
            <View style={e.cabeza}>
              <Texto peso={700} tam={20} style={{ flex: 1 }} accessibilityRole="header">
                {hoja.titulo}
              </Texto>
              <Pressable onPress={cerrar} style={{ padding: 12 }} accessibilityRole="button" accessibilityLabel="Cerrar">
                <Icono nombre="x" />
              </Pressable>
            </View>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ padding: 24, paddingTop: 8, paddingBottom: bordes.bottom + 24, gap: 16 }}
            >
              {hoja.contenido}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      )}
      {!!texto && (
        <View style={[e.aviso, { bottom: bordes.bottom + 96 }]} pointerEvents="none" accessibilityLiveRegion="polite" role="status">
          <Texto color={C.fondo}>{texto}</Texto>
        </View>
      )}
    </Contexto>
  );
}

const estilos = porTema((C) => ({
  capa: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(5, 19, 24, 0.6)', justifyContent: 'flex-end' },
  hoja: {
    backgroundColor: C.sup,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    flexShrink: 1,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  cabeza: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingLeft: 24, paddingRight: 12 },
  aviso: {
    position: 'absolute',
    left: 16,
    right: 16,
    backgroundColor: C.tinta,
    borderRadius: 16,
    padding: 16,
    maxWidth: 600,
    alignSelf: 'center',
    boxShadow: C.flota,
  },
}));
