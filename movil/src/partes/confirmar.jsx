// Contenidos cortos para la hoja: confirmar o pedir un motivo
import { useState } from 'react';
import { Boton, Texto } from '../componentes/base';
import { Campo, exigir } from '../componentes/formulario';
import { useHoja } from '../componentes/hoja';

/** accion hace el trabajo; al terminar se cierra la hoja y se muestra `hecho`. */
export function Confirmar({ texto, boton, tipo = 'pri', accion, hecho }) {
  const { cerrar, aviso } = useHoja();
  return (
    <>
      <Texto>{texto}</Texto>
      <Boton
        tipo={tipo}
        texto={boton}
        onPress={async () => {
          await accion();
          cerrar();
          if (hecho) aviso(hecho);
        }}
      />
      <Boton tipo="txt" texto="Volver" onPress={cerrar} />
    </>
  );
}
export function Motivo({ texto, etiqueta = 'Motivo', boton, accion, hecho }) {
  const { cerrar, aviso } = useHoja();
  const [motivo, setMotivo] = useState('');
  return (
    <>
      {texto && <Texto>{texto}</Texto>}
      <Campo etiqueta={etiqueta} valor={motivo} onCambio={setMotivo} largo maximo={300} />
      <Boton
        texto={boton}
        onPress={async () => {
          exigir(motivo.trim(), 'Escribe el motivo.');
          await accion(motivo.trim());
          cerrar();
          aviso(hecho);
        }}
      />
    </>
  );
}
