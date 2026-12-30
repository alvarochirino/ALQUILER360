// Lo primero que ve cada perfil
import { sumaDias } from '@alquiler360/compartido/fechas.js';
import { bs, fecha, mes } from '@alquiler360/compartido/formato.js';
import { Redirect, router } from 'expo-router';
import { View } from 'react-native';
import { Boton, Gris, Kpi, Kpis, Linea, Nota, Panel, Pantalla, Texto } from '../../componentes/base';
import { useMisDatos } from '../../datos/consultas';
import { Acceso } from '../../partes/acceso';
import { Pendientes } from '../../partes/pendientes';

const DIAS_AGENDA = 14;
const PANTALLA = { propietario: Resumen, gestor: Hoy, admin: Admin };

export default function Inicio() {
  const { rol } = useMisDatos();
  if (rol === 'visita') return <Acceso />;
  if (rol === 'inquilino') return <Redirect href="/alquileres" />;
  const Vista = PANTALLA[rol];
  return <Vista />;
}

const Hola = ({ texto }) => (
  <View style={{ gap: 4 }}>
    <Texto peso={700} tam={28} accessibilityRole="header">
      Hola, {useMisDatos().persona.nombre.split(' ')[0]}
    </Texto>
    <Gris tam={16}>{texto}</Gris>
  </View>
);

/** Entradas y salidas confirmadas de los próximos días. */
function Agenda() {
  const { hoy, misEstadias, nombre, titulo } = useMisDatos();
  const hasta = sumaDias(hoy, DIAS_AGENDA);
  const agenda = misEstadias
    .flatMap((e) => [
      ...(e.estado === 'pagada' ? [[e.entrada, 'entra', e]] : []),
      ...(['pagada', 'encurso'].includes(e.estado) ? [[e.salida, 'sale', e]] : []),
    ])
    .filter(([f]) => f >= hoy && f <= hasta)
    .sort((a, b) => a[0].localeCompare(b[0]));
  return (
    <Panel titulo={`Próximos ${DIAS_AGENDA} días`}>
      {agenda.map(([f, tipo, e]) => (
        <Linea
          key={e.id + tipo}
          titulo={`${f === hoy ? 'Hoy' : fecha(f)}: ${tipo} ${nombre(e.inq)}`}
          texto={titulo(e.inm)}
          onPress={() => router.push(`/estadia/${e.id}`)}
        />
      ))}
      {!agenda.length && <Gris>Sin entradas ni salidas confirmadas.</Gris>}
    </Panel>
  );
}

function Resumen() {
  const { hoy, misInmuebles, misContratos, misEstadias, cobrosDe, comisionDe } = useMisDatos();
  const cobros = misContratos.flatMap(cobrosDe);
  const m0 = hoy.slice(0, 7);
  const neto = cobros.filter((x) => x.ini.slice(0, 7) === m0 && x.estado === 'pagado').reduce((a, x) => a + x.k.neto - comisionDe(x.id), 0);
  const mora = cobros.filter((x) => x.estado === 'pendiente' && x.atraso > 0);
  const porFacturar = cobros.filter((x) => x.estado === 'pagado' && !x.facAlq).length;
  const reservas = misEstadias.filter((e) => ['pagada', 'encurso', 'terminada'].includes(e.estado) && e.entrada.slice(0, 7) === m0);
  return (
    <Pantalla>
      <Hola texto={`Así van tus alquileres en ${mes(hoy)}.`} />
      <Kpis>
        <Kpi t="Neto de alquileres" v={bs(neto)} s="este mes, antes de impuestos" tono="g" />
        <Kpi t="Reservas por días" v={bs(reservas.reduce((a, e) => a + e.alquiler, 0))} s="este mes, antes de cargos" />
        <Kpi t="Alquilados" v={`${misInmuebles.filter((p) => p.estado === 'alquilado').length} de ${misInmuebles.length}`} s="inmuebles" />
        <Kpi
          t="En mora"
          v={bs(mora.reduce((a, x) => a + Math.min(x.saldo, x.k.canon), 0))}
          s={`${mora.length} ${mora.length === 1 ? 'cobro' : 'cobros'}`}
          tono={mora.length ? 'mal' : ''}
        />
      </Kpis>
      <Pendientes titulo="Pendientes" />
      {porFacturar > 0 && (
        <Linea
          icono="receipt"
          titulo={`${porFacturar} ${porFacturar === 1 ? 'factura' : 'facturas'} de alquiler por emitir`}
          texto="Registra el número de cada una"
          onPress={() => router.push('/cobros')}
        />
      )}
      <Agenda />
      {!misInmuebles.length && (
        <Nota>Publica tu primer inmueble desde la web: ahí cargas fotos, ubicación en el mapa e inventario. Después lo administras desde aquí.</Nota>
      )}
    </Pantalla>
  );
}

function Hoy() {
  const { d, yo, hoy, misInmuebles, misEstadias } = useMisDatos();
  const porCobrar = Object.values(d.comisiones)
    .filter((c) => c.gestor === yo && !c.pagada)
    .reduce((a, c) => a + c.monto, 0);
  return (
    <Pantalla>
      <Hola texto={`Hoy es ${fecha(hoy)}. Gestionas ${misInmuebles.length} ${misInmuebles.length === 1 ? 'inmueble' : 'inmuebles'}.`} />
      <Kpis>
        <Kpi t="Por cobrar" v={bs(porCobrar)} s="comisiones y reembolsos" tono="g" />
        <Kpi t="Entradas hoy" v={misEstadias.filter((e) => e.estado === 'pagada' && e.entrada === hoy).length} s="huéspedes por recibir" />
        <Kpi
          t="Salidas hoy"
          v={misEstadias.filter((e) => ['pagada', 'encurso'].includes(e.estado) && e.salida === hoy).length}
          s="huéspedes por despedir"
        />
      </Kpis>
      <Pendientes />
      <Agenda />
      {!misInmuebles.length && (
        <Nota>Todavía no gestionas inmuebles. Los propietarios te encuentran por tu nombre al encargar los suyos, y su propuesta aparece aquí.</Nota>
      )}
    </Pantalla>
  );
}

function Admin() {
  return (
    <Pantalla>
      <Hola texto="Administración" />
      <Nota>
        La operación, la cobranza, los pagos y las tarifas se atienden en la web, con pantalla grande. Aquí recibes los avisos y respondes mensajes.
      </Nota>
      <Boton tipo="sec" icono="bell" texto="Ver avisos" onPress={() => router.push('/avisos')} />
    </Pantalla>
  );
}
