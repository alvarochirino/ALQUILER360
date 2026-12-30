// Vidrio: solo para lo que flota sobre fotos o contenido (barra de pestañas, corazón, pie de la ficha).
import { BlurView } from 'expo-blur';
import { Platform, StyleSheet, View } from 'react-native';
import { useColores, useEsOscuro } from './tema';

/** Android dibuja el desenfoque con mucho costo: ahí el vidrio es casi opaco, para que se lea igual. */
const DESENFOCA = Platform.OS !== 'android';

export function Vidrio({ style, children }) {
  const C = useColores();
  const oscuro = useEsOscuro();
  return (
    <View style={[{ overflow: 'hidden', borderWidth: 1, borderColor: C.vidrioB }, style]}>
      {DESENFOCA && <BlurView intensity={48} tint={oscuro ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: DESENFOCA ? C.vidrio : C.vidrioFirme }]} />
      {children}
    </View>
  );
}
