// Tomar o elegir fotos. Se reducen en el teléfono y al convertirlas pierden los datos de ubicación.
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { subirImagen } from './api';

const LADO_MAXIMO = 1600;
const CALIDAD = 0.8;

function aBytes(base64) {
  const texto = atob(base64.replace(/^data:[^,]*,/, ''));
  const bytes = new Uint8Array(texto.length);
  for (let i = 0; i < texto.length; i++) bytes[i] = texto.charCodeAt(i);
  return bytes;
}
async function subir({ uri, width, height }) {
  const contexto = ImageManipulator.manipulate(uri);
  if (Math.max(width, height) > LADO_MAXIMO) contexto.resize(width >= height ? { width: LADO_MAXIMO } : { height: LADO_MAXIMO });
  const imagen = await contexto.renderAsync();
  const { base64 } = await imagen.saveAsync({ format: SaveFormat.JPEG, compress: CALIDAD, base64: true });
  return subirImagen(aBytes(base64));
}

/** @param origen 'camara' o 'galeria'. Devuelve las direcciones de las fotos subidas. */
export async function pedirFotos(origen, maximo = 1) {
  if (origen === 'camara') {
    const { granted } = await ImagePicker.requestCameraPermissionsAsync();
    if (!granted) throw new Error('Permite el uso de la cámara en los ajustes del teléfono.');
  }
  const opciones = { mediaTypes: ['images'], quality: 1 };
  const r =
    origen === 'camara'
      ? await ImagePicker.launchCameraAsync(opciones)
      : await ImagePicker.launchImageLibraryAsync({ ...opciones, allowsMultipleSelection: maximo > 1, selectionLimit: maximo });
  if (r.canceled) return [];
  const urls = [];
  for (const foto of r.assets.slice(0, maximo)) urls.push(await subir(foto));
  return urls;
}
