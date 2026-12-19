const $ = (s) => document.querySelector(s);
const audio = $('#audio'), caja = $('#caja'), seek = $('#seek');
const play = $('#play'), prev = $('#prev'), next = $('#next');
const barra = $('.rep-barra');
const KEY = 'mimi-player'; // recuerda canción y minuto al cambiar de página
let i = 0;

const pintarBarra = () => barra.style.setProperty('--p', `${(seek.value / seek.max) * 100}%`);
let ultimoGuardado = 0;
const guardar = (ya) => {
  const t = performance.now(); if (!ya && t - ultimoGuardado < 2000) return; ultimoGuardado = t;
  try { sessionStorage.setItem(KEY, JSON.stringify({ i, t: audio.currentTime, on: !audio.paused })); } catch {} };

function cargar(n, autoplay, at = 0) {
  i = (n + SONGS.length) % SONGS.length;
  audio.src = SONGS[i].src;
  $('#cancion').textContent = SONGS[i].titulo;
  $('#artista').textContent = SONGS[i].artista || 'Mimi Muse';
  if (at) audio.addEventListener('loadedmetadata', () => { audio.currentTime = at; }, { once: true });
  if (autoplay) audio.play().catch(() => {}); // el navegador puede bloquear el autoplay: queda en pausa
}

function avanzar() {
  seek.value = audio.duration ? (audio.currentTime / audio.duration) * 1000 : 0;
  pintarBarra();
}

if (!SONGS.length) {
  [play, prev, next, seek].forEach((el) => { el.disabled = true; });
} else {
  let saved = {};
  try { saved = JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch {}
  cargar(saved.i < SONGS.length ? saved.i || 0 : 0, saved.on, saved.t);

  play.addEventListener('click', () => (audio.paused ? audio.play().catch(() => {}) : audio.pause()));
  next.addEventListener('click', () => cargar(i + 1, !audio.paused));
  prev.addEventListener('click', () => (audio.currentTime > 3 ? (audio.currentTime = 0) : cargar(i - 1, !audio.paused)));
  seek.addEventListener('input', () => { if (audio.duration) audio.currentTime = (seek.value / 1000) * audio.duration; pintarBarra(); });

  audio.addEventListener('play', () => { play.setAttribute('aria-pressed', 'true'); caja.classList.add('activo'); });
  audio.addEventListener('pause', () => { play.setAttribute('aria-pressed', 'false'); caja.classList.remove('activo'); });
  audio.addEventListener('ended', () => cargar(i + 1, true));
  audio.addEventListener('loadedmetadata', avanzar);
  audio.addEventListener('timeupdate', () => { avanzar(); guardar(); });   // guardar() solo escribe cada 2 s
  audio.addEventListener('pause', () => guardar(true));
  addEventListener('pagehide', () => guardar(true));
  audio.addEventListener('error', () => { $('#cancion').textContent = 'No se pudo cargar la canción'; });
}
