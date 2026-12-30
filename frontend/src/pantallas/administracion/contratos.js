// Todos los contratos
import { MODALIDADES } from '@alquiler360/compartido/catalogos.js';
import { finDePlazo } from '@alquiler360/compartido/cobros.js';
import { bs, fecha } from '@alquiler360/compartido/formato.js';
import { cabecera, chip } from '../../componentes/basicos.js';
import { ESTADOS_CONTRATO } from '../../componentes/estados.js';
import { soloAdmin } from '../../componentes/permisos.js';
import { nombreInmueble, nombreUsuario } from '../../estado/consultas.js';
import { estado } from '../../estado/estado.js';
import { ui } from '../../estado/interfaz.js';
import { h } from '../../nucleo/dom.js';

export const vista = soloAdmin(
  () =>
    h`
      ${cabecera('Contratos', `${Object.keys(estado.contratos).length} registrados`)}
      <div class="estados">
        ${['', ...Object.keys(ESTADOS_CONTRATO)].map((e) => h`
          <button type="button" data-a="verCon" data-e="${e}" aria-pressed="${String((ui.con || '') === e)}">
            <b>${Object.values(estado.contratos).filter((c) => !e || c.estado === e).length}</b>
            <span>${e ? ESTADOS_CONTRATO[e][0] : 'Todos'}</span>
          </button>
        `)}
      </div>
      <div class="scroll">
        <table>
          <thead>
            <tr>
              <th>Inmueble</th>
              <th>Inquilino</th>
              <th>Propietario</th>
              <th>Modalidad</th>
              <th class="r">Alquiler</th>
              <th>Vence</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            ${Object.values(
      estado.contratos,
    )
      .filter((c) => !ui.con || c.estado === ui.con)
      .map(
        (c) =>
          h`
              <tr>
                <td class="name"><a href="#contrato-${c.id}">${nombreInmueble(c.inm)}</a></td>
                <td>${nombreUsuario(c.inq)}</td>
                <td>${nombreUsuario(c.dueno)}</td>
                <td>${MODALIDADES[c.modalidad]}</td>
                <td class="r">${bs(c.canon)}</td>
                <td>${fecha(finDePlazo(c))}</td>
                <td>${chip(...ESTADOS_CONTRATO[c.estado])}</td>
              </tr>
            `,
      )}
          </tbody>
        </table>
      </div>
    `,
);
