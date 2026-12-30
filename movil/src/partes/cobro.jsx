// Cobros mensuales: pagar, acordar, gestionar la mora y registrar la factura
import { GESTIONES_MORA } from '@alquiler360/compartido/catalogos.js';
import { DIAS_ENTRE_CUOTAS, etapaMora } from '@alquiler360/compartido/cobros.js';
import { estadoCobro } from '@alquiler360/compartido/estados.js';
import { sumaDias } from '@alquiler360/compartido/fechas.js';
import { bs, fecha, mes } from '@alquiler360/compartido/formato.js';
import { View } from 'react-native';
import { Acciones, Boton, Chip, Cita, Fila, Gris, Panel, Texto, Titulo } from '../componentes/base';
import { Calendario } from '../componentes/calendario';
import { Campo, Opciones, exigir, useFormulario } from '../componentes/formulario';
import { useHoja } from '../componentes/hoja';
import { useMisDatos } from '../datos/consultas';
import { Pago, nombreCanal } from './pago';

const DIAS_PRIMERA_CUOTA = 45;
const GESTION_POR_ETAPA = { 1: 'Recordatorio', 2: 'Llamada', 3: 'Propuesta de acuerdo', 4: 'Derivar a asistencia legal' };

const conMayuscula = (t) => t[0].toUpperCase() + t.slice(1);
const textoAcuerdo = ({ estado, acuerdo }) =>
  acuerdo.estado === 'aceptado' && estado !== 'pagado'
    ? `Acuerdo: cuota ${Math.min(acuerdo.cuotas, (acuerdo.pagadas || 0) + 1)} de ${acuerdo.cuotas}`
    : `Acuerdo: ${acuerdo.estado}`;

/** [[concepto, monto, tono]] de lo que paga el inquilino. */
const lineas = (x) =>
  [
    [x.parte < 1 ? 'Alquiler, por los días hasta la salida' : 'Alquiler', bs(x.k.canon)],
    x.k.inq.expensas > 0 && ['Expensas', bs(x.k.inq.expensas)],
    ['Servicio de plataforma', bs(x.k.inq.servicio)],
    x.k.inq.seguro > 0 && ['Seguro del inquilino', bs(x.k.inq.seguro)],
    x.recargo > 0 && ['Recargo por atraso', bs(x.recargo)],
    x.recargoAbonado > 0 && ['Recargo de cuotas anteriores', bs(x.recargoAbonado)],
    x.descuento > 0 && ['Premio aplicado', '− ' + bs(x.descuento)],
    ['Total', bs(x.total), 'tot'],
    x.estado !== 'pagado' && x.abonado > 0 && ['Ya abonado', '− ' + bs(x.abonado)],
  ].filter(Boolean);

function Acuerdo({ x }) {
  const { hoy, enviar } = useMisDatos();
  const { cerrar, aviso } = useHoja();
  const [v, cambia] = useFormulario({ cuotas: 2, fecha: sumaDias(hoy, 7), mensaje: '' });
  return (
    <>
      <Texto>
        Debes {bs(x.saldo)} de {mes(x.ini)}. Si el propietario acepta, se detiene el recargo y pagas una cuota cada {DIAS_ENTRE_CUOTAS} días desde la
        primera fecha.
      </Texto>
      <Opciones
        etiqueta="En cuántas partes"
        valor={v.cuotas}
        onCambio={cambia('cuotas')}
        opciones={[
          [1, 'Una sola'],
          [2, 'Dos'],
          [3, 'Tres'],
        ]}
      />
      <Texto peso={600} tam={14}>
        Primera fecha: {fecha(v.fecha)}
      </Texto>
      <Calendario valor={v.fecha} onCambio={cambia('fecha')} minimo={hoy} maximo={sumaDias(hoy, DIAS_PRIMERA_CUOTA)} />
      <Campo etiqueta="Explica tu situación" valor={v.mensaje} onCambio={cambia('mensaje')} largo maximo={400} />
      <Boton
        texto="Enviar propuesta"
        onPress={async () => {
          await enviar('POST', `/cobros/${x.id}/acuerdo`, v);
          cerrar();
          aviso('Propuesta enviada.');
        }}
      />
    </>
  );
}
function ResponderAcuerdo({ x }) {
  const { nombre, enviar } = useMisDatos();
  const { cerrar, aviso } = useHoja();
  const a = x.acuerdo;
  const responder = (acepta) => async () => {
    await enviar('POST', `/cobros/${x.id}/acuerdo/respuesta`, { acepta });
    cerrar();
    aviso(acepta ? 'Acuerdo aceptado, el recargo se detiene.' : 'Se avisó al inquilino.');
  };
  return (
    <>
      <Fila t="Inquilino" v={nombre(x.contrato.inq)} />
      <Fila t="Deuda" v={bs(x.saldo)} />
      <Fila t="Cuotas" v={a.cuotas > 1 ? `${a.cuotas} de ${bs(x.saldo / a.cuotas)}, cada ${DIAS_ENTRE_CUOTAS} días` : 'Un solo pago'} />
      <Fila t="Primera fecha" v={fecha(a.fecha)} />
      {!!a.msg && <Cita>{a.msg}</Cita>}
      <Boton texto="Aceptar acuerdo" onPress={responder(true)} />
      <Boton tipo="sec" texto="No aceptar" onPress={responder(false)} />
    </>
  );
}
function Gestionar({ x }) {
  const { nombre, enviar } = useMisDatos();
  const { cerrar, aviso } = useHoja();
  const etapa = etapaMora(x.atraso);
  const [v, cambia] = useFormulario({
    tipo: GESTION_POR_ETAPA[etapa.n],
    mensaje: `Hola ${nombre(x.contrato.inq).split(' ')[0]}, el alquiler de ${mes(x.ini)} sigue pendiente. Si necesitas un plan de pagos, puedes proponerlo desde la app.`,
  });
  return (
    <>
      <Fila t="Etapa" v={`${etapa.t}, ${x.atraso} días`} />
      <Fila t="Saldo con recargo" v={bs(x.saldo)} />
      <Opciones etiqueta="Acción" valor={v.tipo} onCambio={cambia('tipo')} opciones={GESTIONES_MORA.map((t) => [t, t])} />
      <Campo etiqueta="Mensaje para el inquilino" valor={v.mensaje} onCambio={cambia('mensaje')} largo maximo={500} />
      <Boton
        texto="Registrar y enviar"
        onPress={async () => {
          exigir(v.mensaje.trim(), 'Escribe el mensaje.');
          await enviar('POST', `/cobros/${x.id}/gestiones`, v);
          cerrar();
          aviso('Gestión registrada y mensaje enviado al inquilino.');
        }}
      />
    </>
  );
}
function Factura({ x }) {
  const { d, nombre, enviar } = useMisDatos();
  const { cerrar, aviso } = useHoja();
  const [v, cambia] = useFormulario({ numero: '' });
  return (
    <>
      <Texto>
        Emítela por {bs(x.k.canon)} a nombre de {nombre(x.contrato.inq)}, con el detalle: “Alquiler de {mes(x.ini)}, {d.inmuebles[x.contrato.inm].dir}
        ”.
      </Texto>
      <Campo etiqueta="Número de factura" tipo="entero" valor={v.numero} onCambio={cambia('numero')} maximo={20} />
      <Boton
        texto="Registrar"
        onPress={async () => {
          exigir(v.numero.trim(), 'Escribe el número de la factura.');
          await enviar('POST', `/cobros/${x.id}/factura`, v);
          cerrar();
          aviso('Factura registrada.');
        }}
      />
    </>
  );
}
function Detalle({ x }) {
  const { administra, nombre, comisionDe } = useMisDatos();
  const { due } = x.k;
  const comision = comisionDe(x.id);
  return (
    <>
      <View>
        <Fila t="Pagado el" v={fecha(x.pagado)} />
        <Fila t="Canal" v={nombreCanal(x.canal)} />
      </View>
      <Titulo tam={16}>Lo que pagó el inquilino</Titulo>
      <View>
        {lineas(x).map(([t, v, tono]) => (
          <Fila key={t} t={t} v={v} tono={tono} />
        ))}
      </View>
      {administra && (
        <>
          <Titulo tam={16}>Lo que recibe el propietario</Titulo>
          <View>
            <Fila t="Plataforma y canal de cobro" v={'− ' + bs(due.comision + due.canal)} />
            {due.legal + due.seguro + due.fondo > 0 && <Fila t="Legal, seguro y fondo" v={'− ' + bs(due.legal + due.seguro + due.fondo)} />}
            {comision > 0 && <Fila t="Comisión del gestor" v={'− ' + bs(comision)} />}
            <Fila t="Neto" v={bs(x.k.neto - comision)} tono="tot" />
          </View>
        </>
      )}
      <Fila t={`Factura del alquiler, emite ${nombre(x.contrato.dueno)}`} v={x.facAlq ? 'N.º ' + x.facAlq : 'Por emitir'} />
      <Gris>Comprobante de control, sin validez fiscal.</Gris>
    </>
  );
}

/** Un cobro con los botones que corresponden a cada perfil. */
export function Cobro({ x, conInmueble }) {
  const { rol, administra, nombre, titulo, tarifas, enviar } = useMisDatos();
  const { abrir, cerrar, aviso } = useHoja();
  const pendiente = x.estado === 'pendiente';
  const inquilino = rol === 'inquilino';
  const pagar = () =>
    abrir(
      'Pagar ' + mes(x.ini),
      <Pago
        lineas={[...lineas(x), ...(x.aPagar !== x.total ? [[x.cuotas > 1 ? 'Pagas ahora esta cuota' : 'Pagas ahora', bs(x.aPagar), 'tot']] : [])]}
        monto={x.aPagar}
        codigo={`A360-${x.id.toUpperCase()}`}
        pagar={async (canal) => {
          const { estado, aTiempo } = await enviar('POST', `/cobros/${x.id}/pagar`, { canal });
          cerrar();
          aviso(
            estado === 'confirmar'
              ? 'Aviso enviado. Queda por confirmar en Administración.'
              : estado === 'cuota'
                ? 'Cuota pagada. La próxima fecha aparece en tu alquiler.'
                : `Pago registrado.${aTiempo ? ` Ganaste ${tarifas.puntosPago} puntos.` : ''}`,
          );
        }}
      />,
    );
  return (
    <Panel>
      <View style={{ gap: 4 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <Texto peso={700} style={{ flexShrink: 1 }}>
            {conMayuscula(mes(x.ini))}
          </Texto>
          <Texto peso={700} tam={20}>
            {bs(administra ? x.k.canon : x.total)}
          </Texto>
        </View>
        <Gris>
          {inquilino ? `Vence el ${fecha(x.vence)}` : conInmueble ? `${nombre(x.contrato.inq)}\n${titulo(x.contrato.inm)}` : nombre(x.contrato.inq)}
        </Gris>
        {x.recargo > 0 && <Gris>{`${administra ? 'Más' : 'Incluye'} ${bs(x.recargo)} de recargo`}</Gris>}
        {pendiente && x.saldo !== x.total && <Gris>Falta {bs(x.saldo)}</Gris>}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Chip estado={estadoCobro(x)} />
        {x.acuerdo && <Chip estado={[textoAcuerdo(x), 'esp']} />}
      </View>
      <Acciones>
        {inquilino && pendiente && <Boton texto={x.cuotas > 1 ? `Pagar cuota de ${bs(x.aPagar)}` : 'Pagar'} onPress={pagar} />}
        {inquilino && x.puedeAcuerdo && (
          <Boton tipo="sec" icono="handshake" texto="Proponer acuerdo" onPress={() => abrir('Proponer un acuerdo', <Acuerdo x={x} />)} />
        )}
        {rol === 'propietario' && pendiente && x.acuerdo?.estado === 'propuesto' && (
          <Boton texto="Ver acuerdo" onPress={() => abrir('Acuerdo propuesto', <ResponderAcuerdo x={x} />)} />
        )}
        {administra && pendiente && x.atraso > 0 && (
          <Boton tipo="sec" texto="Gestionar" onPress={() => abrir('Gestionar mora', <Gestionar x={x} />)} />
        )}
        {rol === 'propietario' && x.estado === 'pagado' && !x.facAlq && (
          <Boton tipo="sec" icono="receipt" texto="Registrar factura" onPress={() => abrir('Factura de alquiler', <Factura x={x} />)} />
        )}
        {x.estado === 'pagado' && <Boton tipo="txt" texto="Detalle" onPress={() => abrir('Detalle de ' + mes(x.ini), <Detalle x={x} />)} />}
      </Acciones>
    </Panel>
  );
}
