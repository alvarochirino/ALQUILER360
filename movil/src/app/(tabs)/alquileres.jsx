// Lo que alquila la persona: reservas por días, contratos, solicitudes y visitas
import { contratoVigente } from '@alquiler360/compartido/catalogos.js';
import { finDePlazo } from '@alquiler360/compartido/cobros.js';
import { ESTADOS_CONTRATO, ESTADOS_SOLICITUD, ESTADOS_VISITA } from '@alquiler360/compartido/estados.js';
import { fecha } from '@alquiler360/compartido/formato.js';
import { router } from 'expo-router';
import { View } from 'react-native';
import { Acciones, Boton, Linea, Nota, Panel, Pantalla, Vacio } from '../../componentes/base';
import { useHoja } from '../../componentes/hoja';
import { useMisDatos } from '../../datos/consultas';
import { Cobro } from '../../partes/cobro';
import { PasoContrato } from '../../partes/contrato';
import { FilaEstadia, PasoEstadia } from '../../partes/estadia';
import { SoloRol } from '../../partes/permisos';
import { Reportar } from '../../partes/ticket';

const TERMINADAS = ['terminada', 'rechazada', 'cancelada'];

function Alquileres() {
  const { d, yo, hoy, misContratos, misEstadias, cobrosDe, titulo, enviar } = useMisDatos();
  const { abrir, aviso } = useHoja();
  const contratos = [...misContratos].sort((a, b) => contratoVigente(b) - contratoVigente(a));
  const vivas = misEstadias.filter((e) => !TERMINADAS.includes(e.estado) || (e.devolucion > 0 && !e.devueltoEn));
  const pasadas = misEstadias.filter((e) => !vivas.includes(e)).reverse();
  const solicitudes = Object.values(d.solicitudes).filter((s) => s.inq === yo && s.estado !== 'aprobada');
  const visitas = Object.values(d.visitas).filter((v) => v.inq === yo);
  const hacer = (ruta, texto) => async () => {
    await enviar('POST', ruta);
    aviso(texto);
  };
  if (!contratos.length && !misEstadias.length && !solicitudes.length && !visitas.length)
    return (
      <Pantalla>
        <Vacio icono="key-round" titulo="Todavía no tienes un alquiler" texto="Elige un inmueble por días o por meses y pídelo desde la ficha.">
          <Boton texto="Explorar inmuebles" onPress={() => router.navigate('/explorar')} />
        </Vacio>
      </Pantalla>
    );
  return (
    <Pantalla>
      {vivas.map((e) => (
        <Panel key={e.id}>
          <FilaEstadia e={e} />
          <PasoEstadia e={e} />
        </Panel>
      ))}
      {contratos.map((c) => {
        const cobros = cobrosDe(c);
        const pendientes = cobros.filter((x) => x.estado === 'pendiente').sort((a, b) => a.vence.localeCompare(b.vence)); // primero lo más urgente
        return (
          <Panel key={c.id}>
            <Linea
              foto={d.inmuebles[c.inm]?.fotos[0]}
              titulo={titulo(c.inm)}
              texto={`Hasta el ${fecha(finDePlazo(c))}`}
              chip={ESTADOS_CONTRATO[c.estado]}
              onPress={() => router.push(`/contrato/${c.id}`)}
            />
            <PasoContrato c={c} />
            {pendientes[0] && <Cobro x={pendientes[0]} />}
            {pendientes.length > 1 && (
              <Boton tipo="txt" texto={`Ver ${pendientes.length - 1} más por pagar`} onPress={() => router.push(`/contrato/${c.id}`)} />
            )}
            {cobros.some((x) => x.estado === 'confirmar') && <Nota tono="esp">Tu último pago está por confirmar en Administración.</Nota>}
            {c.estado === 'activo' && cobros.every((x) => x.estado === 'pagado') && (
              <Nota tono="ok">Estás al día. El próximo cobro aparecerá unos días antes de su vencimiento.</Nota>
            )}
            {c.estado === 'activo' && (
              <Boton
                tipo="sec"
                icono="wrench"
                texto="Reportar un problema"
                onPress={() => abrir('Reportar un problema', <Reportar contrato={c.id} />)}
              />
            )}
          </Panel>
        );
      })}
      {solicitudes.length > 0 && (
        <Panel titulo="Mis solicitudes">
          {solicitudes.map((s) => (
            <View key={s.id}>
              <Linea
                titulo={titulo(s.inm)}
                texto={`${s.meses} meses desde el ${fecha(s.desde)}`}
                chip={ESTADOS_SOLICITUD[s.estado]}
                onPress={() => router.push(`/ficha/${s.inm}`)}
              />
              <Acciones>
                <Boton tipo="txt" icono="message-circle" texto="Mensajes" onPress={() => router.push(`/chat/${s.id}`)} />
                {s.estado === 'enviada' && (
                  <Boton tipo="txt" texto="Retirar" onPress={hacer(`/solicitudes/${s.id}/retirar`, 'Retiraste tu solicitud.')} />
                )}
              </Acciones>
            </View>
          ))}
        </Panel>
      )}
      {visitas.length > 0 && (
        <Panel titulo="Mis visitas">
          {visitas.map((v) => (
            <Linea
              key={v.id}
              titulo={titulo(v.inm)}
              texto={`${fecha(v.fecha)}, ${v.hora}`}
              chip={ESTADOS_VISITA[v.estado]}
              derecha={
                v.estado !== 'cancelada' &&
                v.fecha >= hoy && <Boton tipo="txt" texto="Cancelar" onPress={hacer(`/visitas/${v.id}/cancelar`, 'Visita cancelada.')} />
              }
            />
          ))}
        </Panel>
      )}
      {pasadas.length > 0 && (
        <Panel titulo="Reservas anteriores">
          {pasadas.map((e) => (
            <FilaEstadia key={e.id} e={e} />
          ))}
        </Panel>
      )}
    </Pantalla>
  );
}
export default SoloRol(['inquilino'], Alquileres);
