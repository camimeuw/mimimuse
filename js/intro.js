/* Bienvenida: dura unos segundos y se funde con el inicio. Sale cada vez que se carga la página (con ?sinintro no sale); tocar la salta */
(() => {
  'use strict';
  const raiz = document.documentElement, el = document.querySelector('#intro');
  if (!el || !raiz.classList.contains('con-intro')) return;
  const fondo = document.querySelectorAll('.sitio, .v-pie, .caen');
  fondo.forEach((n) => { n.inert = true; });

  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const titulo = el.querySelector('.intro-titulo');
  window.scrollTo(0, 0);                                         // el título tiene que aterrizar donde se ve el inicio

  let entrando = false, reloj;
  function entrar() {
    if (entrando) return; entrando = true;
    clearTimeout(reloj);
    fondo.forEach((n) => { n.inert = false; });
    el.classList.add('sale');
    // El título de la intro viaja (solo transform: liviano) hasta el lugar exacto del título del inicio
    const destino = document.querySelector('.v-titulo img');
    if (!quieto && titulo && destino && el.classList.contains('lista')) {
      const a = titulo.getBoundingClientRect(), b = destino.getBoundingClientRect();
      raiz.classList.add('morph');
      titulo.animate([{ transform: 'none' }, { transform: `translate(${b.left - a.left}px, ${b.top - a.top}px) scale(${b.width / a.width})` }],
        { duration: 1100, easing: 'cubic-bezier(.65, 0, .2, 1)', fill: 'forwards' });
    } else titulo && (titulo.style.opacity = 0);
    setTimeout(() => { raiz.classList.remove('con-intro', 'morph'); el.remove(); }, quieto ? 300 : 1300);
  }
  el.addEventListener('click', entrar);
  // Arranca cuando la página terminó de cargar y las dos imágenes de la chica están decodificadas (máximo 3 s de espera)
  const imagenes = Promise.all([...el.querySelectorAll('img')].map((i) => (i.decode ? i.decode().catch(() => {}) : Promise.resolve())));
  const cargada = document.readyState === 'complete' ? Promise.resolve() : new Promise((ok) => addEventListener('load', ok, { once: true }));
  Promise.race([Promise.all([imagenes, cargada]), new Promise((ok) => setTimeout(ok, 3000))]).then(() => {
    if (entrando) return;
    el.classList.add('lista');                                   // sube y guiña
    reloj = setTimeout(entrar, quieto ? 3000 : 3400);            // y se va sola
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' || e.key === 'Enter') entrar(); });
})();
