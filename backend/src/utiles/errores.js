/** Error con un mensaje que la persona puede leer. Cualquier otro error se muestra como fallo general. */
export class ErrorNegocio extends Error {
  constructor(mensaje, estado = 409) {
    super(mensaje);
    this.estado = estado;
  }
}
export const exigir = (condicion, mensaje, estado) => {
  if (!condicion) throw new ErrorNegocio(mensaje, estado);
};
export const exigirPermiso = (condicion, mensaje = 'Tu perfil no puede hacer esta acción.') => exigir(condicion, mensaje, 403);
export const exigirExiste = (valor, mensaje) => {
  exigir(valor, mensaje, 404);
  return valor;
};
