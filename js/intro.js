/* Bienvenida: dura unos segundos y se funde con el inicio. Sale cada vez que se carga la página (con ?sinintro no sale); tocar la salta */
(() => {
  'use strict';
  const raiz = document.documentElement, el = document.querySelector('#intro');
  if (!el || !raiz.classList.contains('con-intro')) return;
  const fondo = document.querySelectorAll('.sitio, .v-pie, .caen');
  fondo.forEach((n) => { n.inert = true; });

  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo(0, 0);                                         // si la página se recargó con scroll, el inicio aparece desde arriba

  let entrando = false, reloj;
  function entrar() {
    if (entrando) return; entrando = true;
    clearTimeout(reloj);
    fondo.forEach((n) => { n.inert = false; });
    el.classList.add('sale');
    setTimeout(() => { raiz.classList.remove('con-intro'); el.remove(); }, quieto ? 300 : 850);
  }
  el.addEventListener('click', entrar);
  // Arranca cuando la página terminó de cargar y las dos imágenes de la chica están decodificadas (máximo 3 s de espera)
  const imagenes = Promise.all([...el.querySelectorAll('img')].map((i) => (i.decode ? i.decode().catch(() => {}) : Promise.resolve())));
  const cargada = document.readyState === 'complete' ? Promise.resolve() : new Promise((ok) => addEventListener('load', ok, { once: true }));
  Promise.race([Promise.all([imagenes, cargada]), new Promise((ok) => setTimeout(ok, 3000))]).then(() => {
    if (entrando) return;
    el.classList.add('lista');                                   // sube y guiña
    reloj = setTimeout(entrar, quieto ? 2000 : 2000);            // y se va sola
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' || e.key === 'Enter') entrar(); });
})();
