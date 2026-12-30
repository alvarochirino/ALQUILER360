// Verificación de fichas
import { bs } from '@alquiler360/compartido/formato.js';
import { boton, cabecera, chip } from '../../componentes/basicos.js';
import { ESTADOS_INMUEBLE } from '../../componentes/estados.js';
import { soloAdmin } from '../../componentes/permisos.js';
import { nombreUsuario } from '../../estado/consultas.js';
import { estado } from '../../estado/estado.js';
import { h } from '../../nucleo/dom.js';
import { fotoMini } from '../../nucleo/fotos.js';

export const vista = soloAdmin(() => {
  const o = { revision: 0, observado: 1 };
  const l = Object.values(estado.inmuebles).sort((a, b) => (o[a.estado] ?? 2) - (o[b.estado] ?? 2));
  return h`
    ${cabecera('Verificación de fichas', 'Se revisa propiedad, fotos, ubicación e inventario antes de publicar.')}
    ${[
    l.filter((p) => o[p.estado] != null),
    l.filter((p) => o[p.estado] == null),
  ].map((g, i) => {
    const c = g.map((p) => {
      const ok = [
        ['Al menos 4 fotos', p.fotos.length >= 4],
        ['Ubicación en el mapa', !!p.lat],
        ['Inventario cargado', !p.amob || p.inventario.length > 0],
        ['Descripción completa', p.desc.length > 60],
      ];
      return h`
      <article class="mio">
        <a href="#ficha-${p.id}"><img src="${fotoMini(p.fotos[0])}" alt="" loading="lazy"></a>
        <div>
          <div class="tit"><b>${p.titulo}</b>${chip(...ESTADOS_INMUEBLE[p.estado])}</div>
          <small>${nombreUsuario(p.dueno)} · ${p.zona} · ${bs(p.canon)}</small>
          <div class="chips">${ok.map(([t, v]) => chip(t, v ? 'ok' : 'mal'))}</div>
          ${p.estado === 'revision' && h`
            <div class="acciones">
              ${boton('verificar', 'Aprobar y publicar', 'pri', { id: p.id })}
              ${boton('observar', 'Devolver con observación', 'sec', { id: p.id })}
            </div>
          `}
        </div>
      </article>
    `;
    });
    return i ? h`<details><summary>Fichas ya aprobadas<em>${g.length}</em></summary><div class="tics">${c}</div></details>` : c;
  })}
  `;
});
