/* Bienvenida: se muestra una vez por visita (se vuelve a ver con ?intro en la dirección) */
(() => {
  'use strict';
  const raiz = document.documentElement, el = document.querySelector('#intro');
  if (!el || !raiz.classList.contains('con-intro')) return;
  const fondo = document.querySelectorAll('.sitio, .v-pie, .caen');
  const btn = document.querySelector('#intro-entrar');
  fondo.forEach((n) => { n.inert = true; });
  btn.focus({ preventScroll: true });

  let entrando = false;
  function entrar() {
    if (entrando) return; entrando = true;
    try { sessionStorage.setItem('mimi-intro', '1'); } catch { /* sin almacenamiento: se vuelve a ver al recargar */ }
    fondo.forEach((n) => { n.inert = false; });
    el.classList.add('sale');
    const fin = () => { raiz.classList.remove('con-intro'); el.remove(); };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) setTimeout(fin, 220);
    else el.addEventListener('animationend', (e) => { if (e.target === el) fin(); });
    setTimeout(() => { if (el.isConnected) fin(); }, 1200);       // por si no llega a disparar el evento
  }
  el.addEventListener('click', entrar);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' || e.key === 'Enter') entrar(); });
})();
