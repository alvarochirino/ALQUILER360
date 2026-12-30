// Inmuebles del propietario o del gestor
import { contratoVigente } from '@alquiler360/compartido/catalogos.js';
import { porDias } from '@alquiler360/compartido/estadias.js';
import { bs, porcentaje } from '@alquiler360/compartido/formato.js';
import { boton, cabecera, chip, enlace, vacio } from '../../componentes/basicos.js';
import { botonesEncargo } from '../../componentes/encargo.js';
import { ESTADOS_INMUEBLE } from '../../componentes/estados.js';
import { soloAdministra } from '../../componentes/permisos.js';
import { costos, encargoDe, misInmuebles, nombreUsuario, preparacionAbierta, soloPorDias } from '../../estado/consultas.js';
import { estado } from '../../estado/estado.js';
import { rol, ui } from '../../estado/interfaz.js';
import { h } from '../../nucleo/dom.js';
import { fotoMini } from '../../nucleo/fotos.js';

/** Quién lo administra, con sus porcentajes. */
function lineaGestor(p, gestor) {
  const e = encargoDe(p.id);
  if (gestor) return h`<small>De ${nombreUsuario(p.dueno)}. Ganas ${porcentaje(e.comision)} por alquilar y ${porcentaje(e.preparacion)} por preparar</small>`;
  if (!e) return '';
  return h`<small>${e.estado === 'activo' ? 'Lo gestiona' : 'Propuesta enviada a'} ${nombreUsuario(e.gestor)}, ${porcentaje(e.comision)} por alquilar y ${porcentaje(e.preparacion)} por preparar</small>`;
}
const precios = (p, gestor) =>
  [
    !soloPorDias(p) && `alquiler ${bs(p.canon)}${gestor ? '' : `, neto estimado ${bs(costos(p.canon).netoFinal)}`}`,
    porDias(p) && `${bs(p.precioDia)} por noche`,
  ].filter(Boolean).join(' · ');

export const vista = soloAdministra(
  () => {
    const gestor = rol() === 'gestor';
    const propuestas = Object.values(estado.encargos).filter((e) => e.gestor === ui.usuario && e.estado === 'propuesto');
    return h`
      ${cabecera(gestor ? 'Inmuebles que gestionas' : 'Mis inmuebles', `${misInmuebles().length} ${gestor ? 'a tu cargo' : 'registrados'}`, !gestor && enlace('editar-nuevo', 'Publicar', 'pri', 'plus'))}
      ${propuestas.map((e) => h`
        <section class="panel">
          <h2>Te proponen ${estado.inmuebles[e.inm].titulo}</h2>
          <p>${nombreUsuario(estado.inmuebles[e.inm].dueno)} ofrece ${porcentaje(e.comision)} por alquilarlo y ${porcentaje(e.preparacion)} por dejarlo listo.</p>
          <div class="acciones">${botonesEncargo(e)}${enlace('encargo-' + e.id, 'Ver detalle', 'txt')}</div>
        </section>
      `)}
      ${misInmuebles().map(
        (p) => {
          const c = Object.values(estado.contratos).find((x) => x.inm === p.id && contratoVigente(x));
          const conHistorial = [...Object.values(estado.contratos), ...Object.values(estado.estadias)].some((x) => x.inm === p.id);
          const encargo = encargoDe(p.id);
          const preparacion = preparacionAbierta(p.id);
          const insumos = estado.insumos[p.id] || [];
          const bajos = insumos.filter((x) => x.stock < x.minimo).length;
          return h`
        <article class="mio">
          <a href="#ficha-${p.id}"><img src="${fotoMini(p.fotos[0])}" alt=""></a>
          <div>
            <div class="tit"><b>${p.titulo}</b>${chip(...ESTADOS_INMUEBLE[p.estado])}</div>
            <small>${p.zona} · ${precios(p, gestor)}</small>
            ${lineaGestor(p, gestor)}
            ${p.obs && p.estado === 'observado' && h`<p class="aviso esp">${p.obs}</p>`}
            <div class="acciones">
              ${enlace('editar-' + p.id, 'Editar', 'sec', 'pencil')}
              ${enlace('inventario-' + p.id, `Inventario (${p.inventario.length})`, 'sec', 'clipboard-check')}
              ${preparacion && enlace('preparacion-' + preparacion.id, 'Preparar', 'pri', 'sparkles')}
              ${(porDias(p) || p.gestor) && boton('insumos', bajos ? `Insumos, faltan ${bajos}` : insumos.length ? `Insumos (${insumos.length})` : 'Definir insumos', 'sec', { id: p.id }, 'package')}
              ${c && enlace('contrato-' + c.id, 'Contrato', 'sec', 'file-text')}
              ${p.estado === 'publicado' ? h`
                ${boton('estado', 'Pausar', 'txt', { id: p.id, e: 'pausado' })}
                ${boton('estado', 'Poner en mantenimiento', 'txt', { id: p.id, e: 'mantenimiento' })}
              ` : ['pausado', 'mantenimiento'].includes(p.estado) && boton('estado', 'Volver a publicar', 'sec', { id: p.id, e: 'publicado' })}
              ${!gestor && !encargo && boton('encargar', 'Encargar a un gestor', 'txt', { id: p.id })}
              ${encargo && enlace('encargo-' + encargo.id, encargo.estado === 'activo' ? 'Ver encargo' : 'Ver propuesta', 'txt')}
              ${!gestor && !conHistorial && ['revision', 'observado', 'pausado'].includes(p.estado) && boton('eliminar', 'Eliminar', 'txt', { id: p.id })}
            </div>
          </div>
        </article>
      `;
        },
      )}
      ${!misInmuebles().length && !propuestas.length && (gestor ? vacio('building-2', 'Todavía no gestionas inmuebles', 'Los propietarios te proponen los suyos desde su cuenta.') : vacio('house', 'Aún no tienes inmuebles', 'Publica el primero en unos minutos.', enlace('editar-nuevo', 'Publicar', 'pri')))}
    `;
  },
);
