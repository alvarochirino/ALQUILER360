// Calculadora del propietario
import { boton, cabecera, enlace } from '../../componentes/basicos.js';
import { desglose } from '../../componentes/costos.js';
import { formInteres } from '../../componentes/interes.js';
import { enDemo, rol, ui } from '../../estado/interfaz.js';
import { h } from '../../nucleo/dom.js';

export const vista =
  () => h`
    ${cabecera('¿Cuánto te queda por tu alquiler?', 'Mueve el monto y mira en qué se reparte.')}
    <section class="panel">
      <div class="calc">
        <label class="campo" for="c_canon">
          <span>Alquiler mensual (Bs)</span>
          <input id="c_canon" type="number" min="0" step="100" inputmode="numeric" value="${ui.calc.canon}" data-calc="canon">
        </label>
        <input type="range" id="c_rango" min="500" max="15000" step="100" value="${ui.calc.canon}" data-calc="canon" aria-label="Alquiler mensual">
        <label class="campo" for="c_exp">
          <span>Expensas (Bs)</span>
          <input id="c_exp" type="number" min="0" step="10" inputmode="numeric" value="${ui.calc.expensas}" data-calc="expensas">
        </label>
      </div>
      <div id="desglose">${desglose(ui.calc.canon, ui.calc.expensas)}</div>
    </section>
    <div class="acciones">
      ${rol() === 'propietario' ? enlace('editar-nuevo', 'Publicar mi inmueble', 'pri', 'plus') : boton('perfiles', enDemo('Publicar en la demo como propietario', 'Entrar como propietario para publicar'), 'pri')}
    </div>
    ${rol() !== 'admin' && h`<section class="panel"><h2>Quiero que me contacten</h2>${formInteres()}</section>`}
    <p class="nota">Las tarifas son supuestos de trabajo que se ajustan en Administración.</p>
  `;
