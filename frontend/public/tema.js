// Aplica el tema elegido antes de dibujar la página, para que no parpadee. Se cambia en src/nucleo/tema.js.
try {
  const tema = JSON.parse(localStorage.getItem('a360_tema'));
  if (tema) document.documentElement.dataset.theme = tema;
} catch {
  /* sin preferencia guardada se usa la del dispositivo */
}
