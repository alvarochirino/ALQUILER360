// Tarifas, identidades, lista de contratos y herramientas de la demo.
import { fecha } from '@alquiler360/compartido/formato.js';
import { hoyEnBolivia } from '@alquiler360/compartido/fechas.js';
import { boton } from '../componentes/basicos.js';
import { abrirDialogo } from '../componentes/dialogo.js';
import { areaTexto, formularioDialogo } from '../componentes/formulario.js';
import { enviar, estado, hoy } from '../estado/estado.js';
import { ui } from '../estado/interfaz.js';
import { render } from '../navegacion/render.js';
import { h } from '../nucleo/dom.js';
import { CAMPOS_TARIFAS } from '../pantallas/administracion/tarifas.js';
import { PRUEBAS } from '../pantallas/demo/pruebas.js';
import { cantidad, copiar, hecho, valor } from './comunes.js';

export const acciones = {
  async verusuario({ id }) {
    await enviar('POST', `/usuarios/${id}/verificar`);
    hecho('Identidad marcada como verificada (simulado).');
  },
  /** La clave se muestra una sola vez: en la base queda solo su cifrado. */
  clavetemporal({ id, n }) {
    abrirDialogo(
      'Clave temporal',
      h`
        <p>${n} dejará de entrar con su clave actual y se cerrarán sus sesiones. Antes, confirma que la persona es quien dice ser.</p>
        <div class="acciones">${boton('clavetemporalok', 'Crear clave temporal', 'pri', { id, n })}${boton('cerrar', 'Volver', 'sec')}</div>
      `,
    );
  },
  async clavetemporalok({ id, n }) {
    const { clave } = await enviar('POST', `/usuarios/${id}/clave`);
    abrirDialogo(
      'Clave temporal',
      h`
        <p>Entrégala a ${n} por un canal seguro. Se muestra solo ahora; debe cambiarla en “Mi cuenta”.</p>
        <p class="clave-t">${clave}</p>
        ${boton('cerrar', 'Listo', 'pri')}
      `,
    );
  },
  async tarifas0() {
    await enviar('DELETE', '/tarifas');
    hecho('Tarifas iniciales restauradas.');
  },
  verCon({ e }) {
    ui.con = e;
    render();
  },
  verRk() {
    ui.rk = 1;
    render();
  },

  // ---------- Solo en la demo
  async tiempo({ n }) {
    await enviar('POST', '/demo/tiempo', { dias: +n });
    hecho(`La demo está en el ${fecha(hoy())}.`);
  },
  async resultado({ id, r }) {
    if (r === 'mal') {
      const campo = areaTexto('fa_t', 'Describe lo que esperabas y lo que pasó', estado.pruebas[id]?.nota, 'required maxlength="500"');
      return abrirDialogo('¿Qué falló?', formularioDialogo('fallo', id, campo, 'Guardar'));
    }
    await enviar('POST', `/demo/pruebas/${id}`, { resultado: 'ok' });
    render();
  },
  informe() {
    const lineas = PRUEBAS.map(([id, nombre]) => {
      const r = estado.pruebas[id];
      return `- ${nombre}: ${r?.res === 'ok' ? 'funciona' : r?.res === 'mal' ? 'PROBLEMA, ' + r.nota : 'sin probar'}`;
    });
    return copiar(`Informe de pruebas ALQUILER 360, ${fecha(hoyEnBolivia())}\n` + lineas.join('\n'), 'Informe copiado.');
  },
  reiniciar() {
    abrirDialogo(
      'Reiniciar la demo',
      h`
        <p>
          Se borran los cambios hechos por todas las personas en la demo compartida y vuelven los datos de ejemplo. Los interesados no se borran.
        </p>
        <div class="acciones">${boton('reiniciarok', 'Sí, reiniciar', 'pel')}${boton('cerrar', 'Cancelar', 'sec')}</div>
      `,
    );
  },
  async reiniciarok() {
    await enviar('POST', '/demo/reiniciar');
    hecho('Demo reiniciada.');
  },
};

export const formularios = {
  async tarifas(f) {
    const nuevas = {};
    for (const [, campos] of CAMPOS_TARIFAS) for (const [clave] of campos) nuevas[clave] = cantidad(f, 't_' + clave);
    await enviar('PUT', '/tarifas', nuevas);
    hecho('Tarifas guardadas.');
  },
  async fallo(f, id) {
    await enviar('POST', `/demo/pruebas/${id}`, { resultado: 'mal', nota: valor(f, 'fa_t') });
    hecho('Anotado.');
  },
};
