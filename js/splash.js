const root = document.documentElement;

if (root.classList.contains('splash-on')) {
  const logo = document.querySelector('.logo');
  const r = logo.getBoundingClientRect();
  const h = document.querySelector('.mona').getBoundingClientRect();
  // Mona de la intro: 3 px por pixel del dibujo (219 px), o 2,5 en pantallas de alta densidad (= 5 px reales, sigue nítida); en el header es ×2 en celu y ×3 en compu.
  const k = (devicePixelRatio >= 2 ? 2.5 : 3) / (h.width / 73);
  const hx = h.left + h.width / 2 - r.left, hy = h.top + h.height / 2 - r.top;
  logo.style.transition = 'none';
  logo.style.transform = `translate(${innerWidth / 2 - r.left - hx * k}px, ${innerHeight / 2 - r.top - hy * k}px) scale(${k})`;

  const open = () => {
    if (root.classList.contains('open')) return;
    logo.style.transition = 'transform 1.2s cubic-bezier(.65, 0, .35, 1)';
    logo.style.transform = '';
    root.classList.add('open');
    setTimeout(window.__terminarIntro, 1600);   // el viaje de la mona dura 1,2 s: después ya se puede cargar el resto
  };
  // Se abre después del guiño (1,4 s) y cuando la página terminó de cargar, para que el viaje de la mona no compita con la descarga; tope de 4,5 s por si la red es muy lenta
  const cargada = new Promise((ok) => (document.readyState === 'complete' ? ok() : addEventListener('load', ok, { once: true })));
  const despuesDelGuino = new Promise((ok) => setTimeout(ok, 1400));
  Promise.race([Promise.all([cargada, despuesDelGuino]), new Promise((ok) => setTimeout(ok, 4500))]).then(open);
  document.querySelector('.splash').addEventListener('click', open); // tocar para saltar
}
