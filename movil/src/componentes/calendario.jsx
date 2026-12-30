// Calendario propio: elige un día o un rango de noches y muestra las ocupadas.
import { libre } from '@alquiler360/compartido/estadias.js';
import { difDias, sumaDias, sumaMeses } from '@alquiler360/compartido/fechas.js';
import { fecha, mes } from '@alquiler360/compartido/formato.js';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { porTema, useColores } from './tema';
import { Gris, Icono, Texto } from './texto';

const DIAS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const primero = (dia) => dia.slice(0, 8) + '01';

/**
 * @param rango true: valor es { entrada, salida }; false: valor es "AAAA-MM-DD"
 * @param ocupado [[entrada, salida]] noches tomadas; el día de salida se puede entrar
 */
export function Calendario({ valor, onCambio, minimo, maximo, rango, ocupado = [] }) {
  const C = useColores();
  const e = estilos(C);
  const { entrada, salida } = rango ? valor : { entrada: valor };
  const [visto, setVisto] = useState(primero(entrada || minimo));
  const eligeSalida = rango && entrada && !salida;
  const tomado = (dia) => ocupado.some(([a, b]) => dia >= a && dia < b);
  const permitido = (dia) =>
    dia >= minimo && (!maximo || dia <= maximo) && (!tomado(dia) || (eligeSalida && dia > entrada && libre(ocupado, entrada, dia)));
  const elegir = (dia) => {
    if (!rango) return onCambio(dia);
    onCambio(eligeSalida && dia > entrada ? { entrada, salida: dia } : { entrada: dia, salida: '' });
  };
  const corrido = (new Date(visto + 'T12:00:00Z').getUTCDay() + 6) % 7;
  const dias = Array.from({ length: difDias(visto, sumaMeses(visto, 1)) }, (_, i) => sumaDias(visto, i));
  return (
    <View style={e.caja}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Flecha nombre="chevron-left" etiqueta="Mes anterior" onPress={() => setVisto(sumaMeses(visto, -1))} oculta={visto <= primero(minimo)} />
        <Texto peso={700} accessibilityLiveRegion="polite">
          {mes(visto).replace(/^./, (l) => l.toUpperCase())}
        </Texto>
        <Flecha
          nombre="chevron-right"
          etiqueta="Mes siguiente"
          onPress={() => setVisto(sumaMeses(visto, 1))}
          oculta={!!maximo && sumaMeses(visto, 1) > maximo}
        />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {DIAS.map((x, i) => (
          <View key={i} style={e.dia}>
            <Gris tam={12}>{x}</Gris>
          </View>
        ))}
        {Array.from({ length: corrido }, (_, i) => (
          <View key={'v' + i} style={e.dia} />
        ))}
        {dias.map((dia) => {
          const extremo = dia === entrada || dia === salida;
          const dentro = salida && dia > entrada && dia < salida;
          const puede = permitido(dia);
          return (
            <Pressable
              key={dia}
              disabled={!puede}
              onPress={() => elegir(dia)}
              accessibilityRole="button"
              accessibilityLabel={fecha(dia) + (tomado(dia) ? ', ocupado' : '')}
              accessibilityState={{ selected: extremo, disabled: !puede }}
              style={[e.dia, dentro && { backgroundColor: C.sup2 }, extremo && { backgroundColor: C.pri, borderRadius: 12 }]}
            >
              <Texto
                tam={14}
                peso={extremo ? 700 : 400}
                color={extremo ? C.priT : puede ? C.tinta : C.borde}
                style={tomado(dia) && !extremo && { textDecorationLine: 'line-through' }}
              >
                {+dia.slice(8)}
              </Texto>
            </Pressable>
          );
        })}
      </View>
      {rango && (
        <Gris>
          {eligeSalida
            ? `Entrada el ${fecha(entrada)}. Ahora elige el día de salida.`
            : ocupado.length
              ? 'Los días tachados ya están reservados.'
              : 'Toca el día de entrada y luego el de salida.'}
        </Gris>
      )}
    </View>
  );
}
const Flecha = ({ nombre, etiqueta, onPress, oculta }) => (
  <Pressable
    onPress={onPress}
    disabled={oculta}
    accessibilityRole="button"
    accessibilityLabel={etiqueta}
    style={{ padding: 12, opacity: oculta ? 0.2 : 1 }}
  >
    <Icono nombre={nombre} />
  </Pressable>
);
const estilos = porTema((C) => ({
  caja: { backgroundColor: C.sup2, borderRadius: 16, padding: 8, gap: 8 },
  dia: { width: `${100 / 7}%`, height: 40, alignItems: 'center', justifyContent: 'center' },
}));
