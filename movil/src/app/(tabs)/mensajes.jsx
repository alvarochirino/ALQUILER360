import { fecha } from '@alquiler360/compartido/formato.js';
import { router } from 'expo-router';
import { Linea, Pantalla, Vacio } from '../../componentes/base';
import { useMisDatos } from '../../datos/consultas';

export default function Mensajes() {
  const { chats } = useMisDatos();
  const lista = chats();
  return (
    <Pantalla>
      {lista.map((x) => {
        const ultimo = x.msgs.at(-1);
        return (
          <Linea
            key={x.id}
            titulo={x.con}
            texto={`${x.t}, ${x.tipo.toLowerCase()}\n${ultimo ? `${fecha(ultimo[1])}: ${ultimo[2].slice(0, 70)}${ultimo[2].length > 70 ? '...' : ''}` : 'Sin mensajes'}`}
            onPress={() => router.push(`/chat/${x.id}`)}
          />
        );
      })}
      {!lista.length && <Vacio icono="message-circle" titulo="Sin conversaciones" texto="Se abren con cada solicitud, reserva o contrato." />}
    </Pantalla>
  );
}
