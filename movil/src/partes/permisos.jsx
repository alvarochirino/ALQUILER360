import { NOMBRE_ROL } from '@alquiler360/compartido/catalogos.js';
import { router } from 'expo-router';
import { Boton, Pantalla, Vacio } from '../componentes/base';
import { useMisDatos } from '../datos/consultas';

/** Muestra la pantalla solo a esos perfiles. El servidor igual revisa cada acción. */
export const SoloRol = (roles, Vista) =>
  function Permitida() {
    const { rol } = useMisDatos();
    if (roles.includes(rol)) return <Vista />;
    return <NoDisponible icono="user" titulo={`Entra como ${NOMBRE_ROL[roles[0]].toLowerCase()}`} texto="Esta pantalla es de otro perfil." />;
  };
export const NoDisponible = ({ icono = 'search', titulo, texto = 'Revisa que hayas entrado con la cuenta correcta.' }) => (
  <Pantalla>
    <Vacio icono={icono} titulo={titulo} texto={texto}>
      <Boton tipo="sec" texto="Ir al inicio" onPress={() => router.dismissTo('/')} />
    </Vacio>
  </Pantalla>
);
