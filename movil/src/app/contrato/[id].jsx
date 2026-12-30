import { MODALIDADES } from '@alquiler360/compartido/catalogos.js';
import { calcularOpcionCompra, finDePlazo } from '@alquiler360/compartido/cobros.js';
import { ESTADOS_CONTRATO } from '@alquiler360/compartido/estados.js';
import { bs, fecha } from '@alquiler360/compartido/formato.js';
import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { Acciones, Avance, Boton, Fila, Gris, Linea, Panel, Pantalla, Seccion } from '../../componentes/base';
import { useHoja } from '../../componentes/hoja';
import { useMisDatos } from '../../datos/consultas';
import { Cobro } from '../../partes/cobro';
import { PasoContrato, Renovar, Salir, TextoContrato } from '../../partes/contrato';
import { NoDisponible } from '../../partes/permisos';
import { Historial, Reportar, Ticket } from '../../partes/ticket';

export default function Contrato() {
  const { id } = useLocalSearchParams();
  const { d, yo, rol, nombre, titulo, cobrosDe } = useMisDatos();
  const { abrir } = useHoja();
  const c = d.contratos[id];
  if (!c || (rol !== 'admin' && ![c.inq, c.dueno, c.gestor].includes(yo)))
    return <NoDisponible icono="file-text" titulo="No encontramos ese contrato" />;
  const cobros = cobrosDe(c).reverse();
  const tickets = Object.values(d.tickets).filter((t) => t.con === id);
  const compra = c.modalidad === 'opcion' && c.opcion && calcularOpcionCompra(c, cobros);
  const soyParte = [c.inq, c.dueno].includes(yo);
  return (
    <Pantalla>
      <Linea
        foto={d.inmuebles[c.inm]?.fotos[0]}
        titulo={titulo(c.inm)}
        texto={c.inq === yo ? `Con ${nombre(c.dueno)}` : nombre(c.inq)}
        chip={ESTADOS_CONTRATO[c.estado]}
        onPress={() => router.push(`/ficha/${c.inm}`)}
      />
      <PasoContrato c={c} />
      <Panel>
        <View>
          <Fila t="Modalidad" v={MODALIDADES[c.modalidad]} />
          <Fila t="Desde" v={fecha(c.inicio)} />
          <Fila t="Plazo" v={`${c.meses} meses, hasta el ${fecha(finDePlazo(c))}`} />
          <Fila t="Alquiler" v={bs(c.canon)} />
          <Fila t="Garantía" v={bs(c.garantia)} />
          {c.gestor && <Fila t="Gestor" v={nombre(c.gestor)} />}
        </View>
      </Panel>
      <Acciones>
        <Boton tipo="sec" icono="file-text" texto="Ver contrato" onPress={() => abrir('Contrato de alquiler', <TextoContrato c={c} />)} />
        <Boton tipo="sec" icono="message-circle" texto="Mensajes" onPress={() => router.push(`/chat/${id}`)} />
        {c.actaIn && <Boton tipo="sec" icono="clipboard-check" texto="Acta" onPress={() => router.push(`/acta/${id}`)} />}
        {c.estado === 'activo' && soyParte && !c.renovacion && (
          <Boton tipo="sec" icono="refresh-cw" texto="Renovar" onPress={() => abrir('Proponer renovación', <Renovar c={c} />)} />
        )}
        {c.estado === 'activo' && soyParte && <Boton tipo="txt" texto="Avisar salida" onPress={() => abrir('Avisar salida', <Salir c={c} />)} />}
      </Acciones>
      {compra && (
        <Panel titulo="Camino a la compra">
          <Avance parte={compra.pct / 100} />
          <View>
            <Fila t="Abonado" v={bs(compra.ab)} />
            <Fila t="Saldo por financiar" v={bs(compra.saldo)} />
            <Fila t="Meses pagados" v={`${compra.pag} de ${c.opcion.plazo}`} />
          </View>
        </Panel>
      )}
      {cobros.length > 0 && (
        <Seccion titulo="Cobros">
          {cobros.map((x) => (
            <Cobro key={x.id} x={x} />
          ))}
        </Seccion>
      )}
      <Seccion titulo="Mantenimiento">
        {tickets.map((t) => (
          <Ticket key={t.id} t={t} />
        ))}
        {!tickets.length && <Gris>Sin reportes.</Gris>}
        {rol !== 'admin' && c.estado === 'activo' && (
          <Boton tipo="sec" icono="plus" texto="Reportar un problema" onPress={() => abrir('Reportar un problema', <Reportar contrato={id} />)} />
        )}
      </Seccion>
      <Panel titulo="Historial">
        <Historial hist={c.hist} />
      </Panel>
    </Pantalla>
  );
}
