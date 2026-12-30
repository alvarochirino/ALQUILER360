// Ficha de un inmueble
import { CONDICIONES, ESTADOS_OBJ, MODALIDADES, SERVICIOS, esFotoDeMuestra } from '@alquiler360/compartido/catalogos.js';
import { cancelacionDe, costosEstadia, textoPolitica, modsMensuales, porDias } from '@alquiler360/compartido/estadias.js';
import { bs, fecha, mes, porcentaje } from '@alquiler360/compartido/formato.js';
import L from 'leaflet';
import { avatar, boton, chip, enlace, fila, vacio } from '../../componentes/basicos.js';
import { calendario } from '../../componentes/estadia.js';
import { ESTADOS_INMUEBLE } from '../../componentes/estados.js';
import { caracteristicas } from '../../componentes/tarjeta-inmueble.js';
import { costos, esMio, masBaratos, precio } from '../../estado/consultas.js';
import { estado, hoy, tarifas } from '../../estado/estado.js';
import { enDemo, rol, ui, yo } from '../../estado/interfaz.js';
import { CATLUG, cercanos, distancia } from '../../estado/lugares.js';
import { crearMapa, pin } from '../../mapa/mapa.js';
import { $, escapar, h, icono } from '../../nucleo/dom.js';
import { fotoMini, fotoOk } from '../../nucleo/fotos.js';

export const barraCond = (n) =>
  h`
    <span class="pts" role="img" aria-label="${n} de 5">
      ${[1, 2, 3, 4, 5].map((i) => h`<i class="${i <= n ? 'on' : ''}"></i>`)}
    </span>
  `;

export const vista = (id) => {
  const p = estado.inmuebles[id];
  if (!p)
    return vacio(
      'house',
      'Este inmueble ya no existe',
      enDemo('Puede haberse retirado de la demo.', 'Puede haberse alquilado o retirado.'),
      enlace('explorar', 'Ver otros', 'sec'),
    );
  const k = costos(p.canon, p.expensas);
  const d = estado.usuarios[p.dueno];
  const ce = cercanos(p).filter((x) => x.d < 4);
  const bar = masBaratos(p);
  const u = yo();
  const mia = esMio(id) || rol() === 'admin';
  const mensual = modsMensuales(p).length > 0;
  const dias = porDias(p);
  const abierta = !mia && p.estado === 'publicado';
  const g = estado.usuarios[p.gestor];
  const cincoNoches = dias && costosEstadia(p.precioDia, 0, tarifas());
  const ing = u?.ingreso;
  const i = ui.foto % p.fotos.length;
  const amb = Object.groupBy ? Object.groupBy(p.inventario, (o) => o.amb) : p.inventario.reduce((a, o) => ((a[o.amb] ||= []).push(o), a), {});
  return h`
    <article class="ficha">
      <a class="volver" href="#${mia ? (rol() === 'admin' ? 'verificacion' : 'inmuebles') : 'explorar'}">
        ${icono('chevron-left')}Volver
      </a>
      <div class="gal">
        <button type="button" class="gal-g" data-marco data-a="foto" data-i="${i}" aria-label="Ampliar foto">
          <img id="fotog" src="${fotoOk(p.fotos[i])}" alt="Foto ${i + 1} de ${p.titulo}">
        </button>
        <div class="gal-m">
          ${p.fotos.map((f, j) => h`
            <button type="button" data-a="mini" data-i="${j}" aria-pressed="${String(j === i)}" aria-label="Foto ${j + 1}">
              <img src="${fotoMini(f)}" alt="" loading="lazy">
            </button>
          `)}
        </div>
      </div>
      ${esFotoDeMuestra(p.fotos[0]) && h`
        <p class="nota">
          Imágenes referenciales, generadas por computadora.${!p.amob && ' Este inmueble se alquila sin amoblar.'}
        </p>
      `}
      <div class="fi-cols">
        <div class="fi-iz">
          <div class="fi-t">
            <div><h1>${p.titulo}</h1><p class="gris">${icono('map-pin')}${p.dir}</p></div>
            <button type="button" class="fav suelto" data-a="fav" data-id="${p.id}" aria-pressed="${String(ui.fav.includes(p.id))}" aria-label="Guardar">
              ${icono('heart')}
            </button>
          </div>
          <div class="dat gr">
            ${caracteristicas(p)}
            ${p.amob && h`<span>${icono('sofa')}Amoblado</span>`}
            ${p.mascotas && h`<span>${icono('paw-print')}Mascotas</span>`}
          </div>
          <div class="chips">
            ${p.verificado ? chip(h`${icono('shield-check')}Ficha verificada`, 'ok') : chip('Pendiente de verificación', 'esp')}
            ${p.estado !== 'publicado' && chip(...ESTADOS_INMUEBLE[p.estado])}
            ${p.mods.map((m) => chip(MODALIDADES[m], m === 'opcion' ? 'opc' : ''))}
          </div>
          <p class="desc">${p.desc}</p>
          <section>
            <h2>Ventajas de la ubicación</h2>
            <ul class="lugs">
              ${ce.slice(0, 8).map((x) => h`
                <li>
                  ${icono(CATLUG[x.c][0])}
                  <div><b>${x.n}</b><small>${CATLUG[x.c][1]}</small></div>
                  <span>${distancia(x.d)}</span>
                </li>
              `)}
            </ul>
            <div class="mapa chico" id="mapaf"></div>
            <p class="nota">
              Distancias en línea recta. Lugares tomados de Overture Maps; confirma los que sean decisivos para ti.
            </p>
          </section>
          ${dias && h`<section><h2>Disponibilidad por días</h2>${calendario(p)}</section>`}
          <section>
            <h2>Servicios y comodidades</h2>
            <ul class="serv">${p.serv.map((s) => h`<li>${icono('check')}${SERVICIOS[s]}</li>`)}</ul>
          </section>
          <section>
            <h2>Estado físico</h2>
            <div class="cond">
              ${Object.entries(CONDICIONES).map(([c, t]) => h`<div><span>${t}</span>${barraCond(p.cond[c])}</div>`)}
            </div>
          </section>
          ${p.inventario.length > 0 && h`
            <section>
              <h2>Inventario incluido</h2>
              <p>
                ${p.inventario.reduce((a, o) => a + o.cant, 0)} objetos con valor de reposición de ${bs(p.inventario.reduce((a, o) => a + o.cant * o.valor, 0))}. Se revisan contigo al entrar y al salir.
              </p>
              ${Object.entries(amb).map(([a, l]) => h`
                <details>
                  <summary>${a}<em>${l.length}</em></summary>
                  ${l.map((o) => fila(`${o.cant > 1 ? o.cant + ' × ' : ''}${o.obj}`, ESTADOS_OBJ[o.estado]))}
                </details>
              `)}
            </section>
          `}
          ${p.mods.includes('opcion') && h`
            <section class="panel opc">
              <h2>Opción a compra</h2>
              <p>
                El ${porcentaje(p.opcion.abono)} de cada alquiler pagado se abona al precio, durante un máximo de ${p.opcion.plazo} meses.
              </p>
              <div class="tres">
                ${fila('Precio acordado', bs(p.opcion.precio))}
                ${fila('Abono al mes', bs((p.canon * p.opcion.abono) / 100))}
                ${fila('Abono al final', bs(((p.canon * p.opcion.abono) / 100) * p.opcion.plazo))}
              </div>
            </section>
          `}
          ${bar.length > 0 && h`
            <section>
              <h2>Opciones más económicas</h2>
              <div class="cards tres-c">
                ${bar.map(({ q, d }) => h`
                  <a class="mini" href="#ficha-${q.id}">
                    <img src="${fotoMini(q.fotos[0])}" alt="" loading="lazy">
                    <b>${bs(precio(q))}</b>
                    <span>${q.titulo}</span>
                    <small>${q.zona}, a ${distancia(d)}</small>
                  </a>
                `)}
              </div>
            </section>
          `}
        </div>
        <aside class="fi-de">
          ${dias && h`
            <div class="caja">
              <div class="fi-p"><b>${bs(p.precioDia)}</b><span>por noche</span></div>
              ${p.precioSemana > 0 && fila('Por semana', bs(p.precioSemana))}
              ${fila(`Servicio de plataforma (${porcentaje(tarifas().servicio)})`, `${bs(cincoNoches.servicio)} por noche`)}
              ${p.deposito > 0 && fila('Depósito, se devuelve', bs(p.deposito))}
              ${fila('Personas', `hasta ${p.capacidad}`)}
              ${fila('Entrada y salida', `desde las ${p.horaEntrada}, hasta las ${p.horaSalida}`)}
              <p class="nota">${textoPolitica(cancelacionDe(p, tarifas()))}</p>
              ${mia && rol() !== 'gestor' && boton('cancelacion', 'Cambiar cancelación', 'sec', { id: p.id }, 'calendar')}
              ${abierta ? boton('reservar', 'Reservar por días', 'pri', { id: p.id }, 'calendar') : !mia && h`<p class="aviso">No recibe reservas por ahora.</p>`}
            </div>
          `}
          <div class="caja">
            ${mensual ? h`
            <div class="fi-p"><b>${bs(k.totalInq)}</b><span>al mes, todo incluido</span></div>
            ${fila('Alquiler', bs(p.canon))}
            ${p.expensas > 0 && fila('Expensas', bs(p.expensas))}
            ${fila(`Servicio de plataforma (${porcentaje(tarifas().servicio)})`, bs(k.inq.servicio))}
            ${k.inq.seguro > 0 && fila('Seguro del inquilino', bs(k.inq.seguro))}
            <hr>
            ${fila('Garantía, se devuelve', bs(p.canon * p.garantia))}
            ${fila('Para entrar', bs(k.totalInq + p.canon * p.garantia), 'tot')}
            <p class="nota">Factura por el alquiler: ${d?.nombre}. Factura por el servicio: ALQUILER 360.</p>
            ${ing && rol() === 'inquilino' && h`
              <p class="aviso ${k.totalInq > ing * 0.3 ? 'esp' : 'ok'}">
                Equivale al ${porcentaje(Math.round((k.totalInq / ing) * 100))} de tu ingreso${k.totalInq > ing * 0.3 ? '. Se recomienda hasta 30%.' : '.'}
              </p>
            `}
            <p class="gris">Disponible desde el ${fecha(p.disponible)}. Mínimo ${p.minMeses} ${p.minMeses === 1 ? 'mes' : 'meses'}.</p>
            ` : ''}
            ${mia ? h`
              ${esMio(id) && enlace('editar-' + p.id, 'Editar ficha', 'pri', 'pencil')}
              ${rol() === 'admin' && p.estado === 'revision' && h`
                ${boton('verificar', 'Aprobar y publicar', 'pri', { id: p.id }, 'shield-check')}
                ${boton('observar', 'Devolver con observación', 'sec', { id: p.id })}
              `}
            ` : abierta ? h`
              ${mensual && boton('solicitar', dias ? 'Solicitar por meses' : 'Solicitar alquiler', dias ? 'sec' : 'pri', { id: p.id })}
              ${boton('visita', 'Pedir una visita', 'sec', { id: p.id }, 'calendar')}
            ` : h`<p class="aviso">No recibe solicitudes por ahora.</p>`}
            <div class="due">
              ${avatar(d?.nombre)}
              <div>
                <b>${d?.nombre}</b>
                <small>${d?.verif ? 'Propietario verificado' : 'Propietario'}, desde ${mes(d?.desde || hoy())}</small>
              </div>
            </div>
            ${g && h`
              <div class="due">
                ${avatar(g.nombre)}
                <div><b>${g.nombre}</b><small>${g.verif ? 'Gestor verificado' : 'Gestor'}, te atiende y te recibe</small></div>
              </div>
            `}
          </div>
        </aside>
      </div>
      ${abierta && h`
        <div class="cta-m">
          ${dias ? h`<div><b>${bs(p.precioDia)}</b><small>por noche${mensual ? `, ${bs(k.totalInq)} al mes` : ''}</small></div>${boton('reservar', 'Reservar', 'pri', { id: p.id })}` : h`<div><b>${bs(k.totalInq)}</b><small>total al mes</small></div>${boton('solicitar', 'Solicitar', 'pri', { id: p.id })}`}
        </div>
      `}
    </article>
  `;
};

export const alMontar = (id) => {
  const p = estado.inmuebles[id];
  const n = $('#mapaf');
  if (!p || !n) return;
  const m = crearMapa(n, { rueda: false, leaflet: { dragging: !L.Browser.mobile } });
  const g = [[p.lat, p.lng]];
  L.marker(g[0], { icon: pin(icono('house'), 'casa'), alt: 'Ubicación aproximada' }).addTo(m);
  cercanos(p)
    .slice(0, 8)
    .forEach((x) => {
      if (x.d < 3) {
        g.push([x.y, x.x]);
        L.marker([x.y, x.x], { icon: pin(icono(CATLUG[x.c][0]), 'poi'), title: x.n, alt: x.n })
          .bindTooltip(escapar(x.n))
          .addTo(m);
      }
    });
  m.fitBounds(g, { padding: [28, 28], maxZoom: 15 });
};
