/* Bienvenida: dura unos segundos y se funde con el inicio. Una vez por visita (se vuelve a ver con ?intro); tocar la salta */
(() => {
  'use strict';
  const raiz = document.documentElement, el = document.querySelector('#intro');
  if (!el || !raiz.classList.contains('con-intro')) return;
  const fondo = document.querySelectorAll('.sitio, .v-pie, .caen');
  fondo.forEach((n) => { n.inert = true; });

  let entrando = false, reloj;
  function entrar() {
    if (entrando) return; entrando = true;
    try { sessionStorage.setItem('mimi-intro', '1'); } catch { /* sin almacenamiento: se vuelve a ver al recargar */ }
    fondo.forEach((n) => { n.inert = false; });
    clearTimeout(reloj);
    raiz.classList.add('inicio-entra'); setTimeout(() => raiz.classList.remove('inicio-entra'), 1100);
    el.classList.add('sale');
    const fin = () => { raiz.classList.remove('con-intro'); el.remove(); };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) setTimeout(fin, 220);
    else el.addEventListener('animationend', (e) => { if (e.target === el) fin(); });
    setTimeout(() => { if (el.isConnected) fin(); }, 1200);       // por si no llega a disparar el evento
  }
  el.addEventListener('click', entrar);
  reloj = setTimeout(entrar, matchMedia('(prefers-reduced-motion: reduce)').matches ? 1200 : 3200);   // sube, guiña y se va sola
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' || e.key === 'Enter') entrar(); });
})();
