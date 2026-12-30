// Pestañas de cada perfil. Las que no aparecen abajo se abren desde "Más".
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ALTO_BARRA, EspacioBarra } from '../../componentes/barra';
import { Icono } from '../../componentes/base';
import { Campana, Volver, useCabecera } from '../../componentes/cabecera';
import { LETRA, useColores } from '../../componentes/tema';
import { useMisDatos } from '../../datos/consultas';

/** [archivo, título, ícono] */
const PANTALLAS = [
  ['index', 'Inicio', 'house'],
  ['explorar', 'Explorar', 'search'],
  ['alquileres', 'Alquileres', 'key-round'],
  ['reservas', 'Reservas', 'calendar'],
  ['preparar', 'Preparar', 'sparkles'],
  ['inmuebles', 'Inmuebles', 'building-2'],
  ['mensajes', 'Mensajes', 'message-circle'],
  ['mas', 'Más', 'ellipsis'],
];
const ABAJO = {
  visita: ['index', 'explorar'],
  inquilino: ['explorar', 'alquileres', 'mensajes', 'mas'],
  propietario: ['index', 'inmuebles', 'reservas', 'mensajes', 'mas'],
  gestor: ['index', 'reservas', 'preparar', 'inmuebles', 'mas'],
  admin: ['index', 'mensajes', 'mas'],
};
const INICIO = { visita: ['Entrar', 'user'], propietario: ['Resumen', 'chart-column'], gestor: ['Hoy', 'sun'] };

export default function Pestanas() {
  const C = useColores();
  const cabecera = useCabecera();
  const { rol, pendientes } = useMisDatos();
  const { bottom } = useSafeAreaInsets();
  const urgentes = pendientes().filter((x) => x.u).length;
  const conUrgentes = rol === 'inquilino' ? 'alquileres' : 'index';
  return (
    <Tabs
      backBehavior="history"
      screenLayout={({ children }) => <EspacioBarra value={true}>{children}</EspacioBarra>}
      screenOptions={{
        ...cabecera,
        headerRight: () => <Campana />,
        tabBarActiveTintColor: C.pri,
        tabBarInactiveTintColor: C.gris,
        tabBarLabelStyle: { fontFamily: LETRA[600], fontSize: 12 },
        sceneStyle: { backgroundColor: C.fondo },
        tabBarStyle: {
          height: ALTO_BARRA + bottom,
          paddingTop: 8,
          paddingBottom: bottom + 8,
          backgroundColor: C.sup,
          borderTopWidth: 1,
          borderColor: C.linea,
        },
        tabBarHideOnKeyboard: true,
      }}
    >
      {PANTALLAS.map(([nombre, texto, icono]) => {
        const visible = ABAJO[rol].includes(nombre);
        const [title, dibujo] = (nombre === 'index' && INICIO[rol]) || [texto, icono];
        return (
          <Tabs.Screen
            key={nombre}
            name={nombre}
            options={{
              title,
              href: visible ? undefined : null,
              headerLeft: visible ? undefined : () => <Volver />,
              tabBarIcon: ({ color }) => <Icono nombre={dibujo} color={color} />,
              tabBarBadge: visible && nombre === conUrgentes && urgentes ? urgentes : undefined,
              tabBarBadgeStyle: { backgroundColor: C.ac, color: C.acT },
            }}
          />
        );
      })}
    </Tabs>
  );
}
