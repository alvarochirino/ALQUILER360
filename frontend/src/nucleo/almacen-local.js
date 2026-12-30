/** Preferencias que quedan solo en este dispositivo: inmuebles guardados y filtros. */
export const local = {
  get(clave, siFalta) {
    try {
      return JSON.parse(localStorage.getItem('a360_' + clave)) ?? siFalta;
    } catch {
      return siFalta;
    }
  },
  set(clave, valor) {
    try {
      localStorage.setItem('a360_' + clave, JSON.stringify(valor));
    } catch {
      /* navegador sin almacenamiento */
    }
  },
};
