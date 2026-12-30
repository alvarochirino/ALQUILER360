// Encargos a gestores e insumos de un inmueble
import { INSUMOS_BASE } from '@alquiler360/compartido/catalogos.js';
import { cancelacionDe, textoPolitica } from '@alquiler360/compartido/estadias.js';
import { bs } from '@alquiler360/compartido/formato.js';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Acciones, Boton, Fila, Gris, Nota, Texto } from '../componentes/base';
import { Campo, Opciones, aNumero, exigir, useFormulario } from '../componentes/formulario';
import { useHoja } from '../componentes/hoja';
import { useMisDatos } from '../datos/consultas';
import { Confirmar } from './confirmar';

/** Botones de un encargo según quién lo mira. */
export function BotonesEncargo({ e }) {
  const { d, yo, enviar } = useMisDatos();
  const { abrir, aviso } = useHoja();
  const gestor = e.gestor === yo;
  if (!gestor && d.inmuebles[e.inm]?.dueno !== yo) return null;
  const responder = (acepta) => async () => {
    await enviar('POST', `/encargos/${e.id}/respuesta`, { acepta });
    aviso(acepta ? 'Encargo aceptado. Ya puedes administrar el inmueble.' : 'Se avisó al propietario.');
  };
  const activo = e.estado === 'activo';
  if (e.estado === 'propuesto' && gestor)
    return (
      <>
        <Boton texto="Aceptar encargo" onPress={responder(true)} />
        <Boton tipo="sec" texto="No aceptar" onPress={responder(false)} />
      </>
    );
  if (!activo && e.estado !== 'propuesto') return null;
  return (
    <Boton
      tipo="txt"
      texto={activo ? 'Terminar encargo' : 'Retirar propuesta'}
      onPress={() =>
        abrir(
          activo ? 'Terminar encargo' : 'Retirar propuesta',
          <Confirmar
            tipo="pel"
            boton={activo ? 'Terminar encargo' : 'Retirar'}
            hecho={activo ? 'Encargo terminado.' : 'Propuesta retirada.'}
            texto={
              activo
                ? 'El inmueble vuelve a manos del propietario, con las reservas y preparaciones abiertas. Lo ya ganado se paga.'
                : 'El gestor ya no podrá aceptarla.'
            }
            accion={async () => {
              await enviar('POST', `/encargos/${e.id}/terminar`);
              router.navigate('/inmuebles');
            }}
          />,
        )
      }
    />
  );
}

export function Encargar({ p }) {
  const { d, tarifas, soloPorDias, enviar } = useMisDatos();
  const { cerrar, aviso } = useHoja();
  const gestores = Object.values(d.usuarios)
    .filter((u) => u.rol === 'gestor')
    .sort((a, b) => b.verif - a.verif || a.nombre.localeCompare(b.nombre));
  const [v, cambia] = useFormulario({
    gestor: gestores[0]?.id,
    comision: String(tarifas.gestorComision),
    preparacion: String(tarifas.gestorPreparacion),
    mensaje: '',
  });
  const comision = aNumero(v.comision);
  const preparacion = aNumero(v.preparacion);
  if (!gestores.length) return <Texto>Todavía no hay gestores registrados.</Texto>;
  return (
    <>
      <Texto>
        El gestor ofrece {p.titulo}, responde a los interesados, recibe a los huéspedes y lo deja listo. Tú sigues firmando los contratos y fijando
        los precios.
      </Texto>
      <Opciones
        etiqueta="Gestor"
        valor={v.gestor}
        onCambio={cambia('gestor')}
        opciones={gestores.map((u) => [u.id, `${u.nombre}${u.verif ? ', verificado' : ''}`])}
      />
      <Campo etiqueta="Por alquilar (% de cada alquiler cobrado)" tipo="monto" valor={v.comision} onCambio={cambia('comision')} maximo={5} />
      <Campo etiqueta="Por dejarlo listo (% del alquiler)" tipo="monto" valor={v.preparacion} onCambio={cambia('preparacion')} maximo={5} />
      <View>
        {!soloPorDias(p) && <Fila t="Ganaría por un mes de alquiler" v={bs((p.canon * comision) / 100)} />}
        {p.precioDia > 0 && <Fila t="Ganaría por cinco noches y preparación" v={bs((p.precioDia * 5 * (comision + preparacion)) / 100)} />}
      </View>
      <Campo etiqueta="Mensaje (opcional)" valor={v.mensaje} onCambio={cambia('mensaje')} largo maximo={400} />
      <Gris>
        Son valores de partida: acuérdenlos entre ustedes. Las compras de insumos se reembolsan aparte. El encargo empieza cuando el gestor acepta.
      </Gris>
      <Boton
        texto="Enviar propuesta"
        onPress={async () => {
          await enviar('POST', '/encargos', { inmueble: p.id, gestor: v.gestor, comision, preparacion, mensaje: v.mensaje });
          cerrar();
          aviso('Propuesta enviada. El encargo empieza cuando el gestor acepte.');
        }}
      />
    </>
  );
}

/** Cancelación propia de un inmueble; un campo vacío usa la general. */
export function Cancelacion({ p }) {
  const { tarifas, enviar } = useMisDatos();
  const { cerrar, aviso } = useHoja();
  const [v, cambia] = useFormulario({ dias: String(p.cancelDias ?? ''), noches: String(p.cancelNoches ?? '') });
  const propio = (x) => (x.trim() === '' ? null : aNumero(x));
  const dias = propio(v.dias);
  const noches = propio(v.noches);
  return (
    <>
      <Campo
        etiqueta={`Gratis hasta (días antes). General: ${tarifas.cancelDias}`}
        tipo="entero"
        valor={v.dias}
        onCambio={cambia('dias')}
        maximo={2}
      />
      <Campo
        etiqueta={`Noches que se retienen después. General: ${tarifas.cancelNoches}`}
        tipo="entero"
        valor={v.noches}
        onCambio={cambia('noches')}
        maximo={2}
      />
      <Nota>{textoPolitica(cancelacionDe({ cancelDias: dias, cancelNoches: noches }, tarifas))}</Nota>
      <Gris>Las reservas ya hechas conservan su política. Si cancelas tú, siempre se devuelve todo.</Gris>
      <Boton
        texto="Guardar"
        onPress={async () => {
          await enviar('PUT', `/inmuebles/${p.id}/cancelacion`, { dias, noches });
          cerrar();
          aviso('Política de cancelación guardada.');
        }}
      />
    </>
  );
}

export function Insumos({ p }) {
  const { d, enviar } = useMisDatos();
  const { cerrar, aviso } = useHoja();
  const [lista, setLista] = useState(() =>
    d.insumos[p.id]?.length ? d.insumos[p.id] : INSUMOS_BASE.map(([nombre, minimo]) => ({ nombre, minimo, stock: 0 })),
  );
  const cambia = (i, clave) => (valor) => setLista((l) => l.map((x, n) => (n === i ? { ...x, [clave]: valor } : x)));
  return (
    <>
      <Gris>Lo que debe haber cada vez que entra alguien.</Gris>
      {lista.map((x, i) => (
        <View key={x.id || 'n' + i} style={{ gap: 8 }}>
          <Campo etiqueta={`Insumo ${i + 1}`} valor={x.nombre} onCambio={cambia(i, 'nombre')} maximo={60} />
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-end' }}>
            <View style={{ flex: 1 }}>
              <Campo etiqueta="Hay" tipo="entero" valor={x.stock} onCambio={cambia(i, 'stock')} maximo={3} />
            </View>
            <View style={{ flex: 1 }}>
              <Campo etiqueta="Mínimo" tipo="entero" valor={x.minimo} onCambio={cambia(i, 'minimo')} maximo={3} />
            </View>
            <Boton
              tipo="txt"
              icono="trash-2"
              etiqueta={`Quitar ${x.nombre || 'insumo'}`}
              onPress={() => setLista((l) => l.filter((_, n) => n !== i))}
            />
          </View>
        </View>
      ))}
      <Acciones>
        <Boton tipo="sec" icono="plus" texto="Agregar otro" onPress={() => setLista((l) => [...l, { nombre: '', stock: 0, minimo: 1 }])} />
      </Acciones>
      <Boton
        texto="Guardar"
        onPress={async () => {
          const insumos = lista
            .filter((x) => x.nombre.trim())
            .map(({ id, nombre, stock, minimo }) => ({ ...(id && { id }), nombre: nombre.trim(), stock: aNumero(stock), minimo: aNumero(minimo) }));
          exigir(insumos.length || d.insumos[p.id]?.length, 'Escribe al menos un insumo.');
          await enviar('PUT', `/inmuebles/${p.id}/insumos`, { insumos });
          cerrar();
          aviso('Lista de insumos guardada.');
        }}
      />
    </>
  );
}
