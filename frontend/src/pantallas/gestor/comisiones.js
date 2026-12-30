// Comisiones: el gestor ve lo que gana y el propietario, lo que paga por cada inmueble
import { bs, fecha, porcentaje } from '@alquiler360/compartido/formato.js';
import { boton, cabecera, chip, enlace, kpi, vacio } from '../../componentes/basicos.js';
import { ESTADOS_ENCARGO } from '../../componentes/estados.js';
import { pideRol } from '../../componentes/permisos.js';
import { administra, nombreInmueble, nombreUsuario } from '../../estado/consultas.js';
import { estado, hoy } from '../../estado/estado.js';
import { rol, ui } from '../../estado/interfaz.js';
import { h, icono } from '../../nucleo/dom.js';

const suma = (l) => l.reduce((a, c) => a + c.monto, 0);

/** Administración ve todos los encargos y puede ajustar sus porcentajes. */
function vistaAdmin() {
  const orden = ['activo', 'propuesto', 'terminado', 'rechazado'];
  const encargos = Object.values(estado.encargos).sort((a, b) => orden.indexOf(a.estado) - orden.indexOf(b.estado));
  return h`
    ${cabecera('Gestores', 'Porcentajes de cada encargo. Los valores que se proponen al empezar están en Tarifas.', enlace('tarifas', 'Valores generales', 'sec', 'percent'))}
    ${encargos.length > 0 && h`
      <section class="panel">
        ${encargos.map((e) => h`
          <div class="linea">
            <div>
              <a href="#encargo-${e.id}"><b>${nombreInmueble(e.inm)}</b></a>
              <small>${nombreUsuario(e.gestor)}, por encargo de ${nombreUsuario(estado.inmuebles[e.inm]?.dueno)}</small>
              <small>${porcentaje(e.comision)} por alquilar, ${porcentaje(e.preparacion)} por preparar</small>
            </div>
            ${chip(...ESTADOS_ENCARGO[e.estado])}
            ${['activo', 'propuesto'].includes(e.estado) && boton('porcentajes', 'Cambiar', 'sec', { id: e.id })}
          </div>
        `)}
      </section>
    `}
    ${!encargos.length && vacio('handshake', 'Sin encargos', 'Aparecen cuando un propietario confía un inmueble a un gestor.')}
  `;
}

export const vista = () => {
  if (rol() === 'admin') return vistaAdmin();
  if (!administra()) return pideRol('gestor');
  const gestor = rol() === 'gestor';
  const mia = (x) => (gestor ? x.gestor : estado.inmuebles[x.inm]?.dueno) === ui.usuario;
  const l = Object.values(estado.comisiones).filter(mia).sort((a, b) => b.fecha.localeCompare(a.fecha));
  const encargos = Object.values(estado.encargos).filter(mia).reverse();
  const pendientes = l.filter((c) => !c.pagada);
  const anio = l.filter((c) => c.fecha.slice(0, 4) === hoy().slice(0, 4));
  const de = (...origenes) => suma(anio.filter((c) => origenes.includes(c.origen)));
  const porInmueble = Object.values(estado.inmuebles).filter((p) => !gestor && p.dueno === ui.usuario && !p.gestor && !encargos.some((e) => e.inm === p.id && e.estado === 'propuesto'));
  return h`
    ${cabecera(gestor ? 'Mis comisiones' : 'Gestores', gestor ? 'Un porcentaje por alquilar y otro por dejar el inmueble listo.' : 'Quién se ocupa de tus inmuebles y cuánto cuesta.')}
    <div class="kpis">
      ${kpi(gestor ? 'Por cobrar' : 'Por pagar', bs(suma(pendientes)), gestor ? 'lo transfiere Administración' : 'se descuenta de tus alquileres', 'g')}
      ${kpi('Por alquilar', bs(de('cobro', 'estadia', 'ajuste')), 'en ' + hoy().slice(0, 4))}
      ${kpi('Por preparar', bs(de('preparacion')), 'en ' + hoy().slice(0, 4))}
      ${kpi('Insumos reembolsados', bs(de('gastos')), 'en ' + hoy().slice(0, 4))}
    </div>
    <section>
      <h2>Encargos</h2>
      <div>
        ${encargos.map((e) => h`
          <a class="linea" href="#encargo-${e.id}">
            <div>
              <b>${nombreInmueble(e.inm)}</b>
              <small>${nombreUsuario(gestor ? estado.inmuebles[e.inm]?.dueno : e.gestor)}: ${porcentaje(e.comision)} por alquilar, ${porcentaje(e.preparacion)} por preparar</small>
            </div>
            ${chip(...ESTADOS_ENCARGO[e.estado])}
            ${icono('chevron-right')}
          </a>
        `)}
        ${porInmueble.map((p) => h`<div class="linea"><div><b>${p.titulo}</b><small>Lo administras tú</small></div>${boton('encargar', 'Encargar a un gestor', 'sec', { id: p.id })}</div>`)}
      </div>
      ${!encargos.length && gestor && vacio('handshake', 'Sin encargos', 'Cuando un propietario te proponga su inmueble, lo verás aquí.', enlace('hoy', 'Ir a Hoy', 'sec'))}
    </section>
    ${l.length > 0 && h`
      <section>
        <h2>Movimientos</h2>
        <div class="scroll">
          <table>
            <thead><tr><th>Concepto</th><th>Fecha</th><th class="r">Monto</th><th>Estado</th></tr></thead>
            <tbody>
              ${l.map((c) => h`
                <tr>
                  <td class="name">${c.concepto}<small>${nombreInmueble(c.inm)}</small></td>
                  <td>${fecha(c.fecha)}</td>
                  <td class="r">${bs(c.monto)}</td>
                  <td>${c.pagada ? chip(`Pagada el ${fecha(c.pagada)}`, 'ok') : chip('Pendiente', 'esp')}</td>
                </tr>
              `)}
            </tbody>
          </table>
        </div>
      </section>
    `}
  `;
};
