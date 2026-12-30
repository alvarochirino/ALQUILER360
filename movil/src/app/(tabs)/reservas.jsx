// Reservas por días que reciben el propietario o el gestor
import { useState } from 'react';
import { Pantalla, Vacio } from '../../componentes/base';
import { Opciones } from '../../componentes/formulario';
import { useMisDatos } from '../../datos/consultas';
import { FilaEstadia } from '../../partes/estadia';
import { SoloRol } from '../../partes/permisos';

const GRUPOS = {
  abiertas: ['Abiertas', ['pedida', 'aceptada', 'confirmar', 'pagada', 'encurso']],
  pasadas: ['Anteriores', ['terminada', 'rechazada', 'cancelada']],
};
function Reservas() {
  const { misEstadias } = useMisDatos();
  const [grupo, setGrupo] = useState('abiertas');
  const de = (g) => misEstadias.filter((e) => GRUPOS[g][1].includes(e.estado));
  const lista = grupo === 'abiertas' ? de(grupo) : de(grupo).reverse();
  return (
    <Pantalla>
      <Opciones valor={grupo} onCambio={setGrupo} opciones={Object.entries(GRUPOS).map(([g, [t]]) => [g, `${t} (${de(g).length})`])} />
      {lista.map((e) => (
        <FilaEstadia key={e.id} e={e} />
      ))}
      {!lista.length && (
        <Vacio icono="calendar" titulo="Sin reservas" texto="Aquí aparecen las de tus inmuebles que se alquilan por días o semanas." />
      )}
    </Pantalla>
  );
}
export default SoloRol(['propietario', 'gestor'], Reservas);
