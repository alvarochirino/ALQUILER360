// Actas de ingreso y salida
import { objetosDelActa } from '@alquiler360/compartido/actas.js';
import { ESTADOS_OBJ } from '@alquiler360/compartido/catalogos.js';
import { liquidarContrato } from '@alquiler360/compartido/cobros.js';
import { sumaDias } from '@alquiler360/compartido/fechas.js';
import { DIAS_DEVOLUCION } from '@alquiler360/compartido/salida.js';
import { bs, fecha } from '@alquiler360/compartido/formato.js';
import { boton, cabecera, chip, fila, vacio } from '../../componentes/basicos.js';
import { detalleLiquidacion } from '../../componentes/contrato.js';
import { ajeno } from '../../componentes/permisos.js';
import { cobrosDe, esParte } from '../../estado/consultas.js';
import { estado } from '../../estado/estado.js';
import { enDemo, rol, ui } from '../../estado/interfaz.js';
import { h, icono } from '../../nucleo/dom.js';
import { fotoOk } from '../../nucleo/fotos.js';

export const vista = (id) => {
  const c = estado.contratos[id];
  const p = estado.inmuebles[c?.inm];
  if (c && !esParte(c)) return ajeno();
  if (!c) return vacio('clipboard-check', 'No encontramos esa acta', '');
  const sal = c.estado === 'salida' || c.actaOut;
  const k = sal ? 'actaOut' : 'actaIn';
  const a = c[k] || { items: {} };
  const edita = ['entrega', 'salida'].includes(c.estado) && rol() !== 'admin';
  const objs = objetosDelActa(p);
  const rev = objs.filter((o) => a.items[o.id]).length;
  const cobros = sal ? cobrosDe(c) : [];
  const porConfirmar = c.estado === 'salida' && cobros.some((x) => x.estado === 'confirmar');
  const cierre = sal && (c.estado === 'cerrado' ? c.liquidacion : liquidarContrato(c, objs, cobros));
  const soyParte = [c.inq, c.dueno].includes(ui.usuario); // el gestor revisa, pero no da la conformidad
  const yaMio = c.inq === ui.usuario ? a.inq : a.due;
  const ambs = [...new Set(objs.map((o) => o.amb))];
  return h`
    ${cabecera(sal ? 'Acta de salida' : 'Acta de ingreso', p.titulo, chip(`${rev} de ${objs.length} revisados`, rev === objs.length ? 'ok' : 'esp'), 'contrato-' + id)}
    <div class="avance"><i style="width:${(rev / objs.length) * 100}%"></i></div>
    ${edita && rev < objs.length && h`<div class="acciones">${boton('todook', 'Marcar el resto como está en la ficha', 'sec', { id }, 'check')}</div>`}
    ${ambs.map(
    (m) =>
      h`
      <section class="amb">
        <h2>${m}</h2>
        ${objs
        .filter((o) => o.amb === m)
        .map((o) => {
          const r = a.items[o.id];
          const ref = sal ? (c.actaIn?.items?.[o.id]?.estado ?? o.estado) : o.estado;
          return h`
          <div class="obj ${r ? 'hecho' : ''}">
            <div>
              <b>${o.cant > 1 ? o.cant + ' × ' : ''}${o.obj}</b>
              <small>
                ${sal ? 'Al ingresar' : 'En la ficha'}: ${ESTADOS_OBJ[ref] || 'Falta'}
                ${o.valor > 0 ? ` · reposición ${bs(o.valor)}` : ''}
              </small>
              ${r?.nota && h`<small class="obs">${r.nota}</small>`}
              ${r?.foto && h`<img class="fm" src="${fotoOk(r.foto)}" alt="Foto de ${o.obj}">`}
            </div>
            ${edita && !yaMio ? h`
              <div class="seg">
                ${[...ESTADOS_OBJ, 'Falta'].map((t, i) => h`
                  <button type="button" data-a="obj" data-id="${id}" data-o="${o.id}" data-n="${i}" aria-pressed="${String(r?.estado === i)}">
                    ${t}
                  </button>
                `)}
                <button type="button" data-a="objnota" data-id="${id}" data-o="${o.id}" aria-label="Agregar nota o foto a ${o.obj}">
                  ${icono('camera')}
                </button>
              </div>
            ` : r ? chip([...ESTADOS_OBJ, 'Falta'][r.estado], r.estado > 2 ? 'mal' : 'ok') : chip('Sin revisar', 'neu')}
          </div>
        `;
        })}
      </section>
    `,
  )}
    ${cierre && h`
      <section class="panel">
        <h2>Garantía</h2>
        ${detalleLiquidacion(c.garantia, cierre)}
        <p class="nota">
          Un daño nuevo descuenta 40% del valor de reposición; un faltante, el 100%. Los alquileres sin pagar también se cubren con la garantía. ${c.estado === 'salida' && ` La devolución se hace hasta el ${fecha(sumaDias(c.fin, DIAS_DEVOLUCION))}.`}
        </p>
      </section>
    `}
    <section class="panel">
      ${fila('Conformidad del inquilino', a.inq ? 'Aceptada' : 'Pendiente')}
      ${fila('Conformidad del propietario', a.due ? 'Aceptada' : 'Pendiente')}
      ${porConfirmar && h`<p class="aviso esp">Hay un pago por confirmar. Administración debe revisarlo antes de cerrar.</p>`}
      ${edita && soyParte && !yaMio && !porConfirmar && boton('conforme', 'Estoy conforme con el acta', 'pri', { id, falta: objs.length - rev })}
      ${edita && !soyParte && !yaMio && h`<p class="aviso">Revisa cada objeto en nombre del propietario. La conformidad la dan el propietario y el inquilino.</p>`}
      ${edita && soyParte && yaMio && h`
        <p class="aviso">
          Ya aceptaste. ${enDemo('Falta la otra parte: cambia de perfil para continuar la prueba.', 'Falta la conformidad de la otra parte.')}
        </p>
      `}
    </section>
  `;
};
