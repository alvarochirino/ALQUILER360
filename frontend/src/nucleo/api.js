// Única puerta hacia el backend.

async function llamar(ruta, opciones) {
  let respuesta;
  try {
    respuesta = await fetch('/api' + ruta, opciones);
  } catch {
    throw new Error('No hay conexión con el servidor. Revisa tu internet e intenta otra vez.');
  }
  const datos = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) throw Object.assign(new Error(datos.error || 'El servidor no pudo responder. Intenta otra vez.'), { codigo: respuesta.status });
  return datos;
}

/** pedir('POST', '/solicitudes', { ... }) → respuesta en JSON. Si algo falla, lanza un Error con un mensaje legible. */
export const pedir = (metodo, ruta, cuerpo) =>
  llamar(ruta, {
    method: metodo,
    headers: metodo === 'GET' ? {} : { 'Content-Type': 'application/json' },
    body: metodo === 'GET' ? undefined : JSON.stringify(cuerpo ?? {}),
  });

/** Sube una imagen JPG y devuelve su dirección. */
export const subirImagen = async (blob) => (await llamar('/fotos', { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: blob })).url;
