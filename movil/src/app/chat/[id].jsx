// Una conversación
import { fecha } from '@alquiler360/compartido/formato.js';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FlatList, KeyboardAvoidingView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ALTO_CABECERA, Boton, Gris, Texto } from '../../componentes/base';
import { useHoja } from '../../componentes/hoja';
import { LETRA, useColores } from '../../componentes/tema';
import { useMisDatos } from '../../datos/consultas';
import { NoDisponible } from '../../partes/permisos';

export default function Chat() {
  const C = useColores();
  const { id } = useLocalSearchParams();
  const { d, yo, nombre, chats, enviar } = useMisDatos();
  const { aviso } = useHoja();
  const { top, bottom } = useSafeAreaInsets();
  const [texto, setTexto] = useState('');
  const x = chats().find((c) => c.id === id);
  if (!x) return <NoDisponible icono="message-circle" titulo="Conversación no disponible" />;
  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={top + ALTO_CABECERA} style={{ flex: 1, backgroundColor: C.fondo }}>
      <Stack.Screen options={{ title: x.con }} />
      <FlatList
        inverted={x.msgs.length > 0}
        data={[...x.msgs].reverse()}
        keyExtractor={(_, i) => String(x.msgs.length - i)}
        contentContainerStyle={{ padding: 16, gap: 12 }}
        ListEmptyComponent={<Gris style={{ textAlign: 'center' }}>Escribe el primer mensaje sobre {x.t}.</Gris>}
        renderItem={({ item: [u, f, t] }) => {
          const mio = u === yo;
          return (
            <View
              style={{
                alignSelf: mio ? 'flex-end' : 'flex-start',
                maxWidth: '84%',
                backgroundColor: mio ? C.pri : C.sup,
                borderWidth: 1,
                borderColor: mio ? C.pri : C.linea,
                borderRadius: 16,
                padding: 16,
                gap: 4,
              }}
            >
              <Texto tam={12} color={mio ? C.priT : C.gris}>
                {d.usuarios[u]?.rol === 'admin' ? 'Mediación ALQUILER 360' : mio ? 'Tú' : nombre(u)}, {fecha(f)}
              </Texto>
              <Texto color={mio ? C.priT : C.tinta} selectable>
                {t}
              </Texto>
            </View>
          );
        }}
      />
      <View
        style={{
          flexDirection: 'row',
          gap: 8,
          padding: 12,
          paddingBottom: bottom + 12,
          alignItems: 'flex-end',
        }}
      >
        <TextInput
          value={texto}
          onChangeText={setTexto}
          placeholder="Escribe un mensaje"
          placeholderTextColor={C.gris}
          accessibilityLabel="Mensaje"
          multiline
          maxLength={600}
          style={{
            flex: 1,
            minWidth: 0,
            minHeight: 48,
            maxHeight: 120,
            borderWidth: 1,
            borderColor: C.borde,
            backgroundColor: C.campo,
            borderRadius: 16,
            paddingHorizontal: 16,
            paddingVertical: 12,
            fontSize: 16,
            fontFamily: LETRA[400],
            color: C.tinta,
          }}
        />
        <Boton
          icono="send"
          etiqueta="Enviar"
          onPress={async () => {
            if (!texto.trim()) return aviso('Escribe un mensaje.');
            await enviar('POST', `/conversaciones/${id}/mensajes`, { texto: texto.trim() });
            setTexto('');
          }}
        />
      </View>
    </KeyboardAvoidingView>
  );
}
