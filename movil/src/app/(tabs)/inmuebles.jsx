// Inmuebles del propietario o del gestor
import { contratoVigente } from '@alquiler360/compartido/catalogos.js';
import { ESTADOS_INMUEBLE } from '@alquiler360/compartido/estados.js';
import { porDias } from '@alquiler360/compartido/estadias.js';
import { bs, porcentaje } from '@alquiler360/compartido/formato.js';
import { router } from 'expo-router';
import { Acciones, Boton, Gris, Linea, Nota, Panel, Pantalla, Texto, Vacio } from '../../componentes/base';
import { useHoja } from '../../componentes/hoja';
import { useMisDatos } from '../../datos/consultas';
import { BotonesEncargo, Cancelacion, Encargar, Insumos } from '../../partes/gestor';
import { SoloRol } from '../../partes/permisos';

function Inmuebles() {
  const { d, yo, rol, misInmuebles, nombre, titulo } = useMisDatos();
  const gestor = rol === 'gestor';
  const propuestas = Object.values(d.encargos).filter((e) => e.gestor === yo && e.estado === 'propuesto');
  return (
    <Pantalla>
      {propuestas.map((e) => (
        <Panel key={e.id} titulo={`Te proponen ${titulo(e.inm)}`}>
          <Texto>
            {nombre(d.inmuebles[e.inm]?.dueno)} ofrece {porcentaje(e.comision)} por alquilarlo y {porcentaje(e.preparacion)} por dejarlo listo.
          </Texto>
          <Acciones>
            <BotonesEncargo e={e} />
            <Boton tipo="txt" texto="Ver detalle" onPress={() => router.push(`/encargo/${e.id}`)} />
          </Acciones>
        </Panel>
      ))}
      {misInmuebles.map((p) => (
        <Inmueble key={p.id} p={p} />
      ))}
      {!misInmuebles.length && !propuestas.length && (
        <Vacio
          icono="building-2"
          titulo={gestor ? 'Todavía no gestionas inmuebles' : 'Aún no tienes inmuebles'}
          texto={
            gestor
              ? 'Los propietarios te proponen los suyos desde su cuenta.'
              : 'Publica el primero desde la web, donde cargas fotos, mapa e inventario.'
          }
        />
      )}
      {!gestor && misInmuebles.length > 0 && <Gris>Las fichas nuevas, los precios y el inventario se editan en la web.</Gris>}
    </Pantalla>
  );
}

function Inmueble({ p }) {
  const { d, rol, nombre, costos, soloPorDias, encargoDe, preparacionAbierta, enviar } = useMisDatos();
  const { abrir, aviso } = useHoja();
  const gestor = rol === 'gestor';
  const contrato = Object.values(d.contratos).find((c) => c.inm === p.id && contratoVigente(c));
  const encargo = encargoDe(p.id);
  const preparacion = preparacionAbierta(p.id);
  const insumos = d.insumos[p.id] || [];
  const bajos = insumos.filter((x) => x.stock < x.minimo).length;
  const precios = [
    !soloPorDias(p) && `${bs(p.canon)} al mes${gestor ? '' : `, neto estimado ${bs(costos(p.canon).netoFinal)}`}`,
    porDias(p) && `${bs(p.precioDia)} por noche`,
  ]
    .filter(Boolean)
    .join('\n');
  const cambiar = (estado, texto) => async () => {
    await enviar('POST', `/inmuebles/${p.id}/estado`, { estado });
    aviso(texto);
  };
  return (
    <Panel>
      <Linea foto={p.fotos[0]} titulo={p.titulo} texto={precios} chip={ESTADOS_INMUEBLE[p.estado]} onPress={() => router.push(`/ficha/${p.id}`)} />
      {encargo && (
        <Gris>
          {gestor
            ? `De ${nombre(p.dueno)}. Ganas`
            : `${encargo.estado === 'activo' ? 'Lo gestiona' : 'Propuesta enviada a'} ${nombre(encargo.gestor)}:`}{' '}
          {porcentaje(encargo.comision)} por alquilar y {porcentaje(encargo.preparacion)} por preparar.
        </Gris>
      )}
      {p.estado === 'observado' && !!p.obs && <Nota tono="esp">{p.obs} Corrígelo desde la web.</Nota>}
      <Acciones>
        {preparacion && <Boton icono="sparkles" texto="Preparar" onPress={() => router.push(`/preparacion/${preparacion.id}`)} />}
        {contrato && <Boton tipo="sec" icono="file-text" texto="Contrato" onPress={() => router.push(`/contrato/${contrato.id}`)} />}
        {(porDias(p) || p.gestor) && (
          <Boton
            tipo="sec"
            icono="package"
            texto={bajos ? `Insumos, faltan ${bajos}` : insumos.length ? `Insumos (${insumos.length})` : 'Definir insumos'}
            onPress={() => abrir('Material higiénico e insumos', <Insumos p={p} />)}
          />
        )}
        {!gestor && porDias(p) && (
          <Boton tipo="sec" icono="calendar" texto="Cancelación" onPress={() => abrir('Cancelación de reservas', <Cancelacion p={p} />)} />
        )}
        {p.estado === 'publicado' && (
          <>
            <Boton tipo="txt" texto="Pausar" onPress={cambiar('pausado', 'Publicación en pausa.')} />
            <Boton tipo="txt" texto="Poner en mantenimiento" onPress={cambiar('mantenimiento', 'Quedó en mantenimiento.')} />
          </>
        )}
        {['pausado', 'mantenimiento'].includes(p.estado) && (
          <Boton tipo="sec" texto="Volver a publicar" onPress={cambiar('publicado', 'Publicado otra vez.')} />
        )}
        {!gestor && !encargo && (
          <Boton tipo="txt" icono="handshake" texto="Encargar a un gestor" onPress={() => abrir('Encargar a un gestor', <Encargar p={p} />)} />
        )}
        {encargo && (
          <Boton
            tipo="txt"
            texto={encargo.estado === 'activo' ? 'Ver encargo' : 'Ver propuesta'}
            onPress={() => router.push(`/encargo/${encargo.id}`)}
          />
        )}
      </Acciones>
    </Panel>
  );
}
export default SoloRol(['propietario', 'gestor'], Inmuebles);
