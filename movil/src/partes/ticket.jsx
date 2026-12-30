// Reportes de mantenimiento
import { AREAS_TICKET } from '@alquiler360/compartido/catalogos.js';
import { ESTADOS_TICKET } from '@alquiler360/compartido/estados.js';
import { bs, fecha } from '@alquiler360/compartido/formato.js';
import { View } from 'react-native';
import { Boton, Chip, Foto, Gris, Panel, Texto } from '../componentes/base';
import { Campo, Fotos, Opciones, aNumero, exigir, useFormulario } from '../componentes/formulario';
import { useHoja } from '../componentes/hoja';
import { useMisDatos } from '../datos/consultas';

export function Reportar({ contrato }) {
  const { enviar } = useMisDatos();
  const { cerrar, aviso } = useHoja();
  const [v, cambia] = useFormulario({ titulo: '', area: AREAS_TICKET[0], urgencia: 'media', detalle: '', fotos: [] });
  return (
    <>
      <Campo etiqueta="Qué pasa" valor={v.titulo} onCambio={cambia('titulo')} maximo={70} />
      <Opciones etiqueta="Área" valor={v.area} onCambio={cambia('area')} opciones={AREAS_TICKET.map((x) => [x, x])} />
      <Opciones
        etiqueta="Urgencia"
        valor={v.urgencia}
        onCambio={cambia('urgencia')}
        opciones={[
          ['alta', 'Alta, impide usar algo básico'],
          ['media', 'Media'],
          ['baja', 'Baja'],
        ]}
      />
      <Campo etiqueta="Detalle" valor={v.detalle} onCambio={cambia('detalle')} largo maximo={500} />
      <Fotos fotos={v.fotos} onCambio={cambia('fotos')} maximo={4} />
      <Boton
        texto="Enviar reporte"
        onPress={async () => {
          exigir(v.titulo.trim() && v.detalle.trim(), 'Escribe qué pasa y el detalle.');
          await enviar('POST', '/tickets', { contrato, ...v });
          cerrar();
          aviso('Reporte enviado.');
        }}
      />
    </>
  );
}
function Atender({ t }) {
  const { enviar } = useMisDatos();
  const { cerrar, aviso } = useHoja();
  const asigna = t.estado === 'abierto';
  const [v, cambia] = useFormulario({ tecnico: '', costo: asigna ? '' : String(t.costo || 0), paga: 'propietario', nota: '' });
  return (
    <>
      {asigna && <Campo etiqueta="Técnico o empresa" valor={v.tecnico} onCambio={cambia('tecnico')} maximo={60} />}
      <Campo etiqueta={asigna ? 'Costo estimado (Bs)' : 'Costo final (Bs)'} tipo="monto" valor={v.costo} onCambio={cambia('costo')} />
      {asigna ? (
        <Opciones
          etiqueta="A cargo de"
          valor={v.paga}
          onCambio={cambia('paga')}
          opciones={[
            ['propietario', 'Propietario'],
            ['inquilino', 'Inquilino'],
            ['fondo de mantenimiento', 'Fondo de mantenimiento'],
          ]}
        />
      ) : (
        <Campo etiqueta="Qué se hizo" valor={v.nota} onCambio={cambia('nota')} largo maximo={300} />
      )}
      <Boton
        texto="Guardar"
        onPress={async () => {
          exigir((asigna ? v.tecnico : v.nota).trim(), asigna ? 'Escribe quién lo repara.' : 'Escribe qué se hizo.');
          const costo = aNumero(v.costo);
          await enviar(
            'POST',
            `/tickets/${t.id}/${asigna ? 'asignar' : 'resolver'}`,
            asigna ? { tecnico: v.tecnico, costo, paga: v.paga } : { costo, nota: v.nota },
          );
          cerrar();
          aviso('Reporte actualizado.');
        }}
      />
    </>
  );
}
export function Ticket({ t }) {
  const { d, administra, titulo } = useMisDatos();
  const { abrir } = useHoja();
  return (
    <Panel>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Texto peso={700} style={{ flex: 1 }}>
          {t.titulo}
        </Texto>
        <Chip estado={ESTADOS_TICKET[t.estado]} />
      </View>
      <Texto tam={14}>{t.detalle}</Texto>
      <Gris>
        {t.area}, urgencia {t.urg}, {fecha(t.fecha)}
        {administra ? `\n${titulo(d.contratos[t.con]?.inm)}` : ''}
        {t.costo ? `\n${bs(t.costo)} a cargo del ${t.paga}` : ''}
      </Gris>
      {t.fotos?.length > 0 && (
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {t.fotos.map((f) => (
            <Foto key={f} foto={f} etiqueta="Foto del reporte" style={{ width: 96, height: 96, borderRadius: 12 }} />
          ))}
        </View>
      )}
      <Historial hist={t.hist} />
      {administra && t.estado !== 'resuelto' && (
        <Boton
          tipo="sec"
          texto={t.estado === 'abierto' ? 'Asignar técnico' : 'Marcar resuelto'}
          onPress={() => abrir(t.estado === 'abierto' ? 'Asignar técnico' : 'Cerrar reporte', <Atender t={t} />)}
        />
      )}
    </Panel>
  );
}
/** Lo más reciente primero. */
export const Historial = ({ hist = [] }) => (
  <View style={{ gap: 8 }}>
    {[...hist].reverse().map(([f, texto], i) => (
      <View key={i} style={{ flexDirection: 'row', gap: 12 }}>
        <Gris style={{ width: 88 }}>{fecha(f)}</Gris>
        <Texto tam={14} style={{ flex: 1 }}>
          {texto}
        </Texto>
      </View>
    ))}
  </View>
);
