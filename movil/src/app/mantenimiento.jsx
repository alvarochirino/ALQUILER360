import { Pantalla, Vacio } from '../componentes/base';
import { useMisDatos } from '../datos/consultas';
import { SoloRol } from '../partes/permisos';
import { Ticket } from '../partes/ticket';

function Mantenimiento() {
  const { d, misContratos } = useMisDatos();
  const mios = new Set(misContratos.map((c) => c.id));
  const lista = Object.values(d.tickets)
    .filter((t) => mios.has(t.con))
    .sort((a, b) => (a.estado === 'resuelto') - (b.estado === 'resuelto') || b.fecha.localeCompare(a.fecha));
  return (
    <Pantalla>
      {lista.map((t) => (
        <Ticket key={t.id} t={t} />
      ))}
      {!lista.length && <Vacio icono="wrench" titulo="Sin reportes" texto="Los inquilinos los crean desde su alquiler." />}
    </Pantalla>
  );
}
export default SoloRol(['inquilino', 'propietario', 'gestor'], Mantenimiento);
