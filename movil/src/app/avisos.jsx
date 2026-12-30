// Los mismos avisos que llegan como notificación
import { fecha } from '@alquiler360/compartido/formato.js';
import { useEffect, useState } from 'react';
import { Linea, Pantalla, Vacio } from '../componentes/base';
import { useMisDatos } from '../datos/consultas';
import { abrirRuta } from '../datos/rutas';

export default function Avisos() {
  const { d, sinLeer, enviar } = useMisDatos();
  // Lo que era nuevo al abrir sigue resaltado aunque ya quede leído
  const [nuevos] = useState(() => d.avisos.filter((a) => !a.leida).map((a) => a.id));
  useEffect(() => {
    if (sinLeer) enviar('POST', '/avisos/leer').catch(() => {}); // sin conexión se marca la próxima vez
  }, [sinLeer, enviar]);
  return (
    <Pantalla>
      {d.avisos.map((a) => (
        <Linea
          key={a.id}
          icono="bell"
          titulo={a.titulo}
          texto={`${a.texto}\n${fecha(a.creada.slice(0, 10))}`}
          resaltada={!a.leida || nuevos.includes(a.id)}
          onPress={a.ruta ? () => abrirRuta(a.ruta) : undefined}
        />
      ))}
      {!d.avisos.length && <Vacio icono="bell" titulo="Sin avisos" texto="Aquí aparecen reservas, pagos, mensajes y vencimientos." />}
    </Pantalla>
  );
}
