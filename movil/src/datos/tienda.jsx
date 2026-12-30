// Estado de la app: los mismos datos que recibe la web (GET /estado), con la persona que entró.
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { guardarToken, pedir, recuperarToken } from './api';

const CADA_CUANTO = 20_000; // ms entre consultas de cambios hechos por otras personas
const Contexto = createContext(null);
/** { datos, hoy, yo, demo, pagosSimulados, conClave, enviar, entrar, salir, refrescar, error } */
export const useTienda = () => use(Contexto);

export function ProveedorTienda({ children }) {
  const [estado, setEstado] = useState(null);
  const [error, setError] = useState('');
  const actual = useRef(null);

  const aplicar = useCallback((nuevo) => {
    const previo = actual.current;
    // Una respuesta más vieja de la misma persona llegó tarde
    if (previo && previo.yo === nuevo.yo && nuevo.version < previo.version) return;
    actual.current = nuevo;
    setEstado(nuevo);
    setError('');
  }, []);

  const cargar = useCallback(async () => aplicar(await pedir('GET', '/estado')), [aplicar]);

  /** Pide solo si hubo cambios. Sin conexión no molesta: se intenta en la siguiente consulta. */
  const refrescar = useCallback(async () => {
    const e = actual.current;
    try {
      if (!e) return await cargar();
      const r = await pedir('GET', `/estado?version=${encodeURIComponent(`${e.version}|${e.hoy}`)}`);
      if (!r.sinCambios && actual.current?.yo === e.yo) aplicar(r);
    } catch (fallo) {
      if (!actual.current) setError(fallo.message);
    }
  }, [aplicar, cargar]);

  useEffect(() => {
    recuperarToken().then(refrescar);
    const reloj = setInterval(() => AppState.currentState === 'active' && refrescar(), CADA_CUANTO);
    const cambio = AppState.addEventListener('change', (x) => x === 'active' && refrescar());
    return () => {
      clearInterval(reloj);
      cambio.remove();
    };
  }, [refrescar]);

  const olvidar = useCallback(async () => {
    await guardarToken('');
    actual.current = null;
    await cargar();
  }, [cargar]);

  const acciones = useMemo(
    () => ({
      refrescar,
      /** Ejecuta una acción en el servidor, actualiza los datos y devuelve su resultado. */
      async enviar(metodo, ruta, cuerpo) {
        try {
          const r = await pedir(metodo, ruta, cuerpo);
          aplicar(r.estado);
          return r.resultado;
        } catch (fallo) {
          if (fallo.codigo === 401) await olvidar().catch(() => {}); // la sesión venció o se cerró en otro lugar
          throw fallo;
        }
      },
      /** ruta: /acceso/ingresar, /acceso/registrarse o /acceso/perfil-demo. Devuelve el perfil que entró. */
      async entrar(ruta, cuerpo) {
        const { token } = await pedir('POST', ruta, cuerpo);
        await guardarToken(token);
        actual.current = null;
        await cargar();
        return actual.current.datos.usuarios[actual.current.yo].rol;
      },
      async salir() {
        await pedir('POST', '/acceso/salir').catch(() => {}); // sin conexión igual se olvida la sesión en el teléfono
        await olvidar().catch(() => setEstado((e) => e && { ...e, yo: '', datos: { ...e.datos, avisos: [] } }));
      },
    }),
    [aplicar, cargar, olvidar, refrescar],
  );

  const valor = useMemo(() => ({ ...estado, ...acciones, error, listo: !!estado }), [estado, acciones, error]);
  return <Contexto value={valor}>{children}</Contexto>;
}
