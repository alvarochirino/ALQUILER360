// El gestor ve lo que gana; el propietario, quién se ocupa de sus inmuebles y cuánto paga
import { ESTADOS_ENCARGO } from '@alquiler360/compartido/estados.js';
import { bs, fecha, porcentaje } from '@alquiler360/compartido/formato.js';
import { router } from 'expo-router';
import { Boton, Kpi, Kpis, Linea, Panel, Pantalla, Texto, Vacio } from '../componentes/base';
import { useHoja } from '../componentes/hoja';
import { useMisDatos } from '../datos/consultas';
import { Encargar } from '../partes/gestor';
import { SoloRol } from '../partes/permisos';

const suma = (l) => l.reduce((a, c) => a + c.monto, 0);
function Comisiones() {
  const { d, yo, rol, hoy, misInmuebles, encargoDe, nombre, titulo } = useMisDatos();
  const { abrir } = useHoja();
  const gestor = rol === 'gestor';
  const mia = (x) => (gestor ? x.gestor : d.inmuebles[x.inm]?.dueno) === yo;
  const lista = Object.values(d.comisiones)
    .filter(mia)
    .sort((a, b) => b.fecha.localeCompare(a.fecha));
  const encargos = Object.values(d.encargos).filter(mia).reverse();
  const anio = hoy.slice(0, 4);
  const de = (...origenes) => suma(lista.filter((c) => c.fecha.slice(0, 4) === anio && origenes.includes(c.origen)));
  return (
    <Pantalla>
      <Kpis>
        <Kpi
          t={gestor ? 'Por cobrar' : 'Por pagar'}
          v={bs(suma(lista.filter((c) => !c.pagada)))}
          s={gestor ? 'lo transfiere Administración' : 'se descuenta de tus alquileres'}
          tono="g"
        />
        <Kpi t="Por alquilar" v={bs(de('cobro', 'estadia', 'ajuste'))} s={`en ${anio}`} />
        <Kpi t="Por preparar" v={bs(de('preparacion'))} s={`en ${anio}`} />
        <Kpi t="Insumos" v={bs(de('gastos'))} s={`reembolsados en ${anio}`} />
      </Kpis>
      <Panel titulo="Encargos">
        {encargos.map((e) => (
          <Linea
            key={e.id}
            titulo={titulo(e.inm)}
            texto={`${nombre(gestor ? d.inmuebles[e.inm]?.dueno : e.gestor)}\n${porcentaje(e.comision)} por alquilar, ${porcentaje(e.preparacion)} por preparar`}
            chip={ESTADOS_ENCARGO[e.estado]}
            onPress={() => router.push(`/encargo/${e.id}`)}
          />
        ))}
        {!gestor &&
          misInmuebles
            .filter((p) => !encargoDe(p.id))
            .map((p) => (
              <Linea
                key={p.id}
                titulo={p.titulo}
                texto="Lo administras tú"
                derecha={
                  <Boton
                    tipo="sec"
                    texto="Encargar"
                    etiqueta={`Encargar ${p.titulo}`}
                    onPress={() => abrir('Encargar a un gestor', <Encargar p={p} />)}
                  />
                }
              />
            ))}
        {gestor && !encargos.length && (
          <Vacio icono="handshake" titulo="Sin encargos" texto="Cuando un propietario te proponga su inmueble, lo verás aquí." />
        )}
      </Panel>
      {lista.length > 0 && (
        <Panel titulo="Movimientos">
          {lista.map((c) => (
            <Linea
              key={c.id}
              titulo={c.concepto}
              texto={`${titulo(c.inm)}\n${fecha(c.fecha)}`}
              chip={c.pagada ? [`Pagada el ${fecha(c.pagada)}`, 'ok'] : ['Pendiente', 'esp']}
              derecha={<Texto peso={700}>{bs(c.monto)}</Texto>}
            />
          ))}
        </Panel>
      )}
    </Pantalla>
  );
}
export default SoloRol(['gestor', 'propietario'], Comisiones);
