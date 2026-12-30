// Lo que no entra en las pestañas, según el perfil
import { NOMBRE_ROL } from '@alquiler360/compartido/catalogos.js';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Avatar, Boton, Gris, Linea, Nota, Panel, Pantalla, Texto } from '../../componentes/base';
import { Opciones } from '../../componentes/formulario';
import { useHoja } from '../../componentes/hoja';
import { elegirTema, useTemaElegido } from '../../componentes/tema';
import { useMisDatos } from '../../datos/consultas';
import { activarNotificaciones } from '../../datos/notificaciones';
import { PerfilesDemo } from '../../partes/acceso';

const OPCIONES = {
  inquilino: [
    ['/puntos', 'Puntos y premios', 'trophy'],
    ['/mantenimiento', 'Mis reportes', 'wrench'],
  ],
  propietario: [
    ['/solicitudes', 'Solicitudes y visitas', 'users'],
    ['/cobros', 'Cobros y facturas', 'wallet'],
    ['/preparar', 'Preparar inmuebles', 'sparkles'],
    ['/comisiones', 'Gestores y comisiones', 'handshake'],
    ['/mantenimiento', 'Mantenimiento', 'wrench'],
    ['/explorar', 'Ver el buscador', 'search'],
  ],
  gestor: [
    ['/solicitudes', 'Solicitudes y visitas', 'users'],
    ['/mensajes', 'Mensajes', 'message-circle'],
    ['/cobros', 'Alquileres por meses', 'wallet'],
    ['/comisiones', 'Mis comisiones', 'percent'],
    ['/mantenimiento', 'Mantenimiento', 'wrench'],
    ['/explorar', 'Ver el buscador', 'search'],
  ],
  admin: [['/explorar', 'Ver el buscador', 'search']],
  visita: [],
};

const TEMAS = [
  ['', 'Automático'],
  ['light', 'Claro'],
  ['dark', 'Oscuro'],
];

export default function Mas() {
  const { rol, persona, demo, salir } = useMisDatos();
  const { abrir } = useHoja();
  const [aviso, setAviso] = useState('');
  const tema = useTemaElegido();
  if (!persona) return <Pantalla>{null}</Pantalla>;
  return (
    <Pantalla>
      <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
        <Avatar nombre={persona.nombre} tam={56} />
        <View>
          <Texto peso={700} tam={20}>
            {persona.nombre}
          </Texto>
          <Gris>{NOMBRE_ROL[rol]}</Gris>
        </View>
      </View>
      <Panel>
        <Linea icono="bell" titulo="Avisos" onPress={() => router.push('/avisos')} />
        {OPCIONES[rol].map(([ruta, titulo, icono]) => (
          <Linea key={ruta} icono={icono} titulo={titulo} onPress={() => router.navigate(ruta)} />
        ))}
        {!demo && rol !== 'admin' && <Linea icono="user" titulo="Mis datos y mi clave" onPress={() => router.push('/cuenta')} />}
        {demo && <Linea icono="users" titulo="Cambiar de perfil" onPress={() => abrir('Perfiles de prueba', <PerfilesDemo />)} />}
      </Panel>
      <Panel titulo="Apariencia">
        <Opciones valor={tema} onCambio={elegirTema} opciones={TEMAS} />
        <Gris>Automático sigue el tema del teléfono.</Gris>
      </Panel>
      {!!aviso && <Nota>{aviso}</Nota>}
      <Boton
        tipo="sec"
        icono="smartphone"
        texto="Activar notificaciones"
        onPress={async () => setAviso((await activarNotificaciones()) || 'Las notificaciones están activas en este teléfono.')}
      />
      <Boton
        tipo="txt"
        icono="log-out"
        texto="Cerrar sesión"
        onPress={async () => {
          await salir();
          router.replace('/');
        }}
      />
      <Gris tam={12} style={{ textAlign: 'center' }}>
        Versión {Constants.expoConfig?.version}
      </Gris>
    </Pantalla>
  );
}
