import { Pressable } from 'react-native';
import { Icono } from '../componentes/base';
import { useColores } from '../componentes/tema';
import { alternarFavorito } from '../datos/favoritos';

export function Corazon({ id, guardado, style }) {
  const C = useColores();
  return (
    <Pressable
      onPress={() => alternarFavorito(id)}
      accessibilityRole="button"
      accessibilityLabel={guardado ? 'Quitar de guardados' : 'Guardar'}
      accessibilityState={{ selected: guardado }}
      style={[
        {
          width: 48,
          height: 48,
          borderRadius: 24,
          borderWidth: 1,
          borderColor: C.linea,
          backgroundColor: C.sup,
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}
    >
      <Icono nombre="heart" color={guardado ? C.ac : C.tinta} relleno={guardado ? C.ac : 'none'} />
    </Pressable>
  );
}
