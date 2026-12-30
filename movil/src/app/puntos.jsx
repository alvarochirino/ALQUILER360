// Reputación, puntos y premios del inquilino
import { PREMIOS } from '@alquiler360/compartido/catalogos.js';
import { fecha, numero } from '@alquiler360/compartido/formato.js';
import { View } from 'react-native';
import { Avance, Boton, Gris, Linea, Panel, Pantalla, Seccion, Texto } from '../componentes/base';
import { useHoja } from '../componentes/hoja';
import { useMisDatos } from '../datos/consultas';
import { SoloRol } from '../partes/permisos';

function Puntos() {
  const { d, yo, persona, enviar } = useMisDatos();
  const { aviso } = useHoja();
  const r = persona.rep;
  const canjes = Object.values(d.canjes).filter((x) => x.inq === yo);
  return (
    <Pantalla>
      <Panel titulo={`Nivel ${r.nivel}, nota ${r.nota}`}>
        {r.partes.map(([t, v, peso]) => (
          <View key={t} style={{ gap: 4 }}>
            <Gris>
              {t}, pesa {peso}%
            </Gris>
            <Avance parte={v / 100} />
          </View>
        ))}
        <Gris>Los propietarios ven este resumen solo cuando envías una solicitud.</Gris>
      </Panel>
      <Seccion titulo={`Premios: tienes ${numero(r.puntos)} puntos`}>
        {PREMIOS.map((p) => (
          <Panel key={p.id}>
            <Texto peso={700}>{p.nombre}</Texto>
            <Gris>{p.detalle}</Gris>
            <Boton
              tipo={r.puntos >= p.puntos ? 'pri' : 'sec'}
              icono="gift"
              texto={`${numero(p.puntos)} puntos`}
              etiqueta={`Canjear ${p.nombre} por ${numero(p.puntos)} puntos`}
              onPress={async () => {
                if (r.puntos < p.puntos) return aviso(`Te faltan ${numero(p.puntos - r.puntos)} puntos.`);
                const { usado } = await enviar('POST', `/premios/${p.id}/canjear`);
                aviso(usado ? 'Premio aplicado a tu próximo pago.' : 'Premio canjeado. El equipo te contactará para entregarlo.');
              }}
            />
          </Panel>
        ))}
      </Seccion>
      {canjes.length > 0 && (
        <Panel titulo="Canjeados">
          {canjes.map((x) => (
            <Linea key={x.id} titulo={x.nombre} texto={fecha(x.fecha)} chip={x.usado ? ['Entregado', 'ok'] : ['Por entregar', 'esp']} />
          ))}
        </Panel>
      )}
    </Pantalla>
  );
}
export default SoloRol(['inquilino'], Puntos);
