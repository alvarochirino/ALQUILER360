// Buscador de inmuebles
import { MODALIDADES, TIPOS, esComercial } from '@alquiler360/compartido/catalogos.js';
import { libre, porDias } from '@alquiler360/compartido/estadias.js';
import { sumaDias } from '@alquiler360/compartido/fechas.js';
import { bs, fecha } from '@alquiler360/compartido/formato.js';
import { router } from 'expo-router';
import { use, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EspacioBarra } from '../../componentes/barra';
import { Acciones, Boton, Chip, Foto, Gris, Icono, Texto, Vacio } from '../../componentes/base';
import { Calendario } from '../../componentes/calendario';
import { Campo, Ficha, Opciones, aNumero } from '../../componentes/formulario';
import { useHoja } from '../../componentes/hoja';
import { LETRA, useColores } from '../../componentes/tema';
import { useMisDatos } from '../../datos/consultas';
import { useFavoritos } from '../../datos/favoritos';
import { Corazon } from '../../partes/corazon';

const LIMPIO = { zona: '', tipo: '', dorm: 0, max: '', amob: false, mascotas: false, fechas: { entrada: '', salida: '' } };
const DIAS_BUSQUEDA = 365;

export default function Explorar() {
  const C = useColores();
  const abajo = use(EspacioBarra) + useSafeAreaInsets().bottom + 32;
  const { d, precioVisto, soloPorDias } = useMisDatos();
  const { abrir } = useHoja();
  const favoritos = useFavoritos();
  const [texto, setTexto] = useState('');
  const [mod, setMod] = useState('');
  const [guardados, setGuardados] = useState(false);
  const [f, setF] = useState(LIMPIO);
  const noche = mod === 'dia';

  const lista = useMemo(() => {
    const t = texto.trim().toLowerCase();
    const max = aNumero(f.max);
    const { entrada, salida } = f.fechas;
    return Object.values(d.inmuebles)
      .filter(
        (p) =>
          p.estado === 'publicado' &&
          (!guardados || favoritos.includes(p.id)) &&
          (!t || `${p.titulo} ${p.zona} ${p.dir} ${p.desc}`.toLowerCase().includes(t)) &&
          (!mod || p.mods.includes(mod)) &&
          (!f.zona || p.zona === f.zona) &&
          (!f.tipo || p.tipo === f.tipo) &&
          p.dorm >= f.dorm &&
          (!f.amob || p.amob) &&
          (!f.mascotas || p.mascotas) &&
          // Un precio por noche no se compara con un tope mensual
          (!max || ((noche || !soloPorDias(p)) && precioVisto(p, noche).monto <= max)) &&
          (!noche || !salida || libre(p.ocupado, entrada, salida)),
      )
      .sort((a, b) => b.nota + b.verificado - a.nota - a.verificado);
  }, [d, texto, mod, guardados, favoritos, f, noche, precioVisto, soloPorDias]);

  const activos = [f.zona, f.tipo, f.dorm, f.max, f.amob, f.mascotas, noche && f.fechas.salida].filter(Boolean).length;
  return (
    <FlatList
      style={{ backgroundColor: C.fondo }}
      data={lista}
      keyExtractor={(p) => p.id}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ padding: 16, paddingBottom: abajo, gap: 24, width: '100%', maxWidth: 720, alignSelf: 'center' }}
      renderItem={({ item }) => <Tarjeta p={item} noche={noche} guardado={favoritos.includes(item.id)} />}
      ListHeaderComponent={
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View
              style={{
                flex: 1,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                borderWidth: 1,
                borderColor: C.borde,
                backgroundColor: C.campo,
                borderRadius: 16,
                paddingHorizontal: 16,
              }}
            >
              <Icono nombre="search" tam={20} color={C.gris} />
              <TextInput
                value={texto}
                onChangeText={setTexto}
                placeholder="Zona, calle o característica"
                placeholderTextColor={C.gris}
                accessibilityLabel="Buscar"
                style={{ flex: 1, minWidth: 0, minHeight: 48, fontSize: 16, fontFamily: LETRA[400], color: C.tinta }}
              />
            </View>
            <Boton
              tipo="sec"
              icono="sliders-horizontal"
              texto={activos ? String(activos) : ''}
              etiqueta={`Filtros, ${activos} activos`}
              onPress={() => abrir('Filtros', <Filtros inicial={f} noche={noche} aplicar={setF} />)}
            />
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginHorizontal: -16 }}
            contentContainerStyle={{ gap: 12, padding: 16, paddingVertical: 12 }}
          >
            {[['', 'Todos'], ...Object.entries(MODALIDADES)].map(([m, t]) => (
              <Ficha key={m} texto={t} activa={mod === m} onPress={() => setMod(m)} />
            ))}
            <Ficha icono="heart" texto="Guardados" activa={guardados} onPress={() => setGuardados(!guardados)} />
          </ScrollView>
          <Gris>
            {lista.length} {lista.length === 1 ? 'inmueble' : 'inmuebles'}
            {noche && f.fechas.salida ? `, libres del ${fecha(f.fechas.entrada)} al ${fecha(f.fechas.salida)}` : ''}
          </Gris>
        </View>
      }
      ListEmptyComponent={
        <Vacio
          icono="search"
          titulo="Nada con esos filtros"
          texto={guardados ? 'Toca el corazón de un inmueble para guardarlo.' : 'Prueba con otra zona o quita un filtro.'}
        />
      }
    />
  );
}

function Filtros({ inicial, noche, aplicar }) {
  const { d, hoy } = useMisDatos();
  const { cerrar } = useHoja();
  const [v, setV] = useState(inicial);
  const cambia = (clave) => (valor) => setV((x) => ({ ...x, [clave]: valor }));
  const zonas = [...new Set(Object.values(d.inmuebles).map((p) => p.zona))].sort();
  const usar = (valores) => () => {
    aplicar(valores);
    cerrar();
  };
  return (
    <>
      {noche && <Calendario rango valor={v.fechas} onCambio={cambia('fechas')} minimo={hoy} maximo={sumaDias(hoy, DIAS_BUSQUEDA)} />}
      <Campo
        etiqueta={noche ? 'Precio máximo por noche (Bs)' : 'Total máximo al mes (Bs)'}
        tipo="monto"
        valor={v.max}
        onCambio={cambia('max')}
        placeholder="Sin límite"
      />
      <Opciones etiqueta="Zona" valor={v.zona} onCambio={cambia('zona')} opciones={[['', 'Todas'], ...zonas.map((z) => [z, z])]} />
      <Opciones etiqueta="Tipo" valor={v.tipo} onCambio={cambia('tipo')} opciones={[['', 'Todos'], ...Object.entries(TIPOS)]} />
      <Opciones
        etiqueta="Dormitorios"
        valor={v.dorm}
        onCambio={cambia('dorm')}
        opciones={[
          [0, 'Todos'],
          [1, '1+'],
          [2, '2+'],
          [3, '3+'],
        ]}
      />
      <Acciones>
        <Ficha rol="checkbox" texto="Amoblado" activa={v.amob} onPress={() => cambia('amob')(!v.amob)} />
        <Ficha rol="checkbox" texto="Acepta mascotas" activa={v.mascotas} onPress={() => cambia('mascotas')(!v.mascotas)} />
      </Acciones>
      <Boton texto="Ver resultados" onPress={usar(v)} />
      <Boton tipo="txt" texto="Quitar filtros" onPress={usar(LIMPIO)} />
    </>
  );
}

function Tarjeta({ p, noche, guardado }) {
  const C = useColores();
  const { precioVisto } = useMisDatos();
  const v = precioVisto(p, noche);
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${p.titulo}, ${bs(v.monto)} ${v.por}`}
        onPress={() => router.push(`/ficha/${p.id}`)}
        style={({ pressed }) => ({ backgroundColor: C.sup, borderRadius: 24, padding: 8, boxShadow: pressed ? C.hundido : C.relieve })}
      >
        <Foto foto={p.fotos[0]} luz="m" style={{ width: '100%', aspectRatio: 16 / 10, borderRadius: 16 }} />
        <View style={{ padding: 12, paddingTop: 20, gap: 8 }}>
          <Texto>
            <Texto peso={700} tam={24}>
              {bs(v.monto)}
            </Texto>{' '}
            <Gris>{v.por}</Gris>
          </Texto>
          <Texto peso={600}>{p.titulo}</Texto>
          <Gris>
            {p.zona}, {esComercial(p) ? TIPOS[p.tipo] : `${p.dorm} dorm.`}, {p.banos} {p.banos > 1 ? 'baños' : 'baño'}, {p.m2} m²
          </Gris>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {p.verificado && <Chip estado={['Verificado', 'ok']} />}
            {p.amob && <Chip estado={['Amoblado']} />}
            {porDias(p) && <Chip estado={['Por días']} />}
            {p.mods.includes('opcion') && <Chip estado={['Opción a compra']} />}
          </View>
        </View>
      </Pressable>
      <Corazon id={p.id} guardado={guardado} style={{ position: 'absolute', top: 16, right: 16 }} />
    </View>
  );
}
