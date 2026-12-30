// Lista de control para dejar un inmueble listo
import { bs, fecha } from '@alquiler360/compartido/formato.js';
import { cabecera, chip, enlace, fila, vacio } from '../../componentes/basicos.js';
import { ESTADOS_PREPARACION } from '../../componentes/estados.js';
import { areaTexto, campo } from '../../componentes/formulario.js';
import { encargoDe, esMio, nombreUsuario } from '../../estado/consultas.js';
import { estado } from '../../estado/estado.js';
import { rol, ui } from '../../estado/interfaz.js';
import { crudo, h, icono } from '../../nucleo/dom.js';
import { fotoOk } from '../../nucleo/fotos.js';

export const vista = (id) => {
  const l = estado.preparaciones[id];
  if (!l || !(esMio(l.inm) || l.responsable === ui.usuario || rol() === 'admin'))
    return vacio('sparkles', 'No encontramos esa preparación', 'Entra con el perfil del gestor o del propietario.', enlace('preparaciones', 'Ver preparaciones', 'sec'));
  const p = estado.inmuebles[l.inm];
  const lista = l.estado === 'lista';
  const edita = !lista && [l.responsable, p.dueno].includes(ui.usuario);
  const hechas = l.tareas.filter((t) => t.hecha).length;
  const insumos = estado.insumos[l.inm] || [];
  const estadia = estado.estadias[l.estadia];
  const encargo = encargoDe(l.inm);
  const honorario = lista ? l.honorario : encargo?.estado === 'activo' && encargo.gestor === l.responsable ? (l.base * encargo.preparacion) / 100 : 0;
  // Lo escrito se conserva aunque la pantalla se vuelva a dibujar al marcar una tarea
  const borrador = ui.preparacion?.id === id ? ui.preparacion : (ui.preparacion = { id });
  const guarda = (clave) => `data-guarda="${clave}"`;
  return h`
    ${cabecera('Preparar inmueble', p.titulo, chip(...ESTADOS_PREPARACION[l.estado]), rol() === 'propietario' ? 'inmuebles' : 'preparaciones')}
    <div class="avance"><i style="width:${(hechas / l.tareas.length) * 100}%"></i></div>
    <section>
      <h2>${hechas} de ${l.tareas.length} tareas</h2>
      <div class="tareas">
        ${l.tareas.map((t) => h`
          <button type="button" class="tarea" data-a="tarea" data-id="${id}" data-t="${t.id}" data-v="${t.hecha ? 0 : 1}" aria-pressed="${String(t.hecha)}" ${!edita && crudo('disabled')}>
            <i>${icono('check')}</i>
            <span>${t.texto}</span>
          </button>
        `)}
      </div>
    </section>
    ${(edita || l.fotos.length > 0) && h`
      <section>
        <h2>Fotos</h2>
        <div class="fotos-e">
          ${l.fotos.map((f, i) => h`
            <div class="fe">
              <img src="${fotoOk(f)}" alt="Foto ${i + 1} de la preparación">
              ${edita && h`<button type="button" class="qx" data-a="prepquita" data-id="${id}" data-i="${i}" aria-label="Quitar foto ${i + 1}">${icono('x')}</button>`}
            </div>
          `)}
          ${edita && l.fotos.length < 12 && h`
            <label class="fe mas" for="pr_file">
              ${icono('camera')}
              <span>Agregar fotos</span>
              <input id="pr_file" type="file" accept="image/*" multiple data-sube="preparacion" data-id="${id}">
            </label>
          `}
        </div>
      </section>
    `}
    ${edita ? h`
      <form class="form panel" data-f="finpreparacion" data-id="${id}">
        <h2>Material higiénico e insumos</h2>
        ${insumos.length ? h`
          <p class="nota ancho">Escribe cuánto hay ahora. Para terminar, cada uno debe llegar a su mínimo.</p>
          ${insumos.map((x) => campo('in_' + x.id, `${x.nombre}, mínimo ${x.minimo}`, 'number', borrador['in_' + x.id] ?? x.stock, `min="0" max="999" required inputmode="numeric" ${guarda('in_' + x.id)}`))}
        ` : h`<p class="nota ancho">Este inmueble no tiene una lista de insumos. Puedes crearla en Inmuebles.</p>`}
        ${campo('pr_gastos', encargo?.gestor === l.responsable ? 'Compras por reembolsar (Bs)' : 'Compras (Bs)', 'number', borrador.pr_gastos ?? l.gastos, `min="0" max="20000" step="any" inputmode="decimal" ${guarda('pr_gastos')}`)}
        ${estadia && campo('pr_danos', `Daños a descontar del depósito de ${bs(estadia.deposito)}`, 'number', borrador.pr_danos ?? 0, `min="0" max="${+estadia.deposito}" step="any" inputmode="decimal" ${guarda('pr_danos')}`)}
        ${areaTexto('pr_nota', estadia ? 'Nota (si hay daños, el huésped la verá)' : 'Nota', borrador.pr_nota ?? l.nota, `maxlength="400" ${guarda('pr_nota')}`)}
        <div class="ancho acciones"><button class="b pri">Dejar listo</button></div>
      </form>
    ` : insumos.length > 0 && !lista && h`<section class="panel"><h2>Insumos</h2>${insumos.map((x) => fila(x.nombre, `${x.stock} de ${x.minimo}`, x.stock < x.minimo ? 'ojo' : ''))}</section>`}
    <section class="panel">
      ${fila('Responsable', nombreUsuario(l.responsable))}
      ${fila('Abierta el', fecha(l.fecha))}
      ${lista && fila('Terminada el', fecha(l.terminada))}
      ${honorario > 0 && fila('Honorario del gestor', bs(honorario))}
      ${lista && l.gastos > 0 && fila('Compras', bs(l.gastos))}
      ${lista && l.nota && h`<p class="cita">${l.nota}</p>`}
      ${estadia && h`<div class="acciones">${enlace('estadia-' + estadia.id, 'Ver la reserva', 'txt')}</div>`}
      ${estado.contratos[l.contrato] && h`<div class="acciones">${enlace('contrato-' + l.contrato, 'Ver el contrato', 'txt')}</div>`}
    </section>
  `;
};
