import { Gris, Linea, Panel } from '../componentes/base';
import { useMisDatos } from '../datos/consultas';
import { abrirRuta } from '../datos/rutas';

/** Qué tiene que hacer hoy la persona. La lista sale de compartido/tareas.js. */
export function Pendientes({ titulo = 'Por hacer' }) {
  const lista = useMisDatos().pendientes();
  return (
    <Panel titulo={titulo}>
      {lista.map((x, i) => (
        <Linea key={x.r + i} icono={x.i} titulo={x.t} texto={x.s} chip={x.u ? ['Urgente', 'mal'] : undefined} onPress={() => abrirRuta(x.r)} />
      ))}
      {!lista.length && <Gris>Nada pendiente.</Gris>}
    </Panel>
  );
}
