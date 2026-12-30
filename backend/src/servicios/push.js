// Envío de notificaciones a los celulares por el servicio de Expo (Android y iPhone).
// Los avisos ya están guardados: si Expo falla, la persona igual los ve al abrir la web o la app.
import { bd } from '../base-datos/conexion.js';
import { configuracion } from '../configuracion.js';
import { borrarDispositivos, borrarRecibos, guardarRecibos, recibosPorRevisar, tomarPorEnviar } from '../repositorios/avisos.js';

const LOTE = 100; // máximo de Expo por envío
const SIN_APP = 'DeviceNotRegistered'; // desinstaló la app o quitó el permiso

async function llamar(ruta, cuerpo) {
  const respuesta = await fetch(configuracion.expoUrl + ruta, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...(configuracion.expoToken && { Authorization: `Bearer ${configuracion.expoToken}` }) },
    body: JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(10_000),
  });
  if (!respuesta.ok) throw new Error(`Expo respondió ${respuesta.status}`);
  return (await respuesta.json()).data;
}

let enCurso = false;
let pendiente = false;
/** Envía lo que esté por salir. Se llama después de cada acción, sin hacer esperar a la persona. */
export async function despachar() {
  if (enCurso) return void (pendiente = true);
  enCurso = true;
  try {
    do {
      pendiente = false;
      const avisos = await tomarPorEnviar(bd);
      for (let i = 0; i < avisos.length; i += LOTE) await enviarLote(avisos.slice(i, i + LOTE));
    } while (pendiente);
  } catch (error) {
    console.error('No se pudieron enviar notificaciones:', error.message);
  } finally {
    enCurso = false;
  }
}
async function enviarLote(lote) {
  const respuestas = await llamar('/send', lote.map((x) => ({ to: x.token, title: x.titulo, body: x.texto, sound: 'default', channelId: 'general', data: { ruta: x.ruta } })));
  const recibos = [];
  const vencidos = [];
  respuestas.forEach((r, i) => {
    if (r.status === 'ok') recibos.push({ id: r.id, token: lote[i].token });
    else if (r.details?.error === SIN_APP) vencidos.push(lote[i].token);
    else console.error('Notificación rechazada:', r.message);
  });
  if (recibos.length) await guardarRecibos(bd, recibos);
  if (vencidos.length) await borrarDispositivos(bd, vencidos);
}

/** Revisa si los envíos llegaron y olvida los celulares que ya no tienen la app. */
export async function revisarRecibos() {
  const recibos = await recibosPorRevisar(bd);
  if (!recibos.length) return;
  const resultado = await llamar('/getReceipts', { ids: recibos.map((r) => r.id) });
  const vencidos = recibos.filter((r) => resultado[r.id]?.details?.error === SIN_APP);
  for (const r of Object.values(resultado)) if (r.status === 'error' && r.details?.error !== SIN_APP) console.error('Notificación no entregada:', r.message);
  if (vencidos.length) await borrarDispositivos(bd, vencidos.map((r) => r.token));
  await borrarRecibos(bd, Object.keys(resultado));
}
