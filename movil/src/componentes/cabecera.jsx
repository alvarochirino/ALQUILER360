import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useMisDatos } from '../datos/consultas';
import { LETRA, useColores } from './tema';
import { Icono, Texto } from './texto';

export function useCabecera() {
  const C = useColores();
  return {
    headerStyle: { backgroundColor: C.fondo },
    headerTitleStyle: { fontFamily: LETRA[700], fontSize: 20, color: C.tinta },
    headerTintColor: C.pri,
    headerShadowVisible: false,
    headerBackButtonDisplayMode: 'minimal',
  };
}

/** Campana con la cantidad de avisos sin leer. */
export function Campana() {
  const C = useColores();
  const { yo, sinLeer } = useMisDatos();
  if (!yo) return null;
  return (
    <Pressable
      onPress={() => router.push('/avisos')}
      accessibilityRole="button"
      accessibilityLabel={sinLeer ? `Avisos, ${sinLeer} sin leer` : 'Avisos'}
      style={{ padding: 12, marginRight: 4 }}
    >
      <Icono nombre="bell" />
      {sinLeer > 0 && (
        <View
          style={{
            position: 'absolute',
            top: 4,
            right: 4,
            backgroundColor: C.ac,
            borderRadius: 10,
            minWidth: 20,
            height: 20,
            paddingHorizontal: 4,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Texto tam={12} peso={700} color={C.acT}>
            {sinLeer > 9 ? '9+' : sinLeer}
          </Texto>
        </View>
      )}
    </Pressable>
  );
}
/** Para las pestañas a las que se llega desde "Más". */
export function Volver() {
  const C = useColores();
  return (
    <Pressable
      onPress={() => (router.canGoBack() ? router.back() : router.navigate('/mas'))}
      accessibilityRole="button"
      accessibilityLabel="Volver"
      style={{ padding: 12 }}
    >
      <Icono nombre="chevron-left" color={C.pri} />
    </Pressable>
  );
}
