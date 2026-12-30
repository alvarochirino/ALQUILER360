// Firma, garantía, actas de inventario y salida.
import { objetosDelActa } from '@alquiler360/compartido/actas.js';
import { finDePlazo } from '@alquiler360/compartido/cobros.js';
import { sumaDias } from '@alquiler360/compartido/fechas.js';
import { bs, fecha } from '@alquiler360/compartido/formato.js';
import { DIAS_DEVOLUCION, DIAS_MAXIMO_SALIDA, DIAS_PREAVISO, cobroHasta, primeraSalida } from '@alquiler360/compartido/salida.js';
import { boton, fila } from '../componentes/basicos.js';
import { textoContrato } from '../componentes/contrato.js';
import { abrirDialogo, aviso, cerrarDialogo } from '../componentes/dialogo.js';
import { areaTexto, campo, formularioDialogo } from '../componentes/formulario.js';
import { actaDe } from '../estado/consultas.js';
import { enviar, estado, hoy } from '../estado/estado.js';
import { ui, yo } from '../estado/interfaz.js';
import { render } from '../navegacion/render.js';
import { ir } from '../navegacion/rutas.js';
import { escapar, h } from '../nucleo/dom.js';
import { subirFoto } from '../nucleo/fotos.js';
import { hecho, valor } from './comunes.js';

/** Guarda la revisión de uno o varios objetos: { [idObjeto]: { estado, nota, foto } } */
async function revisar(contratoId, objetos) {
  await enviar('PATCH', `/contratos/${contratoId}/acta`, { objetos });
  render();
}

const soyInquilino = (c) => c.inq === ui.usuario;
/** Hasta cuándo se paga según la fecha elegida. */
function resumenSalida(c, dia) {
  if (!dia) return '';
  const hasta = cobroHasta(c, { fecha: dia, aviso: hoy(), porInquilino: soyInquilino(c) });
  return h`
    ${fila('El alquiler se paga hasta', fecha(hasta))}
    ${hasta > dia && h`<p class="aviso esp">Avisas con menos de ${DIAS_PREAVISO} días: se cobran los días que faltan para completarlos.</p>`}
  `;
}

export const acciones = {
  contrato({ id }) {
    abrirDialogo('Contrato de alquiler', textoContrato(estado.contratos[id]));
  },
  firmar({ id }) {
    const nombre = campo('fi_nombre', 'Escribe tu nombre completo para firmar', 'text', '', `required placeholder="${escapar(yo().nombre)}"`);
    abrirDialogo('Firmar contrato', h`${textoContrato(estado.contratos[id])}${formularioDialogo('firma', id, nombre, 'Firmar')}`);
  },
  async garantia({ id }) {
    await enviar('POST', `/contratos/${id}/garantia`);
    hecho('Garantía registrada.');
  },
  salir({ id }) {
    const c = estado.contratos[id];
    const primera = primeraSalida(c, hoy(), soyInquilino(c));
    const conAviso = sumaDias(hoy(), DIAS_PREAVISO);
    const sugerida = conAviso > primera ? conAviso : primera;
    abrirDialogo(
      'Avisar salida',
      formularioDialogo(
        'salida',
        id,
        h`
          <p class="ancho">${soyInquilino(c) ? `Puedes irte cuando quieras. Si avisas con ${DIAS_PREAVISO} días, pagas solo los días que ocupas.` : `El inquilino necesita aviso previo: la salida puede ser desde el ${fecha(primera)}.`}</p>
          ${campo('sa_fecha', 'Día de salida', 'date', sugerida, `min="${primera}" max="${sumaDias(hoy(), DIAS_MAXIMO_SALIDA)}" required data-calcula="salida"`)}
          <div class="ancho" data-resultado>${resumenSalida(c, sugerida)}</div>
          <p class="nota ancho">Ese día se revisa el inventario. La garantía cubre daños y alquileres sin pagar, y el resto se devuelve hasta ${DIAS_DEVOLUCION} días después.</p>
        `,
        'Avisar salida',
        boton('cerrar', 'Volver', 'sec'),
      ),
    );
  },
  devolvercontrato({ id, m }) {
    abrirDialogo(
      'Registrar devolución',
      h`
        <p>Confirma que ya transferiste ${bs(+m)} al inquilino. Se le avisará.</p>
        <div class="acciones">${boton('devolvercontratook', 'Ya se devolvió', 'pri', { id })}${boton('cerrar', 'Volver', 'sec')}</div>
      `,
    );
  },
  async devolvercontratook({ id }) {
    await enviar('POST', `/contratos/${id}/devolucion`);
    hecho('Devolución registrada.');
  },
  async anularsalida({ id }) {
    await enviar('DELETE', `/contratos/${id}/salida`);
    hecho('Salida anulada: el contrato sigue activo.');
  },
  mediar({ id }) {
    const texto = h`<p class="ancho">Se cierra con lo registrado en el acta, aunque falte la conformidad de una parte. Úsalo si no responde o no hay acuerdo.</p>${areaTexto('me_motivo', 'Qué se resolvió', '', 'required maxlength="300"')}`;
    abrirDialogo('Cerrar por mediación', formularioDialogo('mediar', id, texto, 'Cerrar contrato'));
  },
  cancelarcontrato({ id }) {
    const c = estado.contratos[id];
    const texto = h`
      <p class="ancho">El inmueble vuelve a ofrecerse${c.garantiaPagada ? ' y la garantía se devuelve completa al inquilino' : ''}. No se puede deshacer.</p>
      ${areaTexto('cc_motivo', 'Motivo (lo verá la otra parte)', '', 'required maxlength="300"')}
    `;
    abrirDialogo('Cancelar contrato', formularioDialogo('cancelarcontrato', id, texto, 'Cancelar contrato', boton('cerrar', 'Volver', 'sec')));
  },
  renovar({ id }) {
    const texto = h`
      <p class="ancho">El plazo actual termina el ${fecha(finDePlazo(estado.contratos[id]))}. El alquiler se mantiene igual y la otra parte debe aceptar.</p>
      ${campo('rn_meses', 'Meses que se agregan', 'number', 12, 'min="1" max="36" required')}
    `;
    abrirDialogo('Proponer renovación', formularioDialogo('renovar', id, texto, 'Enviar propuesta'));
  },
  async renovarok({ id, r }) {
    const acepta = r === '1';
    await enviar('POST', `/contratos/${id}/renovacion/respuesta`, { acepta });
    hecho(acepta ? 'Contrato renovado.' : 'La propuesta quedó sin efecto.');
  },

  // ---------- Actas
  obj: ({ id, o, n }) => revisar(id, { [o]: { estado: +n } }),
  /** Marca lo que falta como estaba: en la ficha (ingreso) o en el acta de ingreso (salida). */
  todook({ id }) {
    const c = estado.contratos[id];
    const revisados = actaDe(id).items;
    const objetos = {};
    for (const o of objetosDelActa(estado.inmuebles[c.inm])) {
      if (revisados[o.id]) continue;
      const alIngresar = c.estado === 'salida' ? c.actaIn?.items?.[o.id]?.estado : undefined;
      objetos[o.id] = { estado: alIngresar ?? o.estado };
    }
    return revisar(id, objetos);
  },
  objnota({ id, o }) {
    abrirDialogo(
      'Nota del objeto',
      formularioDialogo(
        'objnota',
        id + '|' + o,
        h`
          ${areaTexto('on_nota', 'Observación', actaDe(id).items[o]?.nota, 'maxlength="200"')}
          <label class="campo ancho" for="on_foto"><span>Foto</span><input id="on_foto" type="file" accept="image/*"></label>
        `,
        'Guardar',
      ),
    );
  },
  async conforme({ id, falta }) {
    if (+falta > 0) return aviso(`Faltan ${falta} objetos por revisar.`);
    const { estado: nuevo } = await enviar('POST', `/contratos/${id}/acta/conformidad`);
    hecho({ activo: 'Contrato activo.', cerrado: 'Contrato cerrado.' }[nuevo] || 'Conformidad registrada.');
  },
};

export const calculos = {
  salida: (f) => resumenSalida(estado.contratos[f.dataset.id], valor(f, 'sa_fecha')),
};

export const formularios = {
  async salida(f, id) {
    const dia = valor(f, 'sa_fecha');
    await enviar('POST', `/contratos/${id}/salida`, { fecha: dia });
    hecho(`Salida programada para el ${fecha(dia)}. Se avisó a la otra parte.`);
  },
  async mediar(f, id) {
    await enviar('POST', `/contratos/${id}/salida/mediar`, { motivo: valor(f, 'me_motivo') });
    hecho('Contrato cerrado por mediación.');
  },
  async cancelarcontrato(f, id) {
    await enviar('POST', `/contratos/${id}/cancelar`, { motivo: valor(f, 'cc_motivo') });
    hecho('Contrato cancelado.');
  },
  async renovar(f, id) {
    await enviar('POST', `/contratos/${id}/renovacion`, { meses: +valor(f, 'rn_meses') });
    hecho('Propuesta enviada. Falta la respuesta de la otra parte.');
  },
  async firma(f, id) {
    const { estado: nuevo } = await enviar('POST', `/contratos/${id}/firmar`, { nombre: valor(f, 'fi_nombre') });
    hecho(nuevo === 'entrega' ? 'Contrato firmado. Sigue la entrega con inventario.' : 'Firmaste. Falta la otra parte.');
  },
  async objnota(f, id) {
    const [contratoId, objetoId] = id.split('|');
    const archivo = f.elements.on_foto.files[0];
    const cambio = { estado: actaDe(contratoId).items[objetoId]?.estado ?? 1, nota: valor(f, 'on_nota') };
    if (archivo) cambio.foto = await subirFoto(archivo);
    await revisar(contratoId, { [objetoId]: cambio });
    cerrarDialogo();
  },
};
