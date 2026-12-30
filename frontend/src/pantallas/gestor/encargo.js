// Propuesta o encargo de un inmueble a un gestor
import { bs, fecha, porcentaje } from '@alquiler360/compartido/formato.js';
import { cabecera, chip, enlace, fila, vacio } from '../../componentes/basicos.js';
import { botonesEncargo } from '../../componentes/encargo.js';
import { ESTADOS_ENCARGO } from '../../componentes/estados.js';
import { esMio, nombreUsuario, soloPorDias } from '../../estado/consultas.js';
import { estado } from '../../estado/estado.js';
import { rol, ui } from '../../estado/interfaz.js';
import { h } from '../../nucleo/dom.js';
import { fotoMini } from '../../nucleo/fotos.js';

export const vista = (id) => {
  const e = estado.encargos[id];
  if (!e || !(e.gestor === ui.usuario || esMio(e.inm) || rol() === 'admin')) return vacio('handshake', 'No encontramos ese encargo', 'Entra con el perfil del gestor o del propietario.', enlace('inicio', 'Ir al inicio', 'sec'));
  const p = estado.inmuebles[e.inm];
  return h`
    ${cabecera(p.titulo, `${nombreUsuario(p.dueno)} y ${nombreUsuario(e.gestor)}`, chip(...ESTADOS_ENCARGO[e.estado]), rol() === 'admin' ? 'comisiones' : 'inmuebles')}
    <div class="con-top">
      <a href="#ficha-${p.id}"><img src="${fotoMini(p.fotos[0])}" alt="Ver la ficha de ${p.titulo}"></a>
      <div>
        ${fila('Zona', p.zona)}
        ${!soloPorDias(p) && fila('Alquiler mensual', bs(p.canon))}
        ${p.precioDia > 0 && fila('Por noche', bs(p.precioDia))}
        ${fila('Propuesto el', fecha(e.fecha))}
      </div>
    </div>
    <section class="panel">
      <h2>Condiciones</h2>
      ${fila('Por cada alquiler cobrado', porcentaje(e.comision))}
      ${fila('Por dejarlo listo al terminar', porcentaje(e.preparacion))}
      ${!soloPorDias(p) && fila('Ejemplo: un mes', bs((p.canon * e.comision) / 100))}
      ${p.precioDia > 0 && fila('Ejemplo: cinco noches y preparación', bs((p.precioDia * 5 * (e.comision + e.preparacion)) / 100))}
      ${e.mensaje && h`<p class="cita">${e.mensaje}</p>`}
      <p class="nota">
        Las compras de insumos se reembolsan aparte. El gestor muestra, responde, recibe y prepara; no firma contratos ni cambia precios. Cualquiera puede terminar el encargo, y lo ya ganado se paga.
      </p>
      <div class="acciones">${botonesEncargo(e)}${enlace('chat-' + id, 'Conversar', 'txt', 'message-circle')}</div>
    </section>
  `;
};
