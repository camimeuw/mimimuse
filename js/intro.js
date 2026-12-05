// Sin intro por ahora (la nueva todavía no está): la página abre directo. Se dejan las funciones para que el resto del sitio no cambie.
// Cuando llegue la intro nueva, se vuelve a enganchar acá (la anterior sigue en el historial de git: css/splash.css y js/splash.js).
window.__introLista = true;
window.despuesDeLaIntro = (f) => f();
window.__terminarIntro = () => {};
