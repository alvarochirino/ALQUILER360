// Una reserva por días
import { costosEstadia } from '@alquiler360/compartido/estadias.js';
import { difDias } from '@alquiler360/compartido/fechas.js';
import { bs, fecha } from '@alquiler360/compartido/formato.js';
import { cabecera, chip, enlace, fila, vacio } from '../../componentes/basicos.js';
import { bloqueEstadia, filasPrecio, noches, totalEstadia } from '../../componentes/estadia.js';
import { ESTADOS_ESTADIA, nombreCanal } from '../../componentes/estados.js';
import { administra, encargoDe, misEstadias, nombreUsuario } from '../../estado/consultas.js';
import { estado } from '../../estado/estado.js';
import { rol } from '../../estado/interfaz.js';
import { h } from '../../nucleo/dom.js';
import { fotoMini } from '../../nucleo/fotos.js';

export const vista = (id) => {
  const e = misEstadias().find((x) => x.id === id);
  if (!e) return vacio('calendar', 'No encontramos esa reserva', 'Entra con el perfil del huésped, del propietario o de su gestor.', enlace('estadias', 'Ver reservas', 'sec'));
  const p = estado.inmuebles[e.inm];
  const q = rol();
  const encargo = encargoDe(e.inm);
  const k = costosEstadia(e.alquiler, e.deposito, e.t, encargo?.estado === 'activo' ? encargo : null);
  const preparacion = Object.values(estado.preparaciones).find((l) => l.estadia === id);
  return h`
    ${cabecera(p.titulo, q === 'inquilino' ? `Te recibe ${nombreUsuario(p.gestor || p.dueno)}` : `Reserva de ${nombreUsuario(e.inq)}`, chip(...ESTADOS_ESTADIA[e.estado]), q === 'inquilino' ? 'alquiler' : 'estadias')}
    <div class="con-top">
      <a href="#ficha-${p.id}"><img src="${fotoMini(p.fotos[0])}" alt="Ver la ficha de ${p.titulo}"></a>
      <div>
        ${fila('Entrada', `${fecha(e.entrada)}, desde las ${p.horaEntrada}`)}
        ${fila('Salida', `${fecha(e.salida)}, hasta las ${p.horaSalida}`)}
        ${fila('Tiempo', noches(difDias(e.entrada, e.salida)))}
        ${fila('Personas', e.personas)}
      </div>
    </div>
    ${bloqueEstadia(e)}
    <div class="dos">
      <section class="panel">
        <h2>${q === 'inquilino' ? 'Lo que pagas' : 'Lo que paga el huésped'}</h2>
        ${filasPrecio(e).map(([t, v]) => fila(t, v))}
        ${fila('Total', bs(totalEstadia(e)), 'tot')}
        ${e.pagado && fila(`Pagado el ${fecha(e.pagado)}`, nombreCanal(e.canal))}
        ${e.danos > 0 && fila('Descuento por daños', '− ' + bs(e.danos))}
        ${e.devolucion != null && fila(e.devueltoEn ? `Devuelto el ${fecha(e.devueltoEn)}` : 'Por devolver', bs(e.devolucion))}
      </section>
      ${(administra() || q === 'admin') && h`
        <section class="panel">
          <h2>Reparto del alquiler</h2>
          ${fila('Alquiler', bs(k.alquiler))}
          ${fila('Plataforma y canal de cobro', '− ' + bs(k.plataforma))}
          ${k.gestor > 0 && fila('Gestor, por alquilar', '− ' + bs(k.gestor))}
          ${k.preparacion > 0 && fila('Gestor, por dejarlo listo', '− ' + bs(k.preparacion))}
          ${fila('Neto del propietario', bs(k.neto), 'tot')}
          <p class="nota">Antes de impuestos y de los insumos que se reembolsan.</p>
        </section>
      `}
    </div>
    <section class="acciones">
      ${enlace('chat-' + id, 'Mensajes', 'sec', 'message-circle')}
      ${preparacion && (administra() || q === 'admin') && enlace('preparacion-' + preparacion.id, 'Preparación', 'sec', 'sparkles')}
      ${enlace('ficha-' + p.id, 'Ver ficha', 'txt')}
    </section>
    <section>
      <h2>Historial</h2>
      <ol class="hist">${[...e.hist].reverse().map(([f, t]) => h`<li><time>${fecha(f)}</time>${t}</li>`)}</ol>
    </section>
  `;
};
