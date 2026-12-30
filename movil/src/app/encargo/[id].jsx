import { ESTADOS_ENCARGO } from '@alquiler360/compartido/estados.js';
import { bs, fecha, porcentaje } from '@alquiler360/compartido/formato.js';
import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { Acciones, Boton, Cita, Fila, Gris, Linea, Panel, Pantalla } from '../../componentes/base';
import { useMisDatos } from '../../datos/consultas';
import { BotonesEncargo } from '../../partes/gestor';
import { NoDisponible } from '../../partes/permisos';

export default function Encargo() {
  const { id } = useLocalSearchParams();
  const { d, yo, rol, nombre, soloPorDias } = useMisDatos();
  const e = d.encargos[id];
  const p = d.inmuebles[e?.inm];
  if (!p || !(e.gestor === yo || p.dueno === yo || rol === 'admin')) return <NoDisponible icono="handshake" titulo="No encontramos ese encargo" />;
  return (
    <Pantalla>
      <Linea
        foto={p.fotos[0]}
        titulo={p.titulo}
        texto={`${p.zona}\n${e.gestor === yo ? `De ${nombre(p.dueno)}` : `Gestor: ${nombre(e.gestor)}`}`}
        chip={ESTADOS_ENCARGO[e.estado]}
        onPress={() => router.push(`/ficha/${p.id}`)}
      />
      <Panel titulo="Condiciones">
        <View>
          <Fila t="Propuesto el" v={fecha(e.fecha)} />
          <Fila t="Por cada alquiler cobrado" v={porcentaje(e.comision)} />
          <Fila t="Por dejarlo listo al terminar" v={porcentaje(e.preparacion)} />
          {!soloPorDias(p) && <Fila t="Ejemplo: un mes" v={bs((p.canon * e.comision) / 100)} />}
          {p.precioDia > 0 && <Fila t="Ejemplo: cinco noches y preparación" v={bs((p.precioDia * 5 * (e.comision + e.preparacion)) / 100)} />}
        </View>
        {!!e.mensaje && <Cita>{e.mensaje}</Cita>}
        <Gris>
          Las compras de insumos se reembolsan aparte. El gestor muestra, responde, recibe y prepara; no firma contratos ni cambia precios. Cualquiera
          puede terminar el encargo, y lo ya ganado se paga.
        </Gris>
        <Acciones>
          <BotonesEncargo e={e} />
          <Boton tipo="txt" icono="message-circle" texto="Conversar" onPress={() => router.push(`/chat/${id}`)} />
        </Acciones>
      </Panel>
    </Pantalla>
  );
}
