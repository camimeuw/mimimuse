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
    if (!quieto) { raiz.classList.add('inicio-entra'); setTimeout(() => raiz.classList.remove('inicio-entra'), 2200); }
    setTimeout(() => { raiz.classList.remove('con-intro'); el.remove(); }, quieto ? 300 : 1350);
  }
  el.addEventListener('click', entrar);
  // Arranca cuando las imágenes de la chica están decodificadas y la página cargó (se espera un poco como máximo: 1,5 s después de las imágenes)
  const imagenes = Promise.all([...el.querySelectorAll('img')].map((i) => (i.decode ? i.decode().catch(() => {}) : Promise.resolve())));
  const cargada = document.readyState === 'complete' ? Promise.resolve() : new Promise((ok) => addEventListener('load', ok, { once: true }));
  Promise.race([Promise.all([imagenes, cargada]), imagenes.then(() => new Promise((ok) => setTimeout(ok, 1500))), new Promise((ok) => setTimeout(ok, 4000))]).then(() => {
    if (entrando) return;
    el.classList.add('lista');                                   // sube y guiña
    reloj = setTimeout(entrar, 2000);            // y se va sola
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' || e.key === 'Enter') entrar(); });
})();
