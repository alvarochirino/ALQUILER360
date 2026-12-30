// Pagar una reserva o un alquiler: elegir canal y avisar
import { CANALES_INMEDIATOS } from '@alquiler360/compartido/catalogos.js';
import { bs } from '@alquiler360/compartido/formato.js';
import { useState } from 'react';
import { Boton, Fila, Gris, Nota, Texto, Titulo } from '../componentes/base';
import { useTienda } from '../datos/tienda';

export const CANALES = {
  qr: ['QR', 'qr-code'],
  transferencia: ['Transferencia', 'landmark'],
  tarjeta: ['Tarjeta', 'credit-card'],
  efectivo: ['Efectivo en punto', 'banknote'],
};
export const nombreCanal = (canal) => (canal === 'garantia' ? 'Descontado de la garantía' : CANALES[canal]?.[0]);

/**
 * @param lineas [[concepto, monto en texto, tono]]
 * @param pagar (canal) => promesa
 */
export function Pago({ lineas, monto, codigo, nota, pagar }) {
  const { pagosSimulados } = useTienda();
  const [canal, setCanal] = useState('');
  // Sin pasarela conectada, el producto ofrece solo los canales que confirma Administración
  const canales = Object.entries(CANALES).filter(([c]) => pagosSimulados || !CANALES_INMEDIATOS.includes(c));
  if (!canal)
    return (
      <>
        {lineas.map(([t, v, tono]) => (
          <Fila key={t} t={t} v={v} tono={tono} />
        ))}
        <Titulo tam={16}>Canal de pago</Titulo>
        {canales.map(([c, [texto, icono]]) => (
          <Boton key={c} tipo="sec" icono={icono} texto={texto} onPress={() => setCanal(c)} />
        ))}
        {nota && <Gris>{nota}</Gris>}
        <Gris>
          {pagosSimulados ? 'Pago simulado: no se cobra dinero ni se piden datos de tarjeta.' : 'Administración confirma cada ingreso con el banco.'}
        </Gris>
      </>
    );
  const inmediato = CANALES_INMEDIATOS.includes(canal);
  return (
    <>
      <Titulo tam={16}>{CANALES[canal][0]}</Titulo>
      <Texto peso={700} tam={28}>
        {bs(monto)}
      </Texto>
      {inmediato ? (
        <Nota>
          {canal === 'qr'
            ? 'En producción aquí aparece el QR del banco con el monto exacto.'
            : 'En producción aquí se abre la pasarela segura del banco.'}{' '}
          La demo no cobra.
        </Nota>
      ) : (
        <>
          <Texto>{canal === 'efectivo' ? 'Paga en un punto autorizado con este código:' : 'Transfiere con esta referencia:'}</Texto>
          <Texto peso={700} tam={20} selectable>
            {codigo}
          </Texto>
          <Gris>El equipo confirma el ingreso y recién entonces cuenta como pagado.</Gris>
        </>
      )}
      <Boton texto={inmediato ? 'Simular que ya pagué' : 'Ya pagué, avisar'} onPress={() => pagar(canal)} />
      <Boton tipo="txt" texto="Elegir otro canal" onPress={() => setCanal('')} />
    </>
  );
}
