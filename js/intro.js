// Intro siempre; con "reducir animaciones" va en versión calma (sin el salto de entrada; el resto igual).
// Va en la cabecera y sin demora (sin "defer") para que la intro se prepare antes de que se dibuje la página.
document.documentElement.classList.add('splash-on');
if (matchMedia('(prefers-reduced-motion: reduce)').matches) document.documentElement.classList.add('calma');
// Lo pesado (catálogo de Firebase, precarga de prendas) espera a que la intro termine para no competir con el viaje de la mona
window.despuesDeLaIntro = (f) => (window.__introLista ? f() : addEventListener('intro-lista', f, { once: true }));
window.__terminarIntro = () => { if (window.__introLista) return; window.__introLista = true; dispatchEvent(new Event('intro-lista')); };
setTimeout(window.__terminarIntro, 6500);   // por si algo falla
