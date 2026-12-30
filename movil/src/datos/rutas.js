// La web y los avisos usan rutas como "contrato-c1". Aquí se llevan a la pantalla equivalente de la app.
import { router } from 'expo-router';

const CON_ID = ['ficha', 'contrato', 'acta', 'estadia', 'preparacion', 'encargo', 'chat'];
const PANTALLA = {
  alquiler: '/alquileres',
  estadias: '/reservas',
  preparaciones: '/preparar',
  explorar: '/explorar',
  inmuebles: '/inmuebles',
  solicitudes: '/solicitudes',
  mensajes: '/mensajes',
  cuenta: '/mas',
  hoy: '/',
  resumen: '/',
  avisos: '/avisos',
  comisiones: '/comisiones',
  mantenimiento: '/mantenimiento',
  cobros: '/cobros',
  puntos: '/puntos',
};

export function abrirRuta(ruta = '') {
  const corte = ruta.indexOf('-');
  const pantalla = corte < 0 ? ruta : ruta.slice(0, corte);
  if (CON_ID.includes(pantalla) && corte > 0) return router.push(`/${pantalla}/${ruta.slice(corte + 1)}`);
  // Lo de Administración (pagos, cobranza, verificación) se atiende en la web
  router.push(PANTALLA[pantalla] || '/avisos');
}
