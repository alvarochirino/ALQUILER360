// Alquileres mensuales de los inmuebles del propietario o del gestor
import { bs } from '@alquiler360/compartido/formato.js';
import { useState } from 'react';
import { Boton, Kpi, Kpis, Pantalla, Vacio } from '../componentes/base';
import { useMisDatos } from '../datos/consultas';
import { Cobro } from '../partes/cobro';
import { SoloRol } from '../partes/permisos';

const POR_VEZ = 15;
function Cobros() {
  const { rol, hoy, misContratos, cobrosDe, comisionDe } = useMisDatos();
  const [cuantos, setCuantos] = useState(POR_VEZ);
  const cobros = misContratos.flatMap(cobrosDe).sort((a, b) => (a.estado === 'pagado') - (b.estado === 'pagado') || b.ini.localeCompare(a.ini));
  const anio = hoy.slice(0, 4);
  const pagados = cobros.filter((x) => x.estado === 'pagado' && x.ini.slice(0, 4) === anio);
  const comisiones = pagados.reduce((a, x) => a + comisionDe(x.id), 0);
  const mora = cobros.filter((x) => x.estado === 'pendiente' && x.atraso > 0);
  return (
    <Pantalla>
      <Kpis>
        {rol === 'gestor' ? (
          <Kpi t="Tus comisiones" v={bs(comisiones)} s={`por alquilar, en ${anio}`} tono="g" />
        ) : (
          <Kpi t="Neto antes de impuestos" v={bs(pagados.reduce((a, x) => a + x.k.neto, 0) - comisiones)} s={`en ${anio}`} tono="g" />
        )}
        <Kpi t="Cobrado" v={bs(pagados.reduce((a, x) => a + x.k.canon, 0))} s={`alquileres de ${anio}`} />
        <Kpi
          t="En mora"
          v={bs(mora.reduce((a, x) => a + x.saldo, 0))}
          s={`${mora.length} ${mora.length === 1 ? 'cobro' : 'cobros'}`}
          tono={mora.length ? 'mal' : ''}
        />
      </Kpis>
      {cobros.slice(0, cuantos).map((x) => (
        <Cobro key={x.id} x={x} conInmueble />
      ))}
      {cobros.length > cuantos && <Boton tipo="sec" texto="Ver más" onPress={() => setCuantos(cuantos + POR_VEZ)} />}
      {!cobros.length && <Vacio icono="wallet" titulo="Sin alquileres por meses" texto="Aparecen cuando un contrato queda activo." />}
    </Pantalla>
  );
}
export default SoloRol(['propietario', 'gestor'], Cobros);
