// Portada
import { enlace } from '../../componentes/basicos.js';
import { campo, selector } from '../../componentes/formulario.js';
import { formInteres } from '../../componentes/interes.js';
import { tarjetaInmueble } from '../../componentes/tarjeta-inmueble.js';
import { zonas } from '../../estado/consultas.js';
import { estado } from '../../estado/estado.js';
import { enDemo, esDemo, ui, yo } from '../../estado/interfaz.js';
import { h, icono } from '../../nucleo/dom.js';

export const vista = () => {
  const n = Object.values(estado.inmuebles).filter((p) => p.estado === 'publicado').length;
  return h`
    <section class="porta">
      <picture>
        <source media="(max-width: 600px)" srcset="img/portada-celular.jpg">
        <img src="img/portada.jpg" alt="Casa con jardín, piscina y pérgola al atardecer">
      </picture>
      <div class="porta-t">
        <h1>Alquila y administra en un solo lugar</h1>
        <p>
          Encuentra vivienda en Santa Cruz con el costo completo a la vista, o deja tu inmueble en manos de un sistema que cobra, revisa y factura contigo.
        </p>
        <form class="buscador" data-f="buscar">
          ${selector('b_zona', 'Zona', [['', 'Toda la ciudad'], ...zonas().map((z) => [z, z])], ui.filtros.zona)}
          ${campo('b_max', 'Hasta (Bs al mes)', 'number', ui.filtros.max, 'min="0" step="100" inputmode="numeric" placeholder="Sin límite"')}
          <button class="b pri">${icono('search')}<span>Buscar</span></button>
        </form>
      </div>
    </section>
    <section class="accesos">
      <a href="#explorar" class="acc a1">
        <img src="img/mini/p01-sala.jpg" alt="" loading="lazy">
        ${icono('search')}
        <b>Busco alquilar</b>
        <span>${n} inmuebles por días, semanas o meses, con el costo completo a la vista</span>
      </a>
      <a href="#calculadora" class="acc a2">
        ${icono('house')}
        <b>Tengo un inmueble</b>
        <span>Calcula cuánto te queda neto y publícalo</span>
      </a>
      <button type="button" class="acc" data-a="perfiles">
        ${icono('sparkles')}
        <b>Gestiono inmuebles</b>
        <span>Recibe encargos y gana por alquilar y preparar</span>
      </button>
      <button type="button" class="acc" data-a="perfiles">
        ${icono('user')}
        <b>${enDemo('Entrar a la demo', yo() ? 'Mi cuenta' : 'Entrar')}</b>
        <span>${enDemo('Prueba cualquiera de los perfiles', 'Tus alquileres, pagos y mensajes')}</span>
      </button>
    </section>
    ${
      esDemo() &&
      h`
      <div class="acciones">
        ${enlace('manual', 'Ver el manual dinámico', 'sec', 'book-open')}
        ${enlace('datos', `Ver la base de ${Object.keys(estado.inmuebles).length} unidades`, 'sec', 'database')}
      </div>
    `
    }
    <section>
      <h2>Disponibles ahora</h2>
      <div class="cards">
        ${Object.values(estado.inmuebles)
          .filter((p) => p.estado === 'publicado')
          .sort((a, b) => b.nota - a.nota)
          .slice(0, 4)
          .map(tarjetaInmueble)}
      </div>
    </section>
    <section>
      <h2>Lo que cambia para cada parte</h2>
      <div class="partes">
        <div class="panel">
          <h3>Si alquilas</h3>
          <ul class="lis">
            <li>Alquilas por días, semanas o meses, con el total a la vista.</li>
            <li>Revisas el inventario objeto por objeto y queda registrado.</li>
            <li>Si un mes se complica, propones un acuerdo desde la app.</li>
            <li>Pagar a tiempo suma puntos y mejora tu perfil.</li>
          </ul>
        </div>
        <div class="panel">
          <h3>Si eres propietario</h3>
          <ul class="lis">
            <li>Conoces tu neto estimado, con comisión e impuestos separados.</li>
            <li>Comparas solicitudes con historial de pago e ingresos.</li>
            <li>Sigues cobros, mora y mantenimiento en una pantalla.</li>
            <li>Puedes encargarlo a un gestor y seguir decidiendo tú.</li>
          </ul>
        </div>
        <div class="panel">
          <h3>Si gestionas inmuebles</h3>
          <ul class="lis">
            <li>Recibes encargos de propietarios con tu comisión acordada.</li>
            <li>Respondes solicitudes y recibes a los huéspedes.</li>
            <li>Preparas cada inmueble con una lista de tareas e insumos.</li>
            <li>Ganas por alquilarlo y por dejarlo listo.</li>
          </ul>
        </div>
      </div>
    </section>
    <section class="panel" id="interes">
      <h2>${enDemo('¿Quieres participar en la prueba?', '¿Quieres que te contactemos?')}</h2>
      <p>Déjanos cómo contactarte y qué necesitas resolver.</p>
      ${formInteres()}
    </section>
  `;
};
