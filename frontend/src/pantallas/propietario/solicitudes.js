// Solicitudes y visitas recibidas
import { fecha } from '@alquiler360/compartido/formato.js';
import { avatar, boton, cabecera, chip, enlace, fila, vacio } from '../../componentes/basicos.js';
import { ESTADOS_SOLICITUD, ESTADOS_VISITA } from '../../componentes/estados.js';
import { soloAdministra } from '../../componentes/permisos.js';
import { esMio, nombreInmueble, nombreUsuario, precio, reputacion, solicitudesRecibidas } from '../../estado/consultas.js';
import { estado, hoy } from '../../estado/estado.js';
import { rol } from '../../estado/interfaz.js';
import { h } from '../../nucleo/dom.js';

export const vista = soloAdministra(() => {
  const l = solicitudesRecibidas().sort((a, b) => (b.estado === 'enviada') - (a.estado === 'enviada'));
  const vi = Object.values(estado.visitas).filter((v) => esMio(v.inm));
  return h`
    ${cabecera('Solicitudes', rol() === 'gestor' ? 'Ordenadas por reputación. Al aceptar se genera el contrato, que firma el propietario.' : 'Ordenadas por reputación. La decisión es tuya o de tu gestor.')}
    ${l.map((s) => {
    const r = reputacion(s.inq);
    const u = estado.usuarios[s.inq];
    const tot = precio(estado.inmuebles[s.inm]);
    const rel = u.ingreso > 0 ? Math.round((tot / u.ingreso) * 100) : null;
    const libre = estado.inmuebles[s.inm].estado === 'publicado';
    return h`
      <article class="panel sol">
        <div class="tit">
          ${avatar(u.nombre)}
          <div>
            <b>${u.nombre}</b>
            <small>${u.oficio}${u.verif ? ', identidad verificada' : ', identidad sin verificar'}</small>
          </div>
          <span class="rk n-${r.nivel.toLowerCase()}">${r.nota}<small>${r.nivel}</small></span>
        </div>
        <p class="cita">${s.mensaje}</p>
        <div class="tres">
          ${fila('Inmueble', nombreInmueble(s.inm))}
          ${fila('Plazo', `${s.meses} meses desde ${fecha(s.desde)}`)}
          ${fila('Pago sobre ingreso declarado', rel == null ? 'No declaró ingreso' : rel + '%', rel == null || rel > 30 ? 'ojo' : '')}
          ${fila('Personas', s.personas)}
          ${fila('Pagos con historial', r.historia || 'Sin historial')}
        </div>
        <div class="acciones">
          ${s.estado === 'enviada' ? h`
            ${libre ? boton('aprobar', 'Aceptar y generar contrato', 'pri', { id: s.id }) : chip('El inmueble no está publicado', 'esp')}
            ${boton('rechazar', 'No aceptar', 'sec', { id: s.id })}
          ` : chip(...ESTADOS_SOLICITUD[s.estado])}
          ${s.estado !== 'aprobada' && enlace('chat-' + s.id, 'Conversar', 'txt', 'message-circle')}
        </div>
      </article>
    `;
  })}
    ${!l.length && vacio('users', 'Sin solicitudes', 'Llegarán aquí cuando alguien quiera tu inmueble.')}
    ${vi.length > 0 && h`
      <section>
        <h2>Visitas</h2>
        ${vi.map((v) => h`
          <div class="linea">
            <div><b>${nombreUsuario(v.inq)}</b><small>${nombreInmueble(v.inm)}, ${fecha(v.fecha)} a las ${v.hora}</small></div>
            ${v.estado === 'pedida' && v.fecha >= hoy() ? boton('visok', 'Confirmar', 'sec', { id: v.id }) : chip(...ESTADOS_VISITA[v.estado])}
            ${v.estado !== 'cancelada' && v.fecha >= hoy() && boton('vcancela', 'Cancelar', 'txt', { id: v.id })}
          </div>
        `)}
      </section>
    `}
  `;
});
