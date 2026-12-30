import { costosEstadia } from '@alquiler360/compartido/estadias.js';
import { difDias } from '@alquiler360/compartido/fechas.js';
import { bs, fecha } from '@alquiler360/compartido/formato.js';
import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { Acciones, Boton, Fila, Gris, Linea, Panel, Pantalla } from '../../componentes/base';
import { useMisDatos } from '../../datos/consultas';
import { PasoEstadia, chipEstadia, filasPrecio, noches, totalEstadia } from '../../partes/estadia';
import { nombreCanal } from '../../partes/pago';
import { NoDisponible } from '../../partes/permisos';
import { Historial } from '../../partes/ticket';

export default function Estadia() {
  const { id } = useLocalSearchParams();
  const { d, hoy, administra, misEstadias, encargoDe, nombre } = useMisDatos();
  const e = misEstadias.find((x) => x.id === id);
  const p = d.inmuebles[e?.inm];
  if (!e || !p) return <NoDisponible icono="calendar" titulo="No encontramos esa reserva" />;
  const encargo = encargoDe(e.inm);
  const k = costosEstadia(e.alquiler, e.deposito, e.t, encargo?.estado === 'activo' ? encargo : null);
  const preparacion = administra && Object.values(d.preparaciones).find((l) => l.estadia === id);
  return (
    <Pantalla>
      <Linea
        foto={p.fotos[0]}
        titulo={p.titulo}
        texto={administra ? `Reserva de ${nombre(e.inq)}` : `Te recibe ${nombre(p.gestor || p.dueno)}`}
        chip={chipEstadia(e, hoy)}
        onPress={() => router.push(`/ficha/${p.id}`)}
      />
      <PasoEstadia e={e} />
      <Panel>
        <View>
          <Fila t="Entrada" v={`${fecha(e.entrada)}, desde las ${p.horaEntrada}`} />
          <Fila t="Salida" v={`${fecha(e.salida)}, hasta las ${p.horaSalida}`} />
          <Fila t="Tiempo" v={noches(difDias(e.entrada, e.salida))} />
          <Fila t="Personas" v={e.personas} />
          {!administra && <Fila t="Dirección" v={p.dir} />}
        </View>
      </Panel>
      <Panel titulo={administra ? 'Lo que paga el huésped' : 'Lo que pagas'}>
        <View>
          {filasPrecio(e).map(([t, v]) => (
            <Fila key={t} t={t} v={v} />
          ))}
          <Fila t="Total" v={bs(totalEstadia(e))} tono="tot" />
          {e.pagado && <Fila t={`Pagado el ${fecha(e.pagado)}`} v={nombreCanal(e.canal)} />}
          {e.danos > 0 && <Fila t="Descuento por daños" v={'− ' + bs(e.danos)} />}
          {e.devolucion != null && <Fila t={e.devueltoEn ? `Devuelto el ${fecha(e.devueltoEn)}` : 'Por devolver'} v={bs(e.devolucion)} />}
        </View>
      </Panel>
      {administra && (
        <Panel titulo="Reparto del alquiler">
          <View>
            <Fila t="Alquiler" v={bs(k.alquiler)} />
            <Fila t="Plataforma y canal de cobro" v={'− ' + bs(k.plataforma)} />
            {k.gestor > 0 && <Fila t="Gestor, por alquilar" v={'− ' + bs(k.gestor)} />}
            {k.preparacion > 0 && <Fila t="Gestor, por dejarlo listo" v={'− ' + bs(k.preparacion)} />}
            <Fila t="Neto del propietario" v={bs(k.neto)} tono="tot" />
          </View>
          <Gris>Antes de impuestos y de los insumos que se reembolsan.</Gris>
        </Panel>
      )}
      <Acciones>
        <Boton tipo="sec" icono="message-circle" texto="Mensajes" onPress={() => router.push(`/chat/${id}`)} />
        {preparacion && <Boton tipo="sec" icono="sparkles" texto="Preparación" onPress={() => router.push(`/preparacion/${preparacion.id}`)} />}
      </Acciones>
      <Panel titulo="Historial">
        <Historial hist={e.hist} />
      </Panel>
    </Pantalla>
  );
}
