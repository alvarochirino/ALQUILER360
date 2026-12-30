// Cobranza y mora
import { etapaMora } from '@alquiler360/compartido/cobros.js';
import { bs } from '@alquiler360/compartido/formato.js';
import { cabecera } from '../../componentes/basicos.js';
import { filaCobro } from '../../componentes/cobro.js';
import { soloAdmin } from '../../componentes/permisos.js';
import { costos, masBaratos, precio, todosCobros } from '../../estado/consultas.js';
import { estado } from '../../estado/estado.js';
import { enDemo } from '../../estado/interfaz.js';
import { h } from '../../nucleo/dom.js';

export const vista = soloAdmin(() => {
  const co = todosCobros();
  const conf = co.filter((x) => x.estado === 'confirmar');
  const mora = co.filter((x) => x.estado === 'pendiente' && x.atraso > 0).sort((a, b) => b.atraso - a.atraso);
  return h`
    ${cabecera('Cobranza y mora', 'Primero el diálogo; lo legal es el último paso.')}
    <ol class="escalera">
      ${[1, 6, 11, 21].map((d) => {
    const e = etapaMora(d);
    const n = mora.filter((x) => etapaMora(x.atraso).n === e.n);
    return h`
        <li class="${n.length ? 'on' : ''}">
          <b>${e.t}</b>
          <small>${['1 a 5 días', '6 a 10 días', '11 a 20 días', 'Más de 20 días'][e.n - 1]}</small>
          <p>${e.a}</p>
          <strong>${n.length} ${n.length === 1 ? 'cobro' : 'cobros'}, ${bs(n.reduce((a, x) => a + x.saldo, 0))}</strong>
        </li>
      `;
  })}
    </ol>
    ${conf.length > 0 && h`<section><h2>Pagos por confirmar</h2><div class="cobros">${conf.map(filaCobro)}</div></section>`}
    <section>
      <h2>En mora</h2>
      ${mora.length ? h`<div class="cobros">${mora.map(filaCobro)}</div>` : h`
        <p class="gris">
          ${enDemo('Nadie está en mora. Adelanta el tiempo en Operación para probar esta pantalla.', 'Nadie está en mora.')}
        </p>
      `}
    </section>
    ${mora.length > 0 &&
    h`
      <section class="panel">
        <h2>Alternativas para no perder la vivienda</h2>
        ${[...new Set(mora.map((x) => x.con))].map((id) => {
      const c = estado.contratos[id];
      const u = estado.usuarios[c.inq];
      const m = masBaratos(estado.inmuebles[c.inm], u.ingreso);
      return h`
          <p>
            ${u.nombre} declara ${bs(u.ingreso)} de ingreso y paga ${bs(costos(c.canon, c.expensas).totalInq)}. ${m.length ? 'Opciones más económicas: ' + m.map(({ q }) => `${q.titulo} (${bs(precio(q))})`).join('; ') + '.' : 'Hoy no hay una opción publicada más económica; conviene un plan de pagos.'}
          </p>
        `;
    })}
      </section>
    `}
  `;
});
