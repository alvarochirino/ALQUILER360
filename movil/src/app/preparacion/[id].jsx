// Lista para dejar un inmueble listo: tareas, fotos, insumos y daños
import { ESTADOS_PREPARACION } from '@alquiler360/compartido/estados.js';
import { bs, fecha } from '@alquiler360/compartido/formato.js';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { Acciones, Avance, Boton, Chip, Cita, Fila, Foto, Gris, Icono, Panel, Pantalla, Seccion, Texto, Titulo } from '../../componentes/base';
import { Campo, Fotos, aNumero } from '../../componentes/formulario';
import { useHoja } from '../../componentes/hoja';
import { useColores } from '../../componentes/tema';
import { useMisDatos } from '../../datos/consultas';
import { NoDisponible } from '../../partes/permisos';

const MAXIMO_FOTOS = 12;

export default function Preparacion() {
  const C = useColores();
  const { id } = useLocalSearchParams();
  const { d, yo, esMio, encargoDe, nombre, enviar } = useMisDatos();
  const { aviso } = useHoja();
  const [marcando, setMarcando] = useState('');
  const [v, setV] = useState({}); // lo escrito; lo demás sale de los datos guardados
  const l = d.preparaciones[id];
  const p = d.inmuebles[l?.inm];
  if (!p || !(esMio(l.inm) || l.responsable === yo)) return <NoDisponible icono="sparkles" titulo="No encontramos esa preparación" />;

  const lista = l.estado === 'lista';
  const edita = !lista && [l.responsable, p.dueno].includes(yo);
  const hechas = l.tareas.filter((t) => t.hecha).length;
  const insumos = d.insumos[l.inm] || [];
  const estadia = d.estadias[l.estadia];
  const encargo = encargoDe(l.inm);
  const esGestor = encargo?.estado === 'activo' && encargo.gestor === l.responsable;
  const honorario = lista ? l.honorario : esGestor ? (l.base * encargo.preparacion) / 100 : 0;
  const cambia = (clave) => (valor) => setV((x) => ({ ...x, [clave]: valor }));
  const valor = (clave, guardado) => v[clave] ?? String(guardado ?? '');

  const marcar = async (t) => {
    setMarcando(t.id);
    try {
      await enviar('PATCH', `/preparaciones/${id}`, { tareas: { [t.id]: !t.hecha } });
    } catch (error) {
      aviso(error.message);
    }
    setMarcando('');
  };
  const terminar = async () => {
    await enviar('POST', `/preparaciones/${id}/terminar`, {
      insumos: Object.fromEntries(insumos.map((x) => [x.id, Math.max(0, Math.round(aNumero(valor(x.id, x.stock))))])),
      gastos: aNumero(valor('gastos', l.gastos)),
      danos: aNumero(valor('danos', 0)),
      nota: valor('nota', l.nota),
    });
    aviso('Inmueble listo para la siguiente persona.');
  };
  return (
    <Pantalla>
      <View style={{ gap: 8 }}>
        <Titulo tam={24}>{p.titulo}</Titulo>
        <Gris>{p.dir}</Gris>
        <Chip estado={ESTADOS_PREPARACION[l.estado]} />
      </View>
      <Avance parte={hechas / l.tareas.length} />
      <Seccion titulo={`${hechas} de ${l.tareas.length} tareas`}>
        {l.tareas.map((t) => (
          <Pressable
            key={t.id}
            disabled={!edita || !!marcando}
            onPress={() => marcar(t)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: t.hecha, disabled: !edita }}
            aria-checked={t.hecha}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              minHeight: 56,
              backgroundColor: t.hecha ? C.okF : C.sup,
              boxShadow: t.hecha ? undefined : C.relieveS, // al completarla deja de sobresalir
              borderRadius: 16,
              padding: 16,
            }}
          >
            {marcando === t.id ? (
              <ActivityIndicator color={C.pri} size="small" />
            ) : (
              <View
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 8,
                  borderWidth: 2,
                  borderColor: t.hecha ? C.ok : C.gris,
                  backgroundColor: t.hecha ? C.ok : 'transparent',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {t.hecha && <Icono nombre="check" tam={16} color={C.priT} />}
              </View>
            )}
            <Texto style={{ flex: 1 }}>{t.texto}</Texto>
          </Pressable>
        ))}
      </Seccion>
      {edita && (
        <>
          <Panel titulo="Fotos">
            <Fotos
              fotos={l.fotos}
              maximo={MAXIMO_FOTOS}
              onCambio={(fotos) => enviar('PATCH', `/preparaciones/${id}`, { fotos }).catch((error) => aviso(error.message))}
            />
          </Panel>
          <Panel titulo="Material higiénico e insumos">
            {insumos.length ? (
              <Gris>Escribe cuánto hay ahora. Para terminar, cada uno debe llegar a su mínimo.</Gris>
            ) : (
              <Gris>Este inmueble no tiene una lista de insumos. Puedes crearla en Inmuebles.</Gris>
            )}
            {insumos.map((x) => (
              <Campo
                key={x.id}
                etiqueta={`${x.nombre}, mínimo ${x.minimo}`}
                tipo="entero"
                valor={valor(x.id, x.stock)}
                onCambio={cambia(x.id)}
                maximo={3}
              />
            ))}
            <Campo
              etiqueta={esGestor ? 'Compras por reembolsar (Bs)' : 'Compras (Bs)'}
              tipo="monto"
              valor={valor('gastos', l.gastos)}
              onCambio={cambia('gastos')}
            />
            {estadia && (
              <Campo
                etiqueta={`Daños a descontar del depósito de ${bs(estadia.deposito)}`}
                tipo="monto"
                valor={valor('danos', 0)}
                onCambio={cambia('danos')}
              />
            )}
            <Campo
              etiqueta={estadia ? 'Nota (si hay daños, el huésped la verá)' : 'Nota'}
              valor={valor('nota', l.nota)}
              onCambio={cambia('nota')}
              largo
              maximo={400}
            />
            <Boton icono="check" texto="Dejar listo" onPress={terminar} />
          </Panel>
        </>
      )}
      {!edita && l.fotos.length > 0 && (
        <Panel titulo="Fotos">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {l.fotos.map((f, i) => (
              <Foto key={f} foto={f} etiqueta={`Foto ${i + 1} de la preparación`} style={{ width: 104, height: 104, borderRadius: 12 }} />
            ))}
          </View>
        </Panel>
      )}
      <Panel>
        <View>
          <Fila t="Responsable" v={nombre(l.responsable)} />
          <Fila t="Abierta el" v={fecha(l.fecha)} />
          {lista && <Fila t="Terminada el" v={fecha(l.terminada)} />}
          {honorario > 0 && <Fila t="Honorario del gestor" v={bs(honorario)} />}
          {lista && l.gastos > 0 && <Fila t="Compras" v={bs(l.gastos)} />}
        </View>
        {lista && !!l.nota && <Cita>{l.nota}</Cita>}
        <Acciones>
          {estadia && <Boton tipo="txt" texto="Ver la reserva" onPress={() => router.push(`/estadia/${estadia.id}`)} />}
          {d.contratos[l.contrato] && <Boton tipo="txt" texto="Ver el contrato" onPress={() => router.push(`/contrato/${l.contrato}`)} />}
        </Acciones>
      </Panel>
    </Pantalla>
  );
}
