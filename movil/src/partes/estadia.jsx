// Reservas por días: siguiente paso, fila de lista y formulario para reservar
import { ESTADOS_ESTADIA } from '@alquiler360/compartido/estados.js';
import {
  DIAS_MAXIMO_RESERVA,
  NOCHES_MAXIMO,
  cancelacionAcordada,
  costosEstadia,
  libre,
  precioEstadia,
  textoPolitica,
} from '@alquiler360/compartido/estadias.js';
import { difDias, sumaDias } from '@alquiler360/compartido/fechas.js';
import { bs, fecha } from '@alquiler360/compartido/formato.js';
import { avisoCancelacion, pasoEstadia } from '@alquiler360/compartido/pasos.js';
import { router } from 'expo-router';
import { Acciones, Boton, Fila, Gris, Linea, Nota, Panel, Texto } from '../componentes/base';
import { Calendario } from '../componentes/calendario';
import { Campo, aNumero, exigir, useFormulario } from '../componentes/formulario';
import { useHoja } from '../componentes/hoja';
import { useMisDatos } from '../datos/consultas';
import { abrirRuta } from '../datos/rutas';
import { Confirmar, Motivo } from './confirmar';
import { Pago } from './pago';

export const noches = (n) => `${n} ${n === 1 ? 'noche' : 'noches'}`;
export const totalEstadia = (e) => e.alquiler + e.servicio + e.deposito;
export const chipEstadia = (e, hoy) => (e.estado === 'aceptada' && e.vence < hoy ? ['Venció sin pago', 'neu'] : ESTADOS_ESTADIA[e.estado]);
export const filasPrecio = (x) => [
  ['Alquiler', bs(x.alquiler)],
  ['Servicio de plataforma', bs(x.servicio)],
  ...(x.deposito > 0 ? [['Depósito, se devuelve', bs(x.deposito)]] : []),
];

export function FilaEstadia({ e }) {
  const { yo, hoy, titulo, nombre } = useMisDatos();
  return (
    <Linea
      titulo={titulo(e.inm)}
      texto={`${fecha(e.entrada)} al ${fecha(e.salida)}, ${noches(difDias(e.entrada, e.salida))}${e.inq === yo ? '' : `\n${nombre(e.inq)}`}`}
      chip={chipEstadia(e, hoy)}
      onPress={() => router.push(`/estadia/${e.id}`)}
    />
  );
}

/** Qué sigue y con qué botones. Las reglas están en compartido/pasos.js, igual que en la web. */
export function PasoEstadia({ e }) {
  const { d, yo, hoy, enviar } = useMisDatos();
  const { abrir, cerrar, aviso } = useHoja();
  const p = pasoEstadia(d, yo, hoy, e);
  const hacer = (paso, cuerpo) => enviar('POST', `/estadias/${e.id}/${paso}`, cuerpo);
  const simple = (paso, texto) => async () => {
    await hacer(paso);
    aviso(texto);
  };
  const motivo = (titulo, paso, boton, hecho, texto, etiqueta) => () =>
    abrir(titulo, <Motivo texto={texto} etiqueta={etiqueta} boton={boton} hecho={hecho} accion={(m) => hacer(paso, { motivo: m })} />);

  const PASOS = {
    aceptar: simple('aceptar', 'Reserva aceptada. Las fechas se guardan hasta mañana para que pague.'),
    entrada: simple('entrada', 'Entrada registrada.'),
    confirmar: simple('confirmar', 'Ingreso confirmado.'),
    devolucion: simple('devolucion', 'Devolución registrada.'),
    rechazar: motivo('No aceptar la reserva', 'rechazar', 'No aceptar', 'Se avisó al huésped.', '', 'Motivo (lo verá el huésped)'),
    'pago-rechazado': motivo(
      'El pago no llegó',
      'pago-rechazado',
      'Avisar',
      'Se avisó al huésped.',
      'El huésped tendrá un día más para pagar.',
      'Qué pasó (lo verá el huésped)',
    ),
    cancelar: motivo('Cancelar reserva', 'cancelar', 'Cancelar reserva', 'Reserva cancelada.', avisoCancelacion(e, hoy, e.inq === yo)),
    'no-llego': () =>
      abrir(
        'El huésped no llegó',
        <Confirmar
          tipo="pel"
          boton="Sí, no llegó"
          hecho="Reserva cerrada."
          accion={() => hacer('no-llego')}
          texto="Se cierra la reserva, se aplica la política de cancelación acordada y se devuelve el resto. Las demás fechas quedan libres."
        />,
      ),
    salida: () =>
      abrir(
        'Registrar salida',
        <Confirmar
          boton="Registrar salida"
          hecho="Salida registrada. Ahora deja el inmueble listo."
          texto={`Confirma que el huésped ya entregó las llaves. Se abre la lista para dejar el inmueble listo${e.deposito ? ' y decidir la devolución del depósito' : ''}.`}
          accion={async () => {
            const { preparacion } = (await hacer('salida')) || {};
            if (preparacion) router.push(`/preparacion/${preparacion}`);
          }}
        />,
      ),
    pagar: () =>
      abrir(
        'Pagar reserva',
        <Pago
          lineas={[...filasPrecio(e), ['Total', bs(totalEstadia(e)), 'tot']]}
          monto={totalEstadia(e)}
          codigo={`A360-${e.id.toUpperCase()}`}
          nota={textoPolitica(cancelacionAcordada(e))}
          pagar={async (canal) => {
            const { estado } = await hacer('pagar', { canal });
            cerrar();
            aviso(
              estado === 'confirmar'
                ? 'Aviso enviado. Queda por confirmar en Administración.'
                : `Reserva confirmada. Te esperan el ${fecha(e.entrada)}.`,
            );
          }}
        />,
      ),
  };
  return (
    <Panel>
      <Texto peso={700} tam={20}>
        {p.titulo}
      </Texto>
      <Gris>{p.texto}</Gris>
      {(p.botones.length > 0 || p.ruta) && (
        <Acciones>
          {p.ruta && <Boton icono="sparkles" texto="Ver la preparación" onPress={() => abrirRuta(p.ruta)} />}
          {p.botones.map(([accion, texto, tipo]) => (
            <Boton key={accion} texto={texto} tipo={tipo} onPress={PASOS[accion]} />
          ))}
        </Acciones>
      )}
    </Panel>
  );
}

export function Reservar({ p }) {
  const { hoy, tarifas, enviar } = useMisDatos();
  const { cerrar, aviso } = useHoja();
  const [v, cambia] = useFormulario({ fechas: { entrada: '', salida: '' }, personas: '1', mensaje: '' });
  const { entrada, salida } = v.fechas;
  const n = entrada && salida ? difDias(entrada, salida) : 0;
  const problema =
    n > NOCHES_MAXIMO
      ? `Hasta ${NOCHES_MAXIMO} noches. Para más tiempo, solicita un alquiler por meses.`
      : n && !libre(p.ocupado, entrada, salida)
        ? 'Esas fechas ya están ocupadas. Elige otras.'
        : '';
  const k = n > 0 && !problema && costosEstadia(precioEstadia(p, entrada, salida).alquiler, p.deposito, tarifas);
  return (
    <>
      <Gris>
        Entrada desde las {p.horaEntrada} y salida hasta las {p.horaSalida}.
      </Gris>
      <Calendario
        rango
        valor={v.fechas}
        onCambio={cambia('fechas')}
        ocupado={p.ocupado}
        minimo={p.disponible > hoy ? p.disponible : hoy}
        maximo={sumaDias(hoy, DIAS_MAXIMO_RESERVA)}
      />
      {!!problema && <Nota tono="mal">{problema}</Nota>}
      {k && (
        <>
          <Fila t="Fechas" v={`${fecha(entrada)} al ${fecha(salida)}`} />
          <Fila t="Tiempo" v={noches(n)} />
          {filasPrecio(k).map(([t, x]) => (
            <Fila key={t} t={t} v={x} />
          ))}
          <Fila t="Total" v={bs(k.total)} tono="tot" />
        </>
      )}
      <Campo etiqueta={`Personas (hasta ${p.capacidad})`} tipo="entero" valor={v.personas} onCambio={cambia('personas')} maximo={2} />
      <Campo etiqueta="Mensaje (opcional)" valor={v.mensaje} onCambio={cambia('mensaje')} largo maximo={400} />
      <Gris>Todavía no pagas. Cuando la acepten, tendrás hasta el día siguiente para pagar y confirmarla.</Gris>
      <Boton
        texto="Pedir reserva"
        onPress={async () => {
          exigir(k, problema || 'Elige el día de entrada y el de salida.');
          const reserva = await enviar('POST', '/estadias', { inmueble: p.id, entrada, salida, personas: aNumero(v.personas), mensaje: v.mensaje });
          cerrar();
          router.push(`/estadia/${reserva.id}`);
          aviso('Reserva enviada. Te avisaremos cuando respondan.');
        }}
      />
    </>
  );
}
