/* Bienvenida: dura unos segundos y se funde con el inicio. Sale cada vez que se carga la página (con ?sinintro no sale); tocar la salta */
(() => {
  'use strict';
  const raiz = document.documentElement, el = document.querySelector('#intro');
  if (!el || !raiz.classList.contains('con-intro')) return;
  const fondo = document.querySelectorAll('.sitio, .v-pie, .caen');
  fondo.forEach((n) => { n.inert = true; });

  let entrando = false, reloj;
  function entrar() {
    if (entrando) return; entrando = true;
    fondo.forEach((n) => { n.inert = false; });
    clearTimeout(reloj);
    el.classList.add('sale');
    const fin = () => { raiz.classList.remove('con-intro'); el.remove(); };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) setTimeout(fin, 220);
    else el.addEventListener('animationend', (e) => { if (e.target === el) fin(); });
    setTimeout(() => { if (el.isConnected) fin(); }, 1900);       // por si no llega a disparar el evento
  }
  el.addEventListener('click', entrar);
  // Arranca cuando la página terminó de cargar y las dos imágenes de la chica están decodificadas (máximo 3 s de espera)
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const imagenes = Promise.all([...el.querySelectorAll('img')].map((i) => (i.decode ? i.decode().catch(() => {}) : Promise.resolve())));
  const cargada = document.readyState === 'complete' ? Promise.resolve() : new Promise((ok) => addEventListener('load', ok, { once: true }));
  Promise.race([Promise.all([imagenes, cargada]), new Promise((ok) => setTimeout(ok, 3000))]).then(() => {
    if (entrando) return;
    el.classList.add('lista');                                   // sube y guiña
    reloj = setTimeout(entrar, quieto ? 3000 : 3100);            // y se va sola
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' || e.key === 'Enter') entrar(); });
})();
