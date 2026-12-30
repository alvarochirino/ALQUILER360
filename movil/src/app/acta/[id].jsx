// Acta de ingreso o de salida: se revisa objeto por objeto, con fotos
import { objetosDelActa } from '@alquiler360/compartido/actas.js';
import { ESTADOS_OBJ } from '@alquiler360/compartido/catalogos.js';
import { liquidarContrato } from '@alquiler360/compartido/cobros.js';
import { bs } from '@alquiler360/compartido/formato.js';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Avance, Boton, Chip, Fila, Foto, Gris, Nota, Panel, Pantalla, Seccion, Texto, Titulo } from '../../componentes/base';
import { Campo, Fotos, Opciones } from '../../componentes/formulario';
import { useHoja } from '../../componentes/hoja';
import { useMisDatos } from '../../datos/consultas';
import { Liquidacion } from '../../partes/contrato';
import { NoDisponible } from '../../partes/permisos';

const ESTADOS = [...ESTADOS_OBJ, 'Falta'];

export default function Acta() {
  const { id } = useLocalSearchParams();
  const { d, yo, rol, titulo, cobrosDe, enviar } = useMisDatos();
  const { abrir, aviso } = useHoja();
  const c = d.contratos[id];
  const p = d.inmuebles[c?.inm];
  if (!p || (rol !== 'admin' && ![c.inq, c.dueno, c.gestor].includes(yo)))
    return <NoDisponible icono="clipboard-check" titulo="No encontramos esa acta" />;

  const salida = c.estado === 'salida' || !!c.actaOut;
  const acta = c[salida ? 'actaOut' : 'actaIn'] || { items: {} };
  const objetos = objetosDelActa(p);
  const revisados = objetos.filter((o) => acta.items[o.id]).length;
  const soyParte = [c.inq, c.dueno].includes(yo); // el gestor revisa, pero no da la conformidad
  const yaMio = c.inq === yo ? acta.inq : acta.due;
  const edita = ['entrega', 'salida'].includes(c.estado) && rol !== 'admin' && !yaMio;
  const cobros = salida ? cobrosDe(c) : [];
  const porConfirmar = c.estado === 'salida' && cobros.some((x) => x.estado === 'confirmar');
  const cierre = salida && (c.estado === 'cerrado' ? c.liquidacion : liquidarContrato(c, objetos, cobros));
  const referencia = (o) => (salida ? (c.actaIn?.items?.[o.id]?.estado ?? o.estado) : o.estado);
  const revisar = (cambios) => enviar('PATCH', `/contratos/${id}/acta`, { objetos: cambios });
  const marcar = (o) => async (estado) => {
    try {
      await revisar({ [o.id]: { estado } });
    } catch (error) {
      aviso(error.message);
    }
  };
  return (
    <Pantalla>
      <View style={{ gap: 8 }}>
        <Titulo tam={24}>{salida ? 'Acta de salida' : 'Acta de ingreso'}</Titulo>
        <Gris>{titulo(c.inm)}</Gris>
        <Avance parte={revisados / objetos.length} />
        <Gris>
          {revisados} de {objetos.length} revisados
        </Gris>
      </View>
      {edita && revisados < objetos.length && (
        <Boton
          tipo="sec"
          icono="check"
          texto={salida ? 'Marcar el resto como al ingresar' : 'Marcar el resto como está en la ficha'}
          onPress={() => revisar(Object.fromEntries(objetos.filter((o) => !acta.items[o.id]).map((o) => [o.id, { estado: referencia(o) }])))}
        />
      )}
      {[...new Set(objetos.map((o) => o.amb))].map((ambiente) => (
        <Seccion key={ambiente} titulo={ambiente}>
          {objetos
            .filter((o) => o.amb === ambiente)
            .map((o) => {
              const r = acta.items[o.id];
              return (
                <Panel key={o.id}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <View style={{ flex: 1, gap: 4 }}>
                      <Texto peso={600}>
                        {o.cant > 1 ? `${o.cant} × ` : ''}
                        {o.obj}
                      </Texto>
                      <Gris>
                        {salida ? 'Al ingresar' : 'En la ficha'}: {ESTADOS[referencia(o)].toLowerCase()}
                        {o.valor > 0 ? `, reposición ${bs(o.valor)}` : ''}
                      </Gris>
                    </View>
                    {!edita && <Chip estado={r ? [ESTADOS[r.estado], r.estado > 2 ? 'mal' : 'ok'] : ['Sin revisar', 'neu']} />}
                  </View>
                  {!!r?.nota && <Nota tono="esp">{r.nota}</Nota>}
                  {r?.foto && <Foto foto={r.foto} etiqueta={`Foto de ${o.obj}`} style={{ width: 120, height: 90, borderRadius: 12 }} />}
                  {edita && (
                    <>
                      <Opciones valor={r?.estado} onCambio={marcar(o)} opciones={ESTADOS.map((t, i) => [i, t])} />
                      <Boton
                        tipo="txt"
                        icono="camera"
                        texto="Nota o foto"
                        onPress={() =>
                          abrir(
                            o.obj,
                            <NotaObjeto r={r} guardar={(cambio) => revisar({ [o.id]: { estado: r?.estado ?? referencia(o), ...cambio } })} />,
                          )
                        }
                      />
                    </>
                  )}
                </Panel>
              );
            })}
        </Seccion>
      ))}
      {cierre && (
        <Panel titulo="Garantía">
          <Liquidacion garantia={c.garantia} l={cierre} />
          <Gris>
            Un daño nuevo descuenta 40% del valor de reposición; un faltante, el 100%. Los alquileres sin pagar también se cubren con la garantía.
          </Gris>
        </Panel>
      )}
      <Panel>
        <View>
          <Fila t="Conformidad del inquilino" v={acta.inq ? 'Aceptada' : 'Pendiente'} />
          <Fila t="Conformidad del propietario" v={acta.due ? 'Aceptada' : 'Pendiente'} />
        </View>
        {porConfirmar && <Nota tono="esp">Hay un pago por confirmar. Administración debe revisarlo antes de cerrar.</Nota>}
        {edita && !soyParte && <Nota>Revisa cada objeto en nombre del propietario. La conformidad la dan el propietario y el inquilino.</Nota>}
        {edita && soyParte && !porConfirmar && (
          <Boton
            texto="Estoy conforme con el acta"
            onPress={async () => {
              if (revisados < objetos.length) return aviso(`Faltan ${objetos.length - revisados} objetos por revisar.`);
              const { estado } = await enviar('POST', `/contratos/${id}/acta/conformidad`);
              aviso({ activo: 'Contrato activo.', cerrado: 'Contrato cerrado.' }[estado] || 'Conformidad registrada.');
            }}
          />
        )}
        {soyParte && yaMio && ['entrega', 'salida'].includes(c.estado) && <Nota>Ya aceptaste. Falta la conformidad de la otra parte.</Nota>}
      </Panel>
    </Pantalla>
  );
}

function NotaObjeto({ r, guardar }) {
  const { cerrar } = useHoja();
  const [nota, setNota] = useState(r?.nota || '');
  const [fotos, setFotos] = useState(r?.foto ? [r.foto] : []);
  return (
    <>
      <Campo etiqueta="Observación" valor={nota} onCambio={setNota} largo maximo={200} />
      <Fotos fotos={fotos} onCambio={setFotos} maximo={1} />
      <Boton
        texto="Guardar"
        onPress={async () => {
          await guardar({ nota, ...(fotos[0] && { foto: fotos[0] }) });
          cerrar();
        }}
      />
    </>
  );
}
