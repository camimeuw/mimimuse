const root = document.documentElement;

if (root.classList.contains('splash-on')) {
  const open = () => {
    if (root.classList.contains('open')) return;
    root.classList.add('open');   // la ropa sale volando, la mona guiña y aparece el título; después se desvanece todo y entra la ventana
    setTimeout(window.__terminarIntro, 2700);   // la intro dura unos 2,6 s después de abrirse: recién ahí se carga lo pesado
  };
  // Se abre después del guiño (1,4 s) y cuando la página terminó de cargar, para que lo de la intro no compita con la descarga; tope de 4,5 s por si la red es muy lenta
  const cargada = new Promise((ok) => (document.readyState === 'complete' ? ok() : addEventListener('load', ok, { once: true })));
  const despuesDelGuino = new Promise((ok) => setTimeout(ok, 1400));
  Promise.race([Promise.all([cargada, despuesDelGuino]), new Promise((ok) => setTimeout(ok, 4500))]).then(open);
  document.querySelector('.splash').addEventListener('click', open); // tocar para saltar
}
