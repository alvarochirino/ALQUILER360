// Unidades 13 a 50 y personas de la base de prueba

/**
 * Unidades 13 a 50 con interiores propios. Las demás comparten las fotos x01, x02... según su tipo.
 * 'sala' es la foto propia (p14-sala); un nombre completo, como 'x01-sala', toma una compartida.
 */
export const FOTOS_PROPIAS = {
  p13: ['fachada', 'x01-sala', 'x01-cocina', 'x01-dormitorio', 'p01-bano', 'estacionamiento'],
  p14: ['fachada', 'ambiente', 'p01-bano', 'piscina', 'gimnasio', 'lobby'],
  p15: ['fachada', 'recepcion', 'oficina', 'p49-bano'],
  p16: ['fachada', 'x04-sala', 'x04-cocina', 'x02-dormitorio', 'p04-bano', 'jardin', 'infantil'],
  p17: ['fachada', 'x05-sala', 'x01-cocina', 'x09-dormitorio', 'p07-bano'],
  p19: ['fachada', 'x07-sala', 'x01-cocina', 'x03-dormitorio', 'p01-bano', 'azotea'],
  p20: ['fachada', 'dormitorio', 'x04-cocina', 'p06-bano'],
  p24: ['fachada', 'interior'],
  p26: ['fachada', 'estudio', 'x02-oficina', 'p06-bano'],
  p31: ['fachada', 'x07-dormitorio', 'escritorio', 'x01-cocina', 'p06-bano'],
  p33: ['fachada', 'parrillero', 'x01-sala', 'x01-cocina', 'x01-dormitorio', 'p05-bano'],
  p39: ['fachada', 'recibidor', 'x07-sala', 'x01-cocina', 'x03-dormitorio', 'p02-bano', 'cine'],
  p49: ['fachada', 'interior', 'bano'],
  p50: ['fachada', 'balcon', 'x08-sala', 'x04-cocina', 'x10-dormitorio', 'p06-bano'],
};

/** Una fila por unidad: id|tipo|zona|título|alquiler|expensas|dorm|baños|m2|parqueos|amoblado|mascotas|propietario|caso|inquilino */
export const FILAS = `
p13|depto|Equipetrol Norte|Dos dormitorios con parqueo en Equipetrol|4700|420|2|2|78|1|1|0|d4|dia|u5
p14|mono|Equipetrol Norte|Monoambiente ejecutivo con piscina común|3300|330|1|1|38|1|1|0|d4|pub|
p15|oficina|Equipetrol Norte|Oficina equipada para ocho personas|6900|600|0|2|95|2|1|0|d8|dia|u6
p16|depto|Sirari|Departamento familiar frente a área verde|5600|460|3|2|118|2|0|1|d5|m3|u7
p17|mono|Sirari|Monoambiente luminoso cerca del 3er anillo|2900|280|1|1|35|0|1|1|d4|pub|
p18|casa|Hamacas|Casa con patio amplio en Hamacas|6200|0|3|2|180|2|0|1|d6|tic|u8
p19|depto|Hamacas|Departamento de estreno en Hamacas|3900|310|2|2|74|1|0|1|d6|pub|
p20|cuarto|Hamacas|Habitación con baño privado e internet|1300|0|1|1|18|0|1|0|d9|pubc|u9
p21|casa|Urubó|Casa con jardín en condominio del Urubó|11200|850|4|4|280|3|0|1|d5|opc|u10
p22|casa|Urubó|Casa nueva de tres dormitorios en el Urubó|9400|700|3|3|215|2|0|1|d5|pub|
p23|depto|Centro|Departamento céntrico para compartir|2700|180|3|1|88|0|1|0|d7|m8|u11
p24|local|Centro|Local comercial a la calle cerca de la plaza|5400|150|0|1|64|0|0|0|d8|conf|u12
p25|cuarto|Centro|Habitación amoblada con cocina compartida|1100|0|1|1|16|0|1|0|d9|ven|u13
p26|oficina|Centro|Oficina para dos personas en el centro|2400|210|0|1|32|0|1|0|d8|pub|
p27|casa|Villa 1ro de Mayo|Casa de tres dormitorios en la Villa|2300|0|3|1|120|1|0|1|d7|m15|u14
p28|casa|Villa 1ro de Mayo|Casa con galería y entrada vehicular|2100|0|2|1|98|1|0|1|d7|pub|
p29|local|Villa 1ro de Mayo|Local para tienda sobre avenida|2800|0|0|1|52|0|0|0|d8|pau|
p30|mono|Universitaria|Monoambiente a pasos del campus|1900|140|1|1|28|0|1|0|d9|dia|u15
p31|cuarto|Universitaria|Habitación para estudiante con escritorio|950|0|1|1|14|0|1|0|d9|pubc|u16
p32|depto|Universitaria|Departamento para tres estudiantes|3400|240|3|2|92|0|1|0|d9|f0|u17
p33|casa|Zona Norte|Casa con parrillero en urbanización cerrada|5100|280|3|3|185|2|0|1|d6|f1|u18
p34|depto|Zona Norte|Departamento nuevo camino al norte|3000|260|2|1|64|1|0|1|d6|pub|
p35|casa|Zona Norte|Casa de una planta con opción a compra|3900|200|3|2|150|2|0|1|d10|pub|
p36|casa|Zona Sur|Casa familiar en la zona Santos Dumont|3200|0|3|2|140|2|0|1|d10|m35|u19
p37|depto|Zona Sur|Departamento en planta baja con patio|2500|120|2|1|70|1|0|1|d10|e0|u20
p38|casa|Zona Sur|Casa para refaccionar en la zona sur|1700|0|2|1|105|1|0|1|d10|man|
p39|depto|Las Palmas|Departamento con vista al parque|7200|620|3|3|138|2|1|1|d5|e1|u21
p40|depto|Las Palmas|Dos dormitorios en Las Palmas|5300|480|2|2|96|1|1|0|d4|sal0|u22
p41|casa|Plan 3000|Casa independiente en el Plan 3000|1600|0|2|1|80|0|0|1|d7|acu|u23
p42|casa|Plan 3000|Casa con tienda al frente|2000|0|2|1|110|0|0|1|d7|rev|
p43|local|Plan 3000|Local cerca del mercado nuevo|2200|0|0|1|45|0|0|0|d8|obs|
p44|depto|Zona Este|Departamento cerca de la avenida Paraguá|3100|250|2|2|72|1|0|1|d10|sal1|u24
p45|casa|Zona Este|Casa de barrio con patio en la zona este|3600|0|3|2|155|1|0|1|d10|pub|
p46|mono|Zona Este|Monoambiente cerca de la UPSA|2000|160|1|1|30|0|1|0|d9|pau|
p47|casa|Pampa de la Isla|Casa económica en la Pampa de la Isla|1400|0|2|1|76|0|0|1|d7|pub|
p48|casa|Pampa de la Isla|Casa nueva en la Pampa de la Isla|1800|0|2|1|84|1|0|1|d6|rev|
p49|oficina|Centro|Oficina amplia en remodelación|4300|300|0|2|85|1|0|0|d8|man|
p50|depto|Sirari|Departamento con balcón en Sirari|4900|400|2|2|82|1|1|1|d5|obs|`
  .trim()
  .split('\n')
  .map((x) => x.split('|'));

/** Coordenadas aproximadas de cada unidad: [latitud, longitud] */
export const POSICION = {
  p13: [-17.75666, -63.19314],
  p14: [-17.75148, -63.19474],
  p15: [-17.76082, -63.20135],
  p16: [-17.77156, -63.20912],
  p17: [-17.76036, -63.19885],
  p18: [-17.75593, -63.16854],
  p19: [-17.75159, -63.17511],
  p20: [-17.75275, -63.17144],
  p21: [-17.75169, -63.22725],
  p22: [-17.75657, -63.21784],
  p23: [-17.77798, -63.18647],
  p24: [-17.78704, -63.17887],
  p25: [-17.79042, -63.18085],
  p26: [-17.78293, -63.18683],
  p27: [-17.80196, -63.12316],
  p28: [-17.79443, -63.12306],
  p29: [-17.79696, -63.13287],
  p30: [-17.77969, -63.19764],
  p31: [-17.77385, -63.19912],
  p32: [-17.78301, -63.18991],
  p33: [-17.72011, -63.17143],
  p34: [-17.72296, -63.16452],
  p35: [-17.71728, -63.17067],
  p36: [-17.82562, -63.17766],
  p37: [-17.81518, -63.19091],
  p38: [-17.82052, -63.18677],
  p39: [-17.80071, -63.20502],
  p40: [-17.80882, -63.21182],
  p41: [-17.81636, -63.14554],
  p42: [-17.82232, -63.13835],
  p43: [-17.82536, -63.13886],
  p44: [-17.76786, -63.1488],
  p45: [-17.76391, -63.15798],
  p46: [-17.76833, -63.15518],
  p47: [-17.76998, -63.12376],
  p48: [-17.77178, -63.11779],
  p49: [-17.78705, -63.17547],
  p50: [-17.77022, -63.19856],
};

/** Qué situación del sistema representa cada caso. */
export const CASOS = {
  pub: 'Publicado, disponible',
  pubc: 'Publicado, con un contrato anterior cerrado',
  rev: 'Ficha en revisión',
  obs: 'Ficha con observaciones',
  pau: 'Pausado por el propietario',
  man: 'Fuera de oferta por mantenimiento',
  f0: 'Contrato sin firmas',
  f1: 'Contrato firmado solo por el inquilino',
  e0: 'Entrega, falta pagar la garantía',
  e1: 'Entrega, inventario a medio revisar',
  dia: 'Alquilado y al día',
  ven: 'Alquilado, pago por vencer',
  tic: 'Alquilado, con reparación urgente',
  m3: 'Mora de pocos días (aviso)',
  m8: 'Mora en etapa de diálogo',
  m15: 'Mora con acuerdo propuesto',
  m35: 'Mora en asistencia legal',
  acu: 'Acuerdo de pago aceptado',
  conf: 'Pago por confirmar',
  opc: 'Alquiler con opción a compra',
  sal0: 'Salida recién iniciada',
  sal1: 'Salida, falta la conformidad del propietario',
};

/** Propietarios: id|nombre */
export const PERSONAS_D = [
  'd4|Carlos Vaca',
  'd5|Ana María Roca',
  'd6|Fernando Cuéllar',
  'd7|Patricia Landívar',
  'd8|Hugo Melgar',
  'd9|Silvia Ortiz',
  'd10|Ramiro Saucedo',
];

/** Inquilinos: id|nombre|oficio|ingreso */
export const PERSONAS_I =
  'u5|Andrea Montero|Médica|17500;u6|Estudio Lapacho|Empresa de diseño|32000;u7|Jorge Aguilera|Administrador|19500;u8|Natalia Paz|Docente|13500;u9|Kevin Flores|Estudiante|4300;u10|Gustavo Hurtado|Empresario|46000;u11|Mariela Castro|Enfermera|7200;u12|Tienda Guapurú|Comercio|24000;u13|Luis Mamani|Cocinero|4400;u14|Roxana Vargas|Comerciante|5600;u15|Sofía Banegas|Estudiante|6800;u16|Pablo Quiroga|Estudiante|3900;u17|Daniela Rivero|Estudiante|8900;u18|Óscar Pinto|Ingeniero agrónomo|18500;u19|Wilson Arce|Transportista|6900;u20|Carla Ibáñez|Secretaria|8700;u21|Martín Salvatierra|Abogado|27500;u22|Lorena Cabrera|Arquitecta|19000;u23|Ernesto Choque|Albañil|4900;u24|Fabiola Terrazas|Periodista|10800;u25|Rodrigo Añez|Contador|12800;u26|Gabriela Soliz|Fisioterapeuta|9800;u27|Iván Cortez|Programador|16500;u28|Teresa Zabala|Jubilada|6100;u29|Mauricio Peña|Vendedor|5900;u30|Alejandra Justiniano|Investigadora|14200'
    .split(';')
    .map((x) => x.split('|'));

export const DESCRIPCION = {
  depto: [
    'Ambientes ventilados, cocina independiente y área de lavado propia.',
    'Edificio con acceso controlado y buena luz natural durante el día.',
  ],
  casa: ['Entrada independiente, patio posterior y ventilación cruzada.', 'Calle tranquila, con espacio exterior para la familia y tanque de agua.'],
  mono: [
    'Un solo ambiente bien resuelto, con cocina integrada y baño completo.',
    'Práctico para una persona, con gastos mensuales fáciles de prever.',
  ],
  cuarto: [
    'Habitación privada dentro de una casa ordenada, con normas de convivencia claras.',
    'Incluye internet y uso de cocina; ideal para estudiantes o trabajadores.',
  ],
  oficina: ['Planta abierta, dos puntos de red y sala para reuniones cortas.', 'Lista para trabajar, con buena luz y baño propio.'],
  local: [
    'Vitrina a la calle, depósito pequeño y baño para el personal.',
    'Zona con tránsito peatonal constante y facilidad para cargar mercadería.',
  ],
};
