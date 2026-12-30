import { Pressable, View } from 'react-native';
import { Icono } from '../componentes/base';
import { useColores } from '../componentes/tema';
import { Vidrio } from '../componentes/vidrio';
import { alternarFavorito } from '../datos/favoritos';

export function Corazon({ id, guardado, style }) {
  const C = useColores();
  return (
    <Pressable
      onPress={() => alternarFavorito(id)}
      accessibilityRole="button"
      accessibilityLabel={guardado ? 'Quitar de guardados' : 'Guardar'}
      accessibilityState={{ selected: guardado }}
      style={style}
    >
      <Vidrio style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' }}>
        <View>
          <Icono nombre="heart" color={guardado ? C.ac : C.tinta} relleno={guardado ? C.ac : 'none'} />
        </View>
      </Vidrio>
    </Pressable>
  );
}
