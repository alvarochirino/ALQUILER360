// Lo que gana el gestor: un porcentaje de cada alquiler cobrado y otro por dejar listo el inmueble.
import { bs } from '@alquiler360/compartido/formato.js';
import * as repo from '../repositorios/encargos.js';
import { nuevoId } from '../utiles/claves.js';
import { exigir, exigirExiste, exigirPermiso } from '../utiles/errores.js';
import { avisar } from './avisos.js';

const centavos = (n) => Math.round(n * 100) / 100;

/** Comisión por un alquiler o estadía ya cobrada, si el inmueble tiene gestor. */
export async function comisionPorAlquiler({ bd, hoy }, { inm, origen, origenId, base, concepto }) {
  const encargo = await repo.encargoActivo(bd, inm);
  if (!encargo) return;
  const monto = centavos((base * encargo.comision) / 100);
  if (monto > 0) await repo.crearComision(bd, { id: nuevoId('m'), gestor: encargo.gestor, inm, origen, origenId, concepto, monto, fecha: hoy });
}

/** El alquiler se devolvió entero o en parte: se descuenta la comisión que ya se había reconocido. */
export async function revertirComision({ bd, hoy }, origen, origenId, parte, concepto) {
  const c = await repo.buscarComision(bd, origen, origenId);
  const monto = c && centavos(c.monto * parte);
  if (monto > 0) await repo.crearComision(bd, { id: nuevoId('m'), gestor: c.gestor, inm: c.inm, origen: 'ajuste', origenId, concepto, monto: -monto, fecha: hoy });
}

/** Administración transfiere al gestor lo que se le debe y lo registra. */
export async function pagar({ bd, usuario, hoy }, { id }) {
  exigirPermiso(usuario.rol === 'admin');
  const pendientes = Object.values(await repo.leerComisiones(bd, id)).filter((c) => c.gestor === id && !c.pagada);
  exigirExiste(pendientes[0], 'Este gestor no tiene comisiones pendientes.');
  const total = centavos(pendientes.reduce((a, c) => a + c.monto, 0));
  exigir(total > 0, 'El saldo está en contra: se descontará de las próximas comisiones.');
  for (const c of pendientes) await repo.pagarComision(bd, c.id, hoy);
  await avisar(bd, [id], { titulo: 'Comisiones pagadas', texto: `Te transferimos ${bs(total)} por ${pendientes.length} ${pendientes.length === 1 ? 'concepto' : 'conceptos'}.`, ruta: 'comisiones' });
  return { total };
}
