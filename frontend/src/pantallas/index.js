// Todas las pantallas, por el nombre que usan en la dirección (#nombre o #nombre-id).
// Cada archivo exporta vista(id), que devuelve el HTML, y a veces alMontar(id), que corre al mostrarse.
import * as cobranza from './administracion/cobranza.js';
import * as contratos from './administracion/contratos.js';
import * as cuentas from './administracion/cuentas.js';
import * as facturacion from './administracion/facturacion.js';
import * as interesados from './administracion/interesados.js';
import * as pagos from './administracion/pagos.js';
import * as panel from './administracion/panel.js';
import * as ranking from './administracion/ranking.js';
import * as tarifas from './administracion/tarifas.js';
import * as verificacion from './administracion/verificacion.js';
import * as acta from './compartidas/acta.js';
import * as avisos from './compartidas/avisos.js';
import * as chat from './compartidas/chat.js';
import * as contrato from './compartidas/contrato.js';
import * as cuenta from './compartidas/cuenta.js';
import * as estadia from './compartidas/estadia.js';
import * as estadias from './compartidas/estadias.js';
import * as mantenimiento from './compartidas/mantenimiento.js';
import * as mensajes from './compartidas/mensajes.js';
import * as datos from './demo/datos.js';
import * as manual from './demo/manual.js';
import * as pruebas from './demo/pruebas.js';
import * as comisiones from './gestor/comisiones.js';
import * as encargo from './gestor/encargo.js';
import * as hoy from './gestor/hoy.js';
import * as preparacion from './gestor/preparacion.js';
import * as preparaciones from './gestor/preparaciones.js';
import * as alquiler from './inquilino/alquiler.js';
import * as guardados from './inquilino/guardados.js';
import * as puntos from './inquilino/puntos.js';
import * as cobros from './propietario/cobros.js';
import * as editar from './propietario/editar.js';
import * as inmuebles from './propietario/inmuebles.js';
import * as inventario from './propietario/inventario.js';
import * as resumen from './propietario/resumen.js';
import * as solicitudes from './propietario/solicitudes.js';
import * as calculadora from './publico/calculadora.js';
import * as explorar from './publico/explorar.js';
import * as ficha from './publico/ficha.js';
import * as inicio from './publico/inicio.js';

export const PANTALLAS = {
  // Públicas
  inicio,
  explorar,
  ficha,
  calculadora,
  // Inquilino
  alquiler,
  guardados,
  puntos,
  // Gestor (el propietario usa también las cuatro últimas)
  hoy,
  preparaciones,
  preparacion,
  comisiones,
  encargo,
  // Propietario
  resumen,
  inmuebles,
  solicitudes,
  cobros,
  editar,
  inventario,
  // Administración
  panel,
  cobranza,
  pagos,
  facturacion,
  verificacion,
  contratos,
  ranking,
  tarifas,
  interesados,
  cuentas,
  // Compartidas por varios perfiles
  contrato,
  acta,
  estadias,
  estadia,
  avisos,
  mensajes,
  chat,
  mantenimiento,
  cuenta,
  // Herramientas de la demo
  manual,
  datos,
  pruebas,
};
/** Existen solo con ACCESO_DEMO=true. */
export const SOLO_DEMO = new Set(['manual', 'datos', 'pruebas']);

manual.conectarPantallas(PANTALLAS);
