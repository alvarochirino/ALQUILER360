// Solicitudes y visitas que reciben el propietario o el gestor
import { ESTADOS_SOLICITUD, ESTADOS_VISITA } from '@alquiler360/compartido/estados.js';
import { fecha } from '@alquiler360/compartido/formato.js';
import { router } from 'expo-router';
import { View } from 'react-native';
import { Acciones, Avatar, Boton, Chip, Cita, Fila, Gris, Linea, Panel, Pantalla, Texto, Vacio } from '../componentes/base';
import { useHoja } from '../componentes/hoja';
import { useMisDatos } from '../datos/consultas';
import { SoloRol } from '../partes/permisos';

function Solicitudes() {
  const { d, hoy, rol, esMio, precio, nombre, titulo, enviar } = useMisDatos();
  const { aviso } = useHoja();
  const rep = (u) => d.usuarios[u].rep || { nota: 0, nivel: 'Nuevo' };
  const solicitudes = Object.values(d.solicitudes)
    .filter((s) => esMio(s.inm))
    .sort((a, b) => (b.estado === 'enviada') - (a.estado === 'enviada') || rep(b.inq).nota - rep(a.inq).nota);
  const visitas = Object.values(d.visitas)
    .filter((v) => esMio(v.inm))
    .sort((a, b) => b.fecha.localeCompare(a.fecha));
  const hacer = (ruta, texto) => async () => {
    await enviar('POST', ruta);
    aviso(texto);
  };
  return (
    <Pantalla>
      <Gris>
        {rol === 'gestor'
          ? 'Al aceptar se genera el contrato, que firma el propietario.'
          : 'Ordenadas por reputación. La decisión es tuya o de tu gestor.'}
      </Gris>
      {solicitudes.map((s) => {
        const u = d.usuarios[s.inq];
        const p = d.inmuebles[s.inm];
        const parte = u.ingreso > 0 ? Math.round((precio(p) / u.ingreso) * 100) : null;
        return (
          <Panel key={s.id}>
            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <Avatar nombre={u.nombre} />
              <View style={{ flex: 1 }}>
                <Texto peso={700}>{u.nombre}</Texto>
                <Gris>
                  {u.oficio ? `${u.oficio}, ` : ''}identidad {u.verif ? 'verificada' : 'sin verificar'}
                </Gris>
              </View>
              <Chip estado={[`${rep(s.inq).nota}, ${rep(s.inq).nivel}`, 'ok']} />
            </View>
            <Cita>{s.mensaje}</Cita>
            <View>
              <Fila t="Inmueble" v={titulo(s.inm)} />
              <Fila t="Plazo" v={`${s.meses} meses desde ${fecha(s.desde)}`} />
              <Fila t="Pago sobre ingreso" v={parte == null ? 'No declaró ingreso' : `${parte}%`} tono={parte == null || parte > 30 ? 'ojo' : ''} />
              <Fila t="Personas" v={s.personas} />
            </View>
            <Acciones>
              {s.estado === 'enviada' ? (
                <>
                  {p.estado === 'publicado' ? (
                    <Boton
                      texto="Aceptar y generar contrato"
                      onPress={async () => {
                        const { id } = await enviar('POST', `/solicitudes/${s.id}/aprobar`);
                        router.push(`/contrato/${id}`);
                        aviso('Contrato generado. Falta la firma de ambas partes.');
                      }}
                    />
                  ) : (
                    <Chip estado={['El inmueble no está publicado', 'esp']} />
                  )}
                  <Boton
                    tipo="sec"
                    texto="No aceptar"
                    onPress={hacer(`/solicitudes/${s.id}/rechazar`, 'La persona verá que su solicitud no fue aceptada.')}
                  />
                </>
              ) : (
                <Chip estado={ESTADOS_SOLICITUD[s.estado]} />
              )}
              {s.estado !== 'aprobada' && <Boton tipo="txt" icono="message-circle" texto="Conversar" onPress={() => router.push(`/chat/${s.id}`)} />}
            </Acciones>
          </Panel>
        );
      })}
      {!solicitudes.length && <Vacio icono="users" titulo="Sin solicitudes" texto="Llegarán aquí cuando alguien quiera alquilar por meses." />}
      {visitas.length > 0 && (
        <Panel titulo="Visitas">
          {visitas.map((v) => (
            <View key={v.id}>
              <Linea titulo={nombre(v.inq)} texto={`${titulo(v.inm)}\n${fecha(v.fecha)} a las ${v.hora}`} chip={ESTADOS_VISITA[v.estado]} />
              {v.estado !== 'cancelada' && v.fecha >= hoy && (
                <Acciones>
                  {v.estado === 'pedida' && (
                    <Boton tipo="sec" texto="Confirmar" onPress={hacer(`/visitas/${v.id}/confirmar`, 'Visita confirmada.')} />
                  )}
                  <Boton tipo="txt" texto="Cancelar" onPress={hacer(`/visitas/${v.id}/cancelar`, 'Visita cancelada.')} />
                </Acciones>
              )}
            </View>
          ))}
        </Panel>
      )}
    </Pantalla>
  );
}
export default SoloRol(['propietario', 'gestor'], Solicitudes);
