// Inmuebles por dejar listos
import { ESTADOS_PREPARACION } from '@alquiler360/compartido/estados.js';
import { fecha } from '@alquiler360/compartido/formato.js';
import { router } from 'expo-router';
import { Boton, Gris, Linea, Panel, Pantalla, Vacio } from '../../componentes/base';
import { useMisDatos } from '../../datos/consultas';
import { SoloRol } from '../../partes/permisos';

function Preparar() {
  const { misPreparaciones, misInmuebles, misEstadias, preparacionAbierta, titulo, enviar } = useMisDatos();
  const abiertas = misPreparaciones.filter((l) => l.estado !== 'lista').reverse();
  const listas = misPreparaciones.filter((l) => l.estado === 'lista').reverse();
  // Vacíos y sin una lista abierta: se pueden revisar otra vez antes de una entrada
  const disponibles = misInmuebles.filter(
    (p) =>
      ['publicado', 'pausado', 'mantenimiento'].includes(p.estado) &&
      !preparacionAbierta(p.id) &&
      !misEstadias.some((e) => e.inm === p.id && e.estado === 'encurso'),
  );
  const fila = (l) => (
    <Linea
      key={l.id}
      titulo={titulo(l.inm)}
      texto={
        l.estado === 'lista'
          ? `Lista el ${fecha(l.terminada)}`
          : `Desde el ${fecha(l.fecha)}, ${l.tareas.filter((t) => t.hecha).length} de ${l.tareas.length} tareas`
      }
      chip={ESTADOS_PREPARACION[l.estado]}
      onPress={() => router.push(`/preparacion/${l.id}`)}
    />
  );
  return (
    <Pantalla>
      <Gris>Limpieza, revisión y material higiénico repuesto antes de recibir a la siguiente persona.</Gris>
      {abiertas.length ? (
        <Panel titulo="Por terminar">{abiertas.map(fila)}</Panel>
      ) : (
        <Vacio icono="sparkles" titulo="Todo está listo" texto="Cuando salga un huésped o un inquilino, la tarea aparece aquí." />
      )}
      {disponibles.length > 0 && (
        <Panel titulo="Preparar antes de una entrada">
          {disponibles.map((p) => (
            <Linea
              key={p.id}
              titulo={p.titulo}
              texto={p.zona}
              derecha={
                <Boton
                  tipo="sec"
                  texto="Empezar"
                  onPress={async () => {
                    const { id } = await enviar('POST', '/preparaciones', { inmueble: p.id });
                    router.push(`/preparacion/${id}`);
                  }}
                />
              }
            />
          ))}
        </Panel>
      )}
      {listas.length > 0 && <Panel titulo="Terminadas">{listas.map(fila)}</Panel>}
    </Pantalla>
  );
}
export default SoloRol(['gestor', 'propietario'], Preparar);
