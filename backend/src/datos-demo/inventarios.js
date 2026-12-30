// Inventarios de ejemplo. Cada línea: Ambiente|Objeto|cantidad|estado|valor de reposición

/** Convierte el texto en la lista de objetos del inventario. */
export function inventarioDesde(base) {
  // base: "Ambiente|Objeto|cantidad|estado|valor;..."
  return base.split(';').map((f, i) => {
    const [amb, obj, cant, estado, valor] = f.split('|');
    return { id: 'o' + (i + 1), amb, obj, cant: +cant, estado: +estado, valor: +valor };
  });
}

export const INV_SALA =
  'Sala|Sofá de tres cuerpos|1|1|3200;Sala|Mesa de centro|1|1|650;Sala|Televisor 55"|1|0|3400;Sala|Mueble de TV|1|1|1100;Sala|Lámpara de pie|1|1|280;Sala|Alfombra|1|2|420';

export const INV_COCINA =
  'Cocina|Refrigerador|1|1|4100;Cocina|Cocina a gas de 4 hornallas|1|1|1900;Cocina|Taburetes|3|1|240;Cocina|Juego de ollas|1|2|450;Cocina|Vajilla para seis|1|1|380';

export const INV_DORM =
  'Dormitorio|Cama de dos plazas|1|1|2300;Dormitorio|Colchón|1|0|1800;Dormitorio|Veladores|2|1|320;Dormitorio|Lámparas de velador|2|1|120;Dormitorio|Cortinas|2|1|260';

export const INV_BANO = 'Baño|Calefón|1|1|1450;Baño|Espejo y botiquín|1|1|380';

export const INV_OFI = 'Oficina|Escritorio|4|1|850;Oficina|Silla giratoria|4|1|620;Oficina|Estantería|1|1|1900;Oficina|Aire acondicionado|1|0|4200';

export const INV_CUARTO =
  'Habitación|Cama de una plaza|1|1|1200;Habitación|Colchón|1|1|900;Habitación|Escritorio|1|1|480;Habitación|Silla|1|2|210;Habitación|Ropero|1|1|1100';
