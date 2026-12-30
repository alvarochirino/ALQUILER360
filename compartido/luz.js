// Retroiluminación: el color que una foto proyecta a su alrededor. La web y la app usan el mismo cálculo.

/** Aviva un color promedio, que suele salir gris, sin que quede ni muy oscuro ni muy claro. Devuelve "r, g, b". */
export function colorDeLuz(r, g, b) {
  const [R, G, B] = [r / 255, g / 255, b / 255];
  const max = Math.max(R, G, B);
  const min = Math.min(R, G, B);
  const d = max - min;
  const l = (max + min) / 2;
  let tono = 0;
  if (d) tono = (max === R ? ((G - B) / d + 6) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4) * 60;
  const s = d ? Math.min(0.7, (d / (1 - Math.abs(2 * l - 1))) * 1.8 + 0.08) : 0;
  const luz = Math.min(0.6, Math.max(0.42, l));
  const canal = (n) => {
    const k = (n + tono / 30) % 12;
    return Math.round((luz - s * Math.min(luz, 1 - luz) * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255);
  };
  return `${canal(0)}, ${canal(8)}, ${canal(4)}`;
}
