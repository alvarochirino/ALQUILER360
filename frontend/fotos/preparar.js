// npm run fotos: coloca las fotos originales en la web según lista.json.
// Recorta, ajusta tamaño y peso, y crea la versión liviana de cada una. La guía está en docs/4-INTERFACES.md
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
const IMG = RAIZ + 'frontend/public/img/';
const MINI = IMG + 'mini/';
const FOTO = { ancho: 1920, alto: 1280, peso: 400 };
const MEDIDAS = {
  portada: { ancho: 2400, alto: 1120, peso: 500 },
  'portada-celular': { ancho: 1080, alto: 1740, peso: 350 },
  compartir: { ancho: 1200, alto: 630, peso: 250 },
};
const ANCHO_MINI = 960; // nítida en una tarjeta de celular
const CALIDADES = [84, 80, 76, 72, 68, 64, 60, 55, 50];

const lista = JSON.parse(readFileSync(new URL('lista.json', import.meta.url), 'utf8'));
mkdirSync(MINI, { recursive: true });

/** Baja la calidad solo lo necesario para llegar al peso. */
async function guardar(imagen, destino, peso) {
  for (const quality of CALIDADES) {
    const jpg = await imagen.clone().jpeg({ quality, mozjpeg: true }).toBuffer();
    if (jpg.length <= peso * 1024 || quality === CALIDADES.at(-1)) return sharp(jpg).toFile(destino);
  }
}
async function colocar([nombre, origen]) {
  if (!existsSync(RAIZ + origen)) {
    if (!existsSync(`${IMG}${nombre}.jpg`)) avisos.push(`Falta el original de ${nombre}: ${origen}`);
    return; // la foto ya colocada se conserva aunque se guarde el original en otro lado
  }
  const { ancho, alto, peso } = MEDIDAS[nombre] || FOTO;
  const { width, height } = await sharp(RAIZ + origen).metadata();
  const escala = Math.min(1, width / ancho, height / alto); // una foto chica se recorta, pero no se agranda
  const tamano = [Math.round(ancho * escala), Math.round(alto * escala)];
  if (escala < 0.9) chicas.push(nombre);
  await guardar(
    sharp(RAIZ + origen)
      .resize(...tamano, { fit: 'cover' })
      .toColourspace('srgb'),
    `${IMG}${nombre}.jpg`,
    peso,
  );
  colocadas++;
}
async function aliviar(archivo) {
  const destino = MINI + archivo;
  if (existsSync(destino) && statSync(destino).mtimeMs > statSync(IMG + archivo).mtimeMs) return;
  await sharp(IMG + archivo)
    .resize({ width: ANCHO_MINI, withoutEnlargement: true })
    .jpeg({ quality: 72, mozjpeg: true })
    .toFile(destino);
}
const porPartes = async (cosas, tarea) => {
  for (let i = 0; i < cosas.length; i += 6) await Promise.all(cosas.slice(i, i + 6).map(tarea));
};

const avisos = [];
const chicas = [];
let colocadas = 0;
await porPartes(Object.entries(lista), colocar);
const deInmuebles = readdirSync(IMG).filter((x) => x.endsWith('.jpg') && !MEDIDAS[x.slice(0, -4)]);
await porPartes(deInmuebles, aliviar);

const usados = new Set(Object.values(lista));
const sinUbicar = readdirSync(RAIZ)
  .filter((x) => /tanda|bloque/i.test(x))
  .flatMap((t) =>
    readdirSync(RAIZ + t, { recursive: true })
      .filter((x) => /\.(jpe?g|png|webp)$/i.test(x))
      .map((x) => `${t}/${x.replaceAll('\\', '/')}`),
  )
  .filter((x) => !usados.has(x));
console.log(`${colocadas} fotos colocadas en frontend/public/img`);
avisos.forEach((x) => console.log('- ' + x));
if (chicas.length) console.log(`Se ven bien, pero miden menos de lo recomendado (${chicas.length}): ${chicas.join(', ')}`);
if (sinUbicar.length) console.log(`Sin ubicar en lista.json: ${sinUbicar.join(', ')}`);
const pendientes = deInmuebles.map((x) => x.slice(0, -4)).filter((x) => !lista[x]);
console.log(`Siguen con la imagen de muestra anterior (${pendientes.length}): ${pendientes.join(', ')}`);
