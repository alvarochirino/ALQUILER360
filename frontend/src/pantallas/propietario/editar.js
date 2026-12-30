// Publicar o editar una ficha
import { CONDICIONES, MODALIDADES, SERVICIOS, TIPOS } from '@alquiler360/compartido/catalogos.js';
import L from 'leaflet';
import { boton, cabecera, enlace } from '../../componentes/basicos.js';
import { resumenNeto } from '../../componentes/costos.js';
import { areaTexto, campo, selector } from '../../componentes/formulario.js';
import { ajeno, pideRol } from '../../componentes/permisos.js';
import { esMio, zonas } from '../../estado/consultas.js';
import { estado } from '../../estado/estado.js';
import { rol, ui } from '../../estado/interfaz.js';
import { cercanos, distancia } from '../../estado/lugares.js';
import { crearMapa, pin } from '../../mapa/mapa.js';
import { $, crudo, h, icono } from '../../nucleo/dom.js';
import { fotoMini } from '../../nucleo/fotos.js';

export const vista = (id) => {
  if (id === 'nuevo' ? rol() !== 'propietario' : !['propietario', 'gestor'].includes(rol())) return pideRol('propietario');
  if (id !== 'nuevo' && !esMio(id)) return ajeno();
  const precios = rol() === 'propietario'; // el gestor edita la ficha, no los precios
  if (!ui.borrador || ui.borrador.id !== id)
    ui.borrador =
      id === 'nuevo'
        ? {
            id,
            titulo: '',
            tipo: 'depto',
            zona: '',
            dir: '',
            lat: -17.783,
            lng: -63.182,
            canon: '',
            expensas: 0,
            garantia: 1,
            minMeses: 6,
            precioDia: '',
            precioSemana: '',
            deposito: 0,
            capacidad: 2,
            horaEntrada: '15:00',
            horaSalida: '11:00',
            mods: ['anual'],
            opcion: { precio: '', abono: 30, plazo: 36 },
            dorm: 2,
            banos: 1,
            m2: '',
            parq: 0,
            amob: false,
            mascotas: true,
            serv: [],
            cond: { estructura: 4, pintura: 4, electrica: 4, agua: 4, carpinteria: 4 },
            desc: '',
            fotos: [],
            inventario: [],
          }
        : JSON.parse(JSON.stringify({ opcion: { precio: '', abono: 30, plazo: 36 }, ...estado.inmuebles[id] }));
  const b = ui.borrador;
  const ck = (n, v, t, on) =>
    h`
      <label class="tick">
        <input type="checkbox" id="e_${n}_${v}" name="e_${n}" value="${v}" ${on && crudo('checked')}>
        <span>${t}</span>
      </label>
    `;
  return h`
    ${cabecera(id === 'nuevo' ? 'Publicar inmueble' : 'Editar ficha', id === 'nuevo' ? 'El equipo la revisa antes de mostrarla.' : 'Si cambias el tipo, la ubicación o agregas fotos, el equipo la revisa de nuevo.', null, 'inmuebles')}
    <form class="form editor" data-f="ficha" data-id="${id}">
      <h2>Lo esencial</h2>
      ${campo('e_titulo', 'Título', 'text', b.titulo, 'required maxlength="70" placeholder="Qué es y dónde queda"')}
      ${selector('e_tipo', 'Tipo', Object.entries(TIPOS), b.tipo)}
      ${campo('e_dorm', 'Dormitorios', 'number', b.dorm, 'min="0" max="12" required')}
      ${campo('e_banos', 'Baños', 'number', b.banos, 'min="1" max="12" required')}
      ${campo('e_m2', 'Superficie (m²)', 'number', b.m2, 'min="8" max="5000" required')}
      ${campo('e_parq', 'Parqueos', 'number', b.parq, 'min="0" max="10"')}
      ${areaTexto('e_desc', 'Descripción', b.desc, 'maxlength="700" required')}
      <h2>Fotos</h2>
      <div class="ancho fotos-e" id="e_fotos">${editorFotos(b)}</div>
      <h2>Ubicación</h2>
      ${campo('e_zona', 'Zona o barrio', 'text', b.zona, 'required list="zs" maxlength="40"')}
      <datalist id="zs">${zonas().map((z) => h`<option value="${z}">`)}</datalist>
      ${campo('e_dir', 'Referencia (sin número de puerta)', 'text', b.dir, 'required maxlength="90"')}
      <div class="ancho">
        <p class="nota">Toca el mapa para mover el punto.</p>
        <div class="mapa chico" id="mapae"></div>
        <div id="e_lug">${ventajasEditor(b)}</div>
      </div>
      <h2>Cómo se alquila</h2>
      <fieldset class="ancho">
        <legend>Modalidades</legend>
        ${Object.entries(MODALIDADES).map(([k, t]) => ck('mods', k, t, b.mods.includes(k)))}
      </fieldset>
      ${!precios && h`<p class="aviso ancho">Los precios los cambia el propietario. Puedes escribirle tu propuesta desde el encargo.</p>`}
      <h2>Por meses</h2>
      ${campo('e_canon', 'Alquiler mensual (Bs)', 'number', b.canon, `min="100" max="200000" required ${precios ? '' : 'readonly'}`)}
      ${campo('e_expensas', 'Expensas (Bs)', 'number', b.expensas, `min="0" ${precios ? '' : 'readonly'}`)}
      ${selector(
    'e_garantia',
    'Garantía',
    [
      [1, '1 mes'],
      [2, '2 meses'],
      [3, '3 meses'],
    ],
    b.garantia,
    precios ? '' : 'disabled',
  )}
      ${campo('e_min', 'Mínimo de meses', 'number', b.minMeses, 'min="1" max="60"')}
      <div class="ancho" id="e_neto">${b.canon ? resumenNeto(+b.canon) : ''}</div>
      <p class="nota ancho">Si marcas solo “Por días o semanas”, el alquiler mensual queda como referencia y no se muestra.</p>
      <h2>Por días o semanas</h2>
      ${campo('e_dia', 'Precio por noche (Bs)', 'number', b.precioDia || '', `min="0" max="50000" placeholder="Solo si alquilas por días" ${precios ? '' : 'readonly'}`)}
      ${campo('e_semana', 'Precio por semana (Bs)', 'number', b.precioSemana || '', `min="0" max="300000" placeholder="Opcional" ${precios ? '' : 'readonly'}`)}
      ${campo('e_deposito', 'Depósito por daños (Bs)', 'number', b.deposito || 0, `min="0" max="50000" ${precios ? '' : 'readonly'}`)}
      ${campo('e_capacidad', 'Personas como máximo', 'number', b.capacidad || 2, 'min="1" max="30" required')}
      ${campo('e_hentra', 'Entrada desde', 'time', b.horaEntrada || '15:00', 'required')}
      ${campo('e_hsale', 'Salida hasta', 'time', b.horaSalida || '11:00', 'required')}
      <p class="nota ancho">La política de cancelación se define en la ficha, en “Cambiar cancelación”. Si no la cambias, vale la general.</p>
      <h2>Opción a compra y condiciones</h2>
      ${campo('e_precio', 'Precio de compra (Bs)', 'number', b.opcion.precio, `min="0" placeholder="Solo con opción a compra" ${precios ? '' : 'readonly'}`)}
      ${campo('e_abono', '% del alquiler que se abona', 'number', b.opcion.abono, 'min="0" max="100"')}
      <fieldset class="ancho">
        <legend>Condiciones</legend>
        ${ck('flags', 'amob', 'Amoblado (requiere inventario)', b.amob)}
        ${ck('flags', 'mascotas', 'Acepta mascotas', b.mascotas)}
      </fieldset>
      <fieldset class="ancho col2">
        <legend>Servicios</legend>
        ${Object.entries(SERVICIOS).map(([k, t]) => ck('serv', k, t, b.serv.includes(k)))}
      </fieldset>
      <h2>Estado físico</h2>
      ${Object.entries(CONDICIONES).map(([k, t]) =>
    selector(
      'e_cond_' + k,
      t,
      [
        [5, '5, como nuevo'],
        [4, '4, bueno'],
        [3, '3, usado'],
        [2, '2, necesita arreglos'],
        [1, '1, malo'],
      ],
      b.cond[k],
    ),
  )}
      <div class="ancho acciones">
        <button class="b pri">${id === 'nuevo' ? 'Enviar a revisión' : 'Guardar cambios'}</button>
        ${enlace('inmuebles', 'Cancelar', 'txt')}
      </div>
    </form>
  `;
};

export const editorFotos = (b) =>
  h`
    ${b.fotos.map((f, i) => h`
      <div class="fe">
        <img src="${fotoMini(f)}" alt="Foto ${i + 1}">
        ${i > 0 && boton('fprim', 'Portada', 'chico', { i })}
        <button type="button" class="qx" data-a="fquita" data-i="${i}" aria-label="Quitar foto ${i + 1}">${icono('x')}</button>
      </div>
    `)}
    <label class="fe mas" for="e_file">
      ${icono('camera')}
      <span>Agregar fotos</span>
      <input id="e_file" type="file" accept="image/*" multiple data-sube="ficha">
    </label>
  `;

export const ventajasEditor = (b) => {
  const c = cercanos(b).slice(0, 4);
  return c.length ? h`<p class="nota">Ventajas que se mostrarán: ${c.map((x) => `${x.n} (${distancia(x.d)})`).join(', ')}.</p>` : '';
};

export const alMontar = () => {
  const n = $('#mapae');
  const b = ui.borrador;
  if (!n) return;
  const m = crearMapa(n, { rueda: false });
  m.setView([b.lat, b.lng], 14);
  const k = L.marker([b.lat, b.lng], { icon: pin(icono('house'), 'casa'), alt: 'Ubicación del inmueble' }).addTo(m);
  m.on('click', (e) => {
    b.lat = +e.latlng.lat.toFixed(5);
    b.lng = +e.latlng.lng.toFixed(5);
    k.setLatLng(e.latlng);
    $('#e_lug').innerHTML = ventajasEditor(b);
  });
};
