// Contrato mensual: siguiente paso, firma, salida, renovación y liquidación
import { avisoFirma, clausulas } from '@alquiler360/compartido/clausulas.js';
import { avisoFinDePlazo, finDePlazo } from '@alquiler360/compartido/cobros.js';
import { sumaDias } from '@alquiler360/compartido/fechas.js';
import { bs, fecha } from '@alquiler360/compartido/formato.js';
import { DIAS_DEVOLUCION, DIAS_MAXIMO_SALIDA, DIAS_PREAVISO, cobroHasta, primeraSalida } from '@alquiler360/compartido/salida.js';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Acciones, Boton, Fila, Gris, Nota, Panel, Texto } from '../componentes/base';
import { Calendario } from '../componentes/calendario';
import { Campo, aNumero, exigir } from '../componentes/formulario';
import { useHoja } from '../componentes/hoja';
import { useMisDatos } from '../datos/consultas';
import { Confirmar, Motivo } from './confirmar';

export function TextoContrato({ c }) {
  const { d, demo } = useMisDatos();
  return (
    <View style={{ gap: 12 }}>
      {clausulas(d, c).map(([t, x], i) => (
        <Texto key={t} tam={14}>
          <Texto tam={14} peso={700}>{`${i + 1}. ${t}. `}</Texto>
          {x}
        </Texto>
      ))}
      <Gris>{avisoFirma(demo)}</Gris>
    </View>
  );
}
function Firmar({ c }) {
  const { persona, enviar } = useMisDatos();
  const { cerrar, aviso } = useHoja();
  const [nombre, setNombre] = useState('');
  return (
    <>
      <TextoContrato c={c} />
      <Campo
        etiqueta="Escribe tu nombre completo para firmar"
        valor={nombre}
        onCambio={setNombre}
        placeholder={persona.nombre}
        maximo={80}
        autoCapitalize="words"
      />
      <Boton
        texto="Firmar"
        onPress={async () => {
          exigir(nombre.trim(), 'Escribe tu nombre completo.');
          const { estado } = await enviar('POST', `/contratos/${c.id}/firmar`, { nombre: nombre.trim() });
          cerrar();
          aviso(estado === 'entrega' ? 'Contrato firmado. Sigue la entrega con inventario.' : 'Firmaste. Falta la otra parte.');
        }}
      />
    </>
  );
}
export function Renovar({ c }) {
  const { enviar } = useMisDatos();
  const { cerrar, aviso } = useHoja();
  const [meses, setMeses] = useState('12');
  return (
    <>
      <Texto>El plazo actual termina el {fecha(finDePlazo(c))}. El alquiler se mantiene igual y la otra parte debe aceptar.</Texto>
      <Campo etiqueta="Meses que se agregan (1 a 36)" tipo="entero" valor={meses} onCambio={setMeses} maximo={2} />
      <Boton
        texto="Enviar propuesta"
        onPress={async () => {
          await enviar('POST', `/contratos/${c.id}/renovacion`, { meses: aNumero(meses) });
          cerrar();
          aviso('Propuesta enviada. Falta la respuesta de la otra parte.');
        }}
      />
    </>
  );
}
export function Salir({ c }) {
  const { yo, hoy, enviar } = useMisDatos();
  const { cerrar, aviso } = useHoja();
  const porInquilino = c.inq === yo;
  const primera = primeraSalida(c, hoy, porInquilino);
  const conAviso = sumaDias(hoy, DIAS_PREAVISO);
  const [dia, setDia] = useState(conAviso > primera ? conAviso : primera);
  const hasta = cobroHasta(c, { fecha: dia, aviso: hoy, porInquilino });
  return (
    <>
      <Texto>
        {porInquilino
          ? `Puedes irte cuando quieras. Si avisas con ${DIAS_PREAVISO} días, pagas solo los días que ocupas.`
          : `El inquilino necesita aviso previo: la salida puede ser desde el ${fecha(primera)}.`}
      </Texto>
      <Calendario valor={dia} onCambio={setDia} minimo={primera} maximo={sumaDias(hoy, DIAS_MAXIMO_SALIDA)} />
      <Fila t="Día de salida" v={fecha(dia)} />
      <Fila t="El alquiler se paga hasta" v={fecha(hasta)} />
      {hasta > dia && <Nota tono="esp">Avisas con menos de {DIAS_PREAVISO} días: se cobran los días que faltan para completarlos.</Nota>}
      <Gris>
        Ese día se revisa el inventario. La garantía cubre daños y alquileres sin pagar, y el resto se devuelve hasta {DIAS_DEVOLUCION} días después.
      </Gris>
      <Boton
        texto="Avisar salida"
        onPress={async () => {
          await enviar('POST', `/contratos/${c.id}/salida`, { fecha: dia });
          cerrar();
          aviso(`Salida programada para el ${fecha(dia)}. Se avisó a la otra parte.`);
        }}
      />
    </>
  );
}

/** Cómo quedó o quedaría la garantía al cerrar. l viene de liquidarContrato. */
export const Liquidacion = ({ garantia, l }) => (
  <View>
    <Fila t="Garantía entregada" v={bs(garantia)} />
    <Fila t="Daños o faltantes" v={'− ' + bs(l.danos)} />
    {l.deuda > 0 && <Fila t="Alquileres sin pagar" v={'− ' + bs(l.deuda)} />}
    {l.adelantos > 0 && <Fila t="Días pagados que no se usaron" v={'+ ' + bs(l.adelantos)} />}
    <Fila t="A devolver al inquilino" v={bs(l.total)} tono="tot" />
    {l.porCobrar > 0 && <Fila t="Queda por cobrar al inquilino" v={bs(l.porCobrar)} tono="ojo" />}
  </View>
);

/** Qué falta hacer en el contrato, según su estado y quién lo mira. */
export function PasoContrato({ c }) {
  const { yo, hoy, rol, nombre, pagosSimulados, enviar } = useMisDatos();
  const { abrir, aviso } = useHoja();
  const soyInq = c.inq === yo;
  const soyParte = soyInq || c.dueno === yo;
  const verActa = (texto, tipo = 'pri') => <Boton icono="clipboard-check" tipo={tipo} texto={texto} onPress={() => router.push(`/acta/${c.id}`)} />;
  const cancelar = soyParte && (
    <Boton
      tipo="txt"
      texto="Cancelar contrato"
      onPress={() =>
        abrir(
          'Cancelar contrato',
          <Motivo
            texto={`El inmueble vuelve a ofrecerse${c.garantiaPagada ? ' y la garantía se devuelve completa al inquilino' : ''}. No se puede deshacer.`}
            etiqueta="Motivo (lo verá la otra parte)"
            boton="Cancelar contrato"
            hecho="Contrato cancelado."
            accion={(motivo) => enviar('POST', `/contratos/${c.id}/cancelar`, { motivo })}
          />,
        )
      }
    />
  );
  const devolucion = (monto) => {
    if (!(monto > 0)) return null;
    return (
      <Gris>
        {c.devueltoEn
          ? `Se devolvieron ${bs(monto)} el ${fecha(c.devueltoEn)}.`
          : `Por devolver: ${bs(monto)}, hasta el ${fecha(sumaDias(c.fin, DIAS_DEVOLUCION))}.`}
      </Gris>
    );
  };

  if (c.estado === 'firma') {
    const mio = soyInq ? c.firmaInq : c.dueno === yo ? c.firmaDue : 1;
    return (
      <Paso titulo={!soyParte ? 'Faltan firmas' : mio ? 'Falta la otra firma' : 'Revisa y firma el contrato'}>
        <View>
          <Fila t="Inquilino" v={c.firmaInq ? 'Firmó el ' + fecha(c.firmaInq) : 'Pendiente'} />
          <Fila t="Propietario" v={c.firmaDue ? 'Firmó el ' + fecha(c.firmaDue) : 'Pendiente'} />
        </View>
        <Acciones>
          {!mio && <Boton texto="Leer y firmar" icono="file-text" onPress={() => abrir('Firmar contrato', <Firmar c={c} />)} />}
          {cancelar}
        </Acciones>
      </Paso>
    );
  }
  if (c.estado === 'entrega')
    return (
      <Paso
        titulo="Entrega del inmueble"
        texto={`${c.garantiaPagada ? 'La garantía está pagada. ' : 'Falta pagar la garantía. '}Ambas partes revisan el inventario antes de entregar llaves.`}
      >
        {!c.garantiaPagada && !pagosSimulados && soyInq && <Nota>Entrega {bs(c.garantia)} a Administración. La confirma cuando la recibe.</Nota>}
        <Acciones>
          {!c.garantiaPagada && pagosSimulados && soyInq && (
            <Boton
              texto={`Pagar garantía de ${bs(c.garantia)}`}
              onPress={async () => {
                await enviar('POST', `/contratos/${c.id}/garantia`);
                aviso('Garantía registrada.');
              }}
            />
          )}
          {verActa('Revisar acta de ingreso', c.garantiaPagada ? 'pri' : 'sec')}
          {cancelar}
        </Acciones>
      </Paso>
    );
  if (c.estado === 'activo') {
    if (c.renovacion) {
      const mia = c.renovacion.por === yo;
      const responder = (acepta, texto) => async () => {
        await enviar('POST', `/contratos/${c.id}/renovacion/respuesta`, { acepta });
        aviso(texto);
      };
      return (
        <Paso
          titulo={`Renovación propuesta: ${c.renovacion.meses} meses más`}
          texto={`La propuso ${nombre(c.renovacion.por)}, con el mismo alquiler de ${bs(c.canon)}.${mia ? ' Falta la respuesta de la otra parte.' : ''}`}
        >
          {soyParte && (
            <Acciones>
              {!mia && <Boton texto="Aceptar renovación" onPress={responder(true, 'Contrato renovado.')} />}
              <Boton tipo="sec" texto={mia ? 'Retirar propuesta' : 'No aceptar'} onPress={responder(false, 'La propuesta quedó sin efecto.')} />
            </Acciones>
          )}
        </Paso>
      );
    }
    const dias = avisoFinDePlazo(c, hoy);
    if (dias == null) return null;
    return (
      <Paso
        titulo={`El plazo ${dias > 0 ? 'termina' : 'terminó'} el ${fecha(finDePlazo(c))}`}
        texto={
          dias > 0
            ? 'Decidan si renuevan o inician la salida.'
            : 'El alquiler sigue mes a mes con las mismas condiciones. Renueven el contrato o avisen la salida.'
        }
      >
        {soyParte && <Boton texto="Proponer renovación" onPress={() => abrir('Proponer renovación', <Renovar c={c} />)} />}
      </Paso>
    );
  }
  if (c.estado === 'salida') {
    const sinAceptar = !c.actaOut?.inq && !c.actaOut?.due;
    return (
      <Paso
        titulo={`Salida programada para el ${fecha(c.fin)}`}
        texto={`${c.cobroHasta ? `Se paga hasta el ${fecha(c.cobroHasta)}, por días. ` : ''}Ese día se compara cada objeto con el acta de ingreso y se calcula la devolución de la garantía.`}
      >
        <Acciones>
          {verActa('Revisar acta de salida')}
          {soyParte && sinAceptar && (!c.salidaPor || c.salidaPor === yo) && (
            <Boton
              tipo="txt"
              texto="Anular la salida"
              onPress={() =>
                abrir(
                  'Anular la salida',
                  <Confirmar
                    texto="El contrato sigue activo con las mismas condiciones."
                    boton="Anular la salida"
                    hecho="Salida anulada."
                    accion={() => enviar('DELETE', `/contratos/${c.id}/salida`)}
                  />,
                )
              }
            />
          )}
        </Acciones>
      </Paso>
    );
  }
  if (c.estado === 'cancelado')
    return (
      <Paso titulo={`Contrato cancelado el ${fecha(c.fin)}`}>
        {c.devuelto > 0 ? devolucion(c.devuelto) : <Gris>No se llegó a pagar la garantía.</Gris>}
      </Paso>
    );
  return (
    <Paso titulo={`Contrato cerrado, con salida el ${fecha(c.fin)}`}>
      {c.liquidacion ? (
        <Liquidacion garantia={c.garantia} l={c.liquidacion} />
      ) : (
        <Gris>{`Garantía devuelta: ${bs(c.devuelto)} de ${bs(c.garantia)}.`}</Gris>
      )}
      {rol !== 'admin' && devolucion(c.liquidacion?.total)}
    </Paso>
  );
}
const Paso = ({ titulo, texto, children }) => (
  <Panel>
    <Texto peso={700} tam={20}>
      {titulo}
    </Texto>
    {texto && <Gris>{texto}</Gris>}
    {children}
  </Panel>
);
