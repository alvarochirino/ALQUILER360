// Ranking de inquilinos e identidades por verificar
import { fecha, numero } from '@alquiler360/compartido/formato.js';
import { avatar, boton, cabecera } from '../../componentes/basicos.js';
import { soloAdmin } from '../../componentes/permisos.js';
import { nombreUsuario, reputacion } from '../../estado/consultas.js';
import { estado } from '../../estado/estado.js';
import { ui } from '../../estado/interfaz.js';
import { h, icono } from '../../nucleo/dom.js';

export const vista = soloAdmin(() => {
  const l = Object.values(estado.usuarios)
    .filter((u) => u.rol === 'inquilino')
    .map((u) => ({ u, r: reputacion(u.id) }))
    .sort((a, b) => b.r.nota - a.r.nota);
  const premios = Object.values(estado.canjes).filter((x) => !x.usado);
  const porVerificar = [...l.map(({ u }) => u), ...Object.values(estado.usuarios).filter((u) => u.rol === 'propietario')].filter((u) => !u.verif);
  return h`
    ${cabecera('Ranking de inquilinos', 'Se calcula con hechos registrados y cada persona puede ver su detalle.')}
    ${porVerificar.length > 0 && h`
      <section>
        <h2>Identidades por verificar</h2>
        <div class="usus">
          ${porVerificar.map((u) => h`
            <div class="linea">
              ${avatar(u.nombre)}
              <div><b>${u.nombre}</b><small>${u.rol === 'propietario' ? 'Propietario' : u.oficio}</small></div>
              ${boton('verusuario', 'Verificar', 'sec', { id: u.id }, 'shield-check')}
            </div>
          `)}
        </div>
      </section>
    `}
    ${premios.length > 0 && h`
      <section>
        <h2>Premios por entregar</h2>
        ${premios.map((x) => h`
          <div class="linea">
            ${icono('gift')}
            <div><b>${x.nombre}</b><small>${nombreUsuario(x.inq)}, canjeado el ${fecha(x.fecha)}</small></div>
            ${boton('entregarpremio', 'Marcar entregado', 'sec', { id: x.id })}
          </div>
        `)}
      </section>
    `}
    <div class="rank">
      ${l.slice(0, ui.rk ? 999 : 12).map(({ u, r }, i) => h`
        <article class="panel">
          <div class="tit">
            <b class="pos">${i + 1}</b>
            ${avatar(u.nombre)}
            <div><b>${u.nombre}</b><small>${numero(r.puntos)} puntos disponibles</small></div>
            <span class="rk n-${r.nivel.toLowerCase()}">${r.nota}<small>${r.nivel}</small></span>
          </div>
          ${r.partes.map(([t, v]) => h`<div class="rb"><span>${t}</span><div class="avance"><i style="width:${v}%"></i></div><b>${Math.round(v)}</b></div>`)}
        </article>
      `)}
    </div>
    ${l.length > 12 && !ui.rk && boton('verRk', `Ver los ${l.length} inquilinos`, 'sec')}
    <p class="nota">
      Pesos: pago puntual 50%, cuidado del inmueble 20%, trato 10%, antigüedad 10%, identidad verificada 10%. No usa datos personales como edad, origen o familia.
    </p>
  `;
});
