import { ICONOS } from '@alquiler360/compartido/iconos.js';
import { Text } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { LETRA, useColores } from './tema';

/** Tamaños de letra y su alto de línea, en múltiplos de 4. Cada uno tiene un uso (docs/8-DISENO.md). */
const ALTO_LINEA = { 12: 16, 14: 20, 16: 24, 20: 28, 24: 32, 28: 36, 32: 40 };

export function Texto({ peso = 400, tam = 16, color, style, ...resto }) {
  const C = useColores();
  return (
    <Text
      style={[{ fontFamily: LETRA[peso], fontSize: tam, lineHeight: ALTO_LINEA[tam] || Math.round(tam * 1.4), color: color || C.tinta }, style]}
      {...resto}
    />
  );
}
export function Gris(p) {
  const C = useColores();
  return <Texto color={C.gris} tam={14} {...p} />;
}
export const Titulo = (p) => <Texto peso={700} tam={20} accessibilityRole="header" {...p} />;

/** Mismo dibujo que en la web. */
export function Icono({ nombre, tam = 24, color, relleno = 'none' }) {
  const C = useColores();
  return (
    <SvgXml
      width={tam}
      height={tam}
      xml={`<svg viewBox="0 0 24 24" fill="${relleno}" stroke="${color || C.tinta}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONOS[nombre] || ''}</svg>`}
    />
  );
}
