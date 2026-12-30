// Ficha de un inmueble: precio, fechas libres, ubicación y cómo pedirlo
import {
  CONDICIONES,
  ESTADOS_OBJ,
  HORAS_VISITA,
  MODALIDADES,
  SERVICIOS,
  TIPOS,
  esComercial,
  esFotoDeMuestra,
} from '@alquiler360/compartido/catalogos.js';
import { ESTADOS_INMUEBLE } from '@alquiler360/compartido/estados.js';
import { cancelacionDe, textoPolitica, costosEstadia, modsMensuales, porDias } from '@alquiler360/compartido/estadias.js';
import { sumaDias } from '@alquiler360/compartido/fechas.js';
import { bs, fecha, porcentaje } from '@alquiler360/compartido/formato.js';
import { CATLUG, distancia, masCercanos } from '@alquiler360/compartido/lugares.js';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Linking, Platform, ScrollView, View, useWindowDimensions } from 'react-native';
import { Acciones, Avatar, Boton, Chip, Fila, Foto, Gris, Icono, Linea, Nota, Panel, Pantalla, Texto } from '../../componentes/base';
import { Calendario } from '../../componentes/calendario';
import { Campo, Opciones, aNumero, exigir, useFormulario } from '../../componentes/formulario';
import { useLuz } from '../../componentes/foto';
import { useHoja } from '../../componentes/hoja';
import { useColores } from '../../componentes/tema';
import { SERVIDOR } from '../../datos/api';
import { useMisDatos } from '../../datos/consultas';
import { useFavoritos } from '../../datos/favoritos';
import { Corazon } from '../../partes/corazon';
import { Reservar } from '../../partes/estadia';
import { NoDisponible } from '../../partes/permisos';

const CERCA = 4; // km
let lugares = null; // se piden una sola vez

const abrirMapa = (p) => {
  const punto = `${p.lat},${p.lng}`;
  Linking.openURL(
    Platform.OS === 'android'
      ? `geo:${punto}?q=${punto}(${encodeURIComponent(p.titulo)})`
      : `https://www.google.com/maps/search/?api=1&query=${punto}`,
  );
};

function Cercanos({ p }) {
  const [lista, setLista] = useState(lugares);
  useEffect(() => {
    if (lugares) return;
    fetch(`${SERVIDOR}/mapa/lugares.json`)
      .then((r) => r.json())
      .then((l) => setLista((lugares = l)))
      .catch(() => {}); // es un dato de apoyo: sin conexión la ficha se ve igual
  }, []);
  const cerca = lista ? masCercanos(p, lista).filter((x) => x.d < CERCA) : [];
  return (
    <Panel titulo="Ubicación">
      <Gris>{p.dir}</Gris>
      <Boton tipo="sec" icono="map-pin" texto="Abrir en el mapa" onPress={() => abrirMapa(p)} />
      <View>
        {cerca.map((x) => (
          <Linea key={x.c} icono={CATLUG[x.c][0]} titulo={x.n} texto={CATLUG[x.c][1]} derecha={<Texto peso={600}>{distancia(x.d)}</Texto>} />
        ))}
      </View>
    </Panel>
  );
}

/** Galería: el marco proyecta la luz de la primera foto y, al bajar, las fotos se mueven más lento que la pantalla. */
function Galeria({ p, y }) {
  const { width } = useWindowDimensions();
  const boxShadow = useLuz(p.fotos[0], 'm');
  const ancho = Math.min(width - 32, 688);
  const alto = Math.round(ancho * 0.75);
  const translateY = y.interpolate({ inputRange: [16, alto + 16], outputRange: [0, alto * 0.35], extrapolate: 'clamp' });
  return (
    <View style={{ gap: 16 }}>
      <View style={{ borderRadius: 24, boxShadow }}>
        <View style={{ height: alto, borderRadius: 24, overflow: 'hidden' }}>
          <Animated.View style={{ transform: [{ translateY }] }}>
            <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} accessibilityLabel={`${p.fotos.length} fotos`}>
              {p.fotos.map((f, i) => (
                <Foto key={f + i} foto={f} grande etiqueta={`Foto ${i + 1} de ${p.titulo}`} style={{ width: ancho, height: alto }} />
              ))}
            </ScrollView>
          </Animated.View>
        </View>
      </View>
      {p.fotos.length > 1 && (
        <Gris>
          {p.fotos.length} fotos, desliza para verlas.{esFotoDeMuestra(p.fotos[0]) && ' Imágenes referenciales, generadas por computadora.'}
          {esFotoDeMuestra(p.fotos[0]) && !p.amob && ' Se alquila sin amoblar.'}
        </Gris>
      )}
    </View>
  );
}

export default function Ficha() {
  const { id } = useLocalSearchParams();
  const { d, yo, rol, tarifas, costos, esMio, soloPorDias } = useMisDatos();
  const { abrir, aviso } = useHoja();
  const favoritos = useFavoritos();
  const C = useColores();
  const p = d.inmuebles[id];
  if (!p) return <NoDisponible icono="house" titulo="Este inmueble ya no existe" texto="Puede haberse alquilado o retirado." />;

  const k = costos(p.canon, p.expensas);
  const dias = porDias(p);
  const mensual = !soloPorDias(p);
  const abierta = !esMio(id) && rol !== 'admin' && p.estado === 'publicado';
  const dueno = d.usuarios[p.dueno];
  const gestor = d.usuarios[p.gestor];
  /** Solo un inquilino puede pedir: a los demás se les explica. */
  const pedir = (titulo, contenido) => () => {
    if (rol === 'inquilino') return abrir(titulo, contenido);
    aviso(yo ? 'Para pedir un inmueble entra con una cuenta de inquilino.' : 'Entra con tu cuenta para continuar.');
    if (!yo) router.dismissTo('/');
  };
  const solicitar = () => {
    if (Object.values(d.solicitudes).some((s) => s.inm === id && s.inq === yo && s.estado === 'enviada'))
      return aviso('Ya enviaste una solicitud para este inmueble.');
    pedir('Solicitar alquiler', <Solicitar p={p} />)();
  };
  const reservar = pedir('Reservar por días', <Reservar p={p} />);
  return (
    <Pantalla
      portada={(y) => <Galeria p={p} y={y} />}
      pie={
        abierta && (
          <>
            <View style={{ flex: 1 }}>
              <Texto peso={700} tam={20}>
                {bs(dias ? p.precioDia : k.totalInq)}
              </Texto>
              <Gris>{dias ? `por noche${mensual ? `, ${bs(k.totalInq)} al mes` : ''}` : 'total al mes'}</Gris>
            </View>
            <Boton texto={dias ? 'Reservar' : 'Solicitar'} onPress={dias ? reservar : solicitar} />
          </>
        )
      }
    >
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
        <View style={{ flex: 1, gap: 8 }}>
          <Texto peso={700} tam={24} accessibilityRole="header">
            {p.titulo}
          </Texto>
          <Gris>
            {p.zona}, {TIPOS[p.tipo].toLowerCase()}
            {esComercial(p) ? '' : `, ${p.dorm} dorm.`}, {p.banos} {p.banos > 1 ? 'baños' : 'baño'}, {p.m2} m²
            {p.parq ? `, ${p.parq} ${p.parq > 1 ? 'parqueos' : 'parqueo'}` : ''}
          </Gris>
        </View>
        <Corazon id={id} guardado={favoritos.includes(id)} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Chip estado={p.verificado ? ['Ficha verificada', 'ok'] : ['Pendiente de verificación', 'esp']} />
        {p.estado !== 'publicado' && <Chip estado={ESTADOS_INMUEBLE[p.estado]} />}
        {p.amob && <Chip estado={['Amoblado']} />}
        {p.mascotas && <Chip estado={['Mascotas']} />}
        {p.mods.map((m) => (
          <Chip key={m} estado={[MODALIDADES[m]]} />
        ))}
      </View>
      <Texto>{p.desc}</Texto>

      {dias && (
        <Panel titulo="Por días o semanas">
          <View>
            <Fila t="Por noche" v={bs(p.precioDia)} />
            {p.precioSemana > 0 && <Fila t="Por semana" v={bs(p.precioSemana)} />}
            <Fila
              t={`Servicio de plataforma (${porcentaje(tarifas.servicio)})`}
              v={`${bs(costosEstadia(p.precioDia, 0, tarifas).servicio)} por noche`}
            />
            {p.deposito > 0 && <Fila t="Depósito, se devuelve" v={bs(p.deposito)} />}
            <Fila t="Personas" v={`hasta ${p.capacidad}`} />
            <Fila t="Entrada y salida" v={`${p.horaEntrada} y ${p.horaSalida}`} />
          </View>
          <Gris>{textoPolitica(cancelacionDe(p, tarifas))}</Gris>
          {abierta && <Boton icono="calendar" texto="Ver fechas y reservar" onPress={reservar} />}
        </Panel>
      )}
      {mensual && (
        <Panel titulo="Por meses">
          <View>
            <Fila t="Alquiler" v={bs(p.canon)} />
            {p.expensas > 0 && <Fila t="Expensas" v={bs(p.expensas)} />}
            <Fila t={`Servicio de plataforma (${porcentaje(tarifas.servicio)})`} v={bs(k.inq.servicio)} />
            {k.inq.seguro > 0 && <Fila t="Seguro del inquilino" v={bs(k.inq.seguro)} />}
            <Fila t="Total al mes" v={bs(k.totalInq)} tono="tot" />
            <Fila t="Garantía, se devuelve" v={bs(p.canon * p.garantia)} />
            <Fila t="Para entrar" v={bs(k.totalInq + p.canon * p.garantia)} />
          </View>
          <Gris>
            Disponible desde el {fecha(p.disponible)}. Mínimo {p.minMeses} {p.minMeses === 1 ? 'mes' : 'meses'}.
          </Gris>
          {abierta && <Boton tipo={dias ? 'sec' : 'pri'} texto="Solicitar por meses" onPress={solicitar} />}
        </Panel>
      )}
      {abierta && <Boton tipo="sec" icono="eye" texto="Pedir una visita" onPress={pedir('Pedir una visita', <Visita p={p} />)} />}
      {!abierta && !esMio(id) && rol !== 'admin' && <Nota>No recibe solicitudes por ahora.</Nota>}

      <View style={{ gap: 12 }}>
        {[
          [dueno, 'Propietario'],
          [gestor, 'Gestor, te atiende y te recibe'],
        ]
          .filter(([u]) => u)
          .map(([u, papel]) => (
            <View key={u.id} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <Avatar nombre={u.nombre} />
              <View style={{ flex: 1 }}>
                <Texto peso={600}>{u.nombre}</Texto>
                <Gris>
                  {papel}
                  {u.verif ? ', identidad verificada' : ''}
                </Gris>
              </View>
            </View>
          ))}
      </View>
      <Cercanos p={p} />
      <Panel titulo="Servicios y comodidades">
        {p.serv.map((s) => (
          <View key={s} style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <Icono nombre="check" tam={20} color={C.ok} />
            <Texto>{SERVICIOS[s]}</Texto>
          </View>
        ))}
      </Panel>
      <Panel titulo="Estado físico">
        <View>
          {Object.entries(CONDICIONES).map(([c, t]) => (
            <Fila key={c} t={t} v={`${p.cond[c]} de 5`} />
          ))}
        </View>
      </Panel>
      {p.mods.includes('opcion') && p.opcion && (
        <Panel titulo="Opción a compra">
          <Texto>
            El {porcentaje(p.opcion.abono)} de cada alquiler pagado se abona al precio de {bs(p.opcion.precio)}, durante un máximo de {p.opcion.plazo}{' '}
            meses.
          </Texto>
        </Panel>
      )}
      {p.inventario.length > 0 && (
        <Panel titulo="Inventario incluido">
          <View>
            {p.inventario.map((o) => (
              <Fila key={o.id} t={`${o.cant > 1 ? o.cant + ' × ' : ''}${o.obj}, ${o.amb.toLowerCase()}`} v={ESTADOS_OBJ[o.estado]} />
            ))}
          </View>
        </Panel>
      )}
    </Pantalla>
  );
}

function Solicitar({ p }) {
  const { hoy, persona, precio, enviar } = useMisDatos();
  const { cerrar, aviso } = useHoja();
  const desde = p.disponible > hoy ? p.disponible : hoy;
  const mods = modsMensuales(p);
  const [v, cambia] = useFormulario({ modalidad: mods[0], meses: String(Math.max(p.minMeses, 12)), desde, personas: '1', mensaje: '' });
  return (
    <>
      <Texto>
        {p.titulo}. Total de {bs(precio(p))} al mes.
      </Texto>
      {mods.length > 1 && (
        <Opciones etiqueta="Modalidad" valor={v.modalidad} onCambio={cambia('modalidad')} opciones={mods.map((m) => [m, MODALIDADES[m]])} />
      )}
      <Campo etiqueta={`Meses (mínimo ${p.minMeses})`} tipo="entero" valor={v.meses} onCambio={cambia('meses')} maximo={2} />
      <Texto peso={600} tam={14}>
        Desde el {fecha(v.desde)}
      </Texto>
      <Calendario valor={v.desde} onCambio={cambia('desde')} minimo={desde} />
      <Campo etiqueta="Personas" tipo="entero" valor={v.personas} onCambio={cambia('personas')} maximo={2} />
      <Campo etiqueta="Preséntate en una o dos líneas" valor={v.mensaje} onCambio={cambia('mensaje')} largo maximo={500} />
      <Gris>
        El propietario{p.gestor ? ' y su gestor verán' : ' verá'} tu ingreso declarado, tu reputación ({persona.rep.nota}, nivel {persona.rep.nivel})
        y tu mensaje.
      </Gris>
      <Boton
        texto="Enviar solicitud"
        onPress={async () => {
          exigir(v.mensaje.trim(), 'Preséntate en una o dos líneas.');
          await enviar('POST', '/solicitudes', { ...v, inmueble: p.id, meses: aNumero(v.meses), personas: aNumero(v.personas) });
          cerrar();
          router.dismissTo('/alquileres');
          aviso('Solicitud enviada.');
        }}
      />
    </>
  );
}

function Visita({ p }) {
  const { hoy, enviar } = useMisDatos();
  const { cerrar, aviso } = useHoja();
  const [v, cambia] = useFormulario({ fecha: sumaDias(hoy, 1), hora: '17:00' });
  return (
    <>
      <Calendario valor={v.fecha} onCambio={cambia('fecha')} minimo={hoy} />
      <Opciones etiqueta="Hora" valor={v.hora} onCambio={cambia('hora')} opciones={HORAS_VISITA.map((h) => [h, h])} />
      <Acciones>
        <Boton
          texto={`Pedir visita, ${fecha(v.fecha)} a las ${v.hora}`}
          onPress={async () => {
            await enviar('POST', '/visitas', { inmueble: p.id, ...v });
            cerrar();
            aviso('Visita pedida. Te avisaremos cuando la confirmen.');
          }}
        />
      </Acciones>
    </>
  );
}
