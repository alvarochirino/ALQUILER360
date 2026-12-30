import { Figtree_400Regular } from '@expo-google-fonts/figtree/400Regular';
import { Figtree_600SemiBold } from '@expo-google-fonts/figtree/600SemiBold';
import { Figtree_700Bold } from '@expo-google-fonts/figtree/700Bold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Boton, Vacio } from '../componentes/base';
import { useCabecera } from '../componentes/cabecera';
import { ProveedorHoja } from '../componentes/hoja';
import { useColores, useEsOscuro } from '../componentes/tema';
import { useNotificaciones } from '../datos/notificaciones';
import { ProveedorTienda, useTienda } from '../datos/tienda';

SplashScreen.preventAutoHideAsync();
/** Una pantalla abierta desde un enlace también tiene a dónde volver. */
export const unstable_settings = { initialRouteName: '(tabs)' };

export default function Raiz() {
  const [letra, sinLetra] = useFonts({ Figtree_400Regular, Figtree_600SemiBold, Figtree_700Bold });
  const { fondo } = useColores();
  const oscuro = useEsOscuro();
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(fondo); // lo que se ve detrás al girar o al abrir el teclado
  }, [fondo]);
  if (!letra && !sinLetra) return null;
  return (
    <SafeAreaProvider>
      <StatusBar style={oscuro ? 'light' : 'dark'} />
      <ProveedorTienda>
        <ProveedorHoja>
          <Navegacion />
        </ProveedorHoja>
      </ProveedorTienda>
    </SafeAreaProvider>
  );
}

const PANTALLAS = {
  'ficha/[id]': 'Inmueble',
  'contrato/[id]': 'Contrato',
  'acta/[id]': 'Acta',
  'estadia/[id]': 'Reserva',
  'preparacion/[id]': 'Preparar inmueble',
  'encargo/[id]': 'Encargo',
  'chat/[id]': 'Mensajes',
  avisos: 'Avisos',
  solicitudes: 'Solicitudes',
  cobros: 'Alquileres',
  comisiones: 'Comisiones',
  mantenimiento: 'Mantenimiento',
  puntos: 'Puntos y premios',
  cuenta: 'Mis datos',
};

function Navegacion() {
  const C = useColores();
  const cabecera = useCabecera();
  const { listo, error, refrescar } = useTienda();
  useNotificaciones();
  useEffect(() => {
    if (listo || error) SplashScreen.hideAsync();
  }, [listo, error]);
  if (!listo && !error) return null;
  if (!listo)
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: C.fondo }}>
        <Vacio icono="triangle-alert" titulo="No pudimos conectarnos" texto={error}>
          <Boton texto="Intentar otra vez" onPress={refrescar} />
        </Vacio>
      </View>
    );
  return (
    <Stack screenOptions={{ ...cabecera, contentStyle: { backgroundColor: C.fondo } }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Inicio' }} />
      {Object.entries(PANTALLAS).map(([nombre, title]) => (
        <Stack.Screen key={nombre} name={nombre} options={{ title }} />
      ))}
    </Stack>
  );
}
