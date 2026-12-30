// Avisos cuando la pantalla es de otro perfil. El permiso real lo controla el servidor.
import { boton, vacio } from './basicos.js';
import { administra } from '../estado/consultas.js';
import { enDemo, rol, yo } from '../estado/interfaz.js';

export const pideRol = (r) =>
  vacio(
    'users',
    `Esta sección es del perfil ${{ admin: 'de administración', gestor: 'de gestor de alquiler' }[r] || r}`,
    enDemo('Cambia de perfil para verla.', 'Entra con la cuenta que corresponde.'),
    boton('perfiles', enDemo('Cambiar de perfil', yo() ? 'Mi cuenta' : 'Entrar'), 'pri'),
  );

export const ajeno = () =>
  vacio(
    'users',
    'Este contrato es de otras personas',
    'Entra con el perfil del inquilino, del propietario, de su gestor o de administración.',
    boton('perfiles', 'Cambiar de perfil', 'pri'),
  );

/** Pantallas de quien administra inmuebles: propietario o gestor. */
export const soloAdministra = (f) => (id) => (administra() ? f(id) : pideRol('propietario'));
export const soloAdmin = (f) => () => (rol() !== 'admin' ? pideRol('admin') : f());
