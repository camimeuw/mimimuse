const dressup = document.querySelector('.dressup');
const photo = dressup.querySelector('.photo');
const room = dressup.querySelector('.room');
const doll = dressup.querySelector('#doll');
const anuncio = dressup.querySelector('#anuncio');
const SCENES = 10;   // los fondos están en css/portada.css (.dressup[data-scene="N"]); 0 es el pastel con lunares
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// Reinicia una animación de CSS aunque se repita seguido
const restart = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

// Estrellitas chiquitas que salen del botón apretado (en los colores de Mimi Muse)
function estrellitas(b) {
  const r = b.getBoundingClientRect(), base = dressup.getBoundingClientRect();
  for (let k = 0; k < 5; k++) {
    const c = document.createElement('i'), a = (k / 5) * Math.PI * 2 + Math.random() * 0.8, d = 26 + Math.random() * 18;
    c.className = 'chispa mini-estrella';
    c.style.setProperty('--x', `${r.left - base.left + r.width / 2}px`); c.style.setProperty('--y', `${r.top - base.top + r.height / 2}px`);
    c.style.setProperty('--dx', `${Math.cos(a) * d}px`); c.style.setProperty('--dy', `${Math.sin(a) * d}px`);
    c.addEventListener('animationend', () => c.remove());
    dressup.appendChild(c);
  }
}
// Cambio de prenda suave: la prenda vieja queda un instante encima y se desvanece, mientras la nueva ya está abajo (sin rebote)
function fundir(k) {
  if (calm.matches) return;
  const vieja = capas[k].cloneNode();
  vieja.alt = ''; vieja.classList.add('saliendo');
  vieja.addEventListener('animationend', () => vieja.remove());
  capas[k].after(vieja);
}

// ---- La muñeca: modelo fija + una capa por parte, todas del mismo tamaño y apiladas ----
const ORDEN = ['abajo', 'arriba', 'zapatos'];   // de atrás hacia adelante
const PARTES = ORDEN.filter((k) => ROPA[k]?.length);  // una lista vacía no rompe nada: esa parte se apaga
const elegida = { arriba: 0, abajo: 0, zapatos: 0 };
const off = {};                                  // cuánto se arrastró cada prenda
const capas = {}, textos = {}, minis = {};

// Precarga: cambiar de prenda no deja la capa en blanco mientras baja el PNG
const cache = {};
const precargar = (src) => (cache[src] ??= Object.assign(new Image(), { src, decoding: 'async' }));
// Al abrir solo se baja lo que se ve (la prenda elegida de cada parte); el resto se precarga cuando termina la intro y el navegador está libre
const precargarTodo = () => { if (navigator.connection && navigator.connection.saveData) return; PARTES.forEach((k) => ROPA[k].forEach((it) => precargar(it.src))); };
despuesDeLaIntro(() => (window.requestIdleCallback ? requestIdleCallback(precargarTodo, { timeout: 4000 }) : setTimeout(precargarTodo, 1500)));

const capa = (src, alt) => {
  const i = new Image();
  i.src = src; i.alt = alt; i.draggable = false; i.decoding = 'async';
  doll.appendChild(i);
  return i;
};
capa(MODELO, 'Modelo');
PARTES.forEach((k) => { capas[k] = capa(ROPA[k][0].src, ''); off[k] = { x: 0, y: 0 }; });
dressup.querySelectorAll('.pieza-wrap').forEach((f) => {
  const k = f.dataset.parte;
  textos[k] = f.querySelector('.prenda');
  minis[k] = f.querySelector('.mini-prenda');
  if (!PARTES.includes(k)) { textos[k].textContent = 'sin prendas'; f.querySelector('.pieza').disabled = true; }
});
// Las flechas de abajo cambian la parte elegida en el closet (arriba, al empezar)
let activa = PARTES.includes('arriba') ? 'arriba' : PARTES[0];
const marcar = () => dressup.querySelectorAll('.pieza').forEach((b) => b.setAttribute('aria-pressed', b.dataset.parte === activa));
marcar();

function mostrarRopa() {   // no se llama "mostrar": productos.js ya usa ese nombre y lo pisaba
  PARTES.forEach((k) => {
    const item = ROPA[k][elegida[k]];
    precargar(item.src);
    capas[k].src = item.src;
    capas[k].alt = item.nombre;
    textos[k].textContent = `${item.nombre} ${elegida[k] + 1}/${ROPA[k].length}`;
    if (minis[k]) minis[k].style.backgroundImage = `url("${item.src}")`;   // la miniatura del closet es la prenda puesta
  });
}
const mover = (k, x, y) => { off[k] = { x, y }; capas[k].style.translate = `${x}px ${y}px`; };

function cambiar(parte, d) {
  if (!PARTES.includes(parte)) return;
  const n = ROPA[parte].length;
  elegida[parte] = (elegida[parte] + d + n) % n;   // en loop
  fundir(parte);
  mover(parte, 0, 0);
  mostrarRopa();
  anuncio.textContent = `${parte}: ${ROPA[parte][elegida[parte]].nombre}`;
}
mostrarRopa();

// ---- Arrastrar prendas (la modelo no se mueve). Se escucha en todo el escenario: así una prenda que salió de la muñeca se puede volver a agarrar ----
const px = document.createElement('canvas');
px.width = px.height = 1;
const pctx = px.getContext('2d', { willReadFrequently: true });
const ZONAS = { arriba: [0.2, 0.5], abajo: [0.44, 0.92], zapatos: [0.85, 1] };  // por si el navegador no deja leer píxeles

// ¿La prenda `k` tiene algo dibujado justo bajo el puntero? Se mira la transparencia del PNG.
function toca(k, e) {
  const r = doll.getBoundingClientRect(), img = precargar(ROPA[k][elegida[k]].src);
  const fx = (e.clientX - r.left - off[k].x) / r.width, fy = (e.clientY - r.top - off[k].y) / r.height;
  if (fx < 0 || fx > 1 || fy < 0 || fy > 1) return false;
  try {
    pctx.clearRect(0, 0, 1, 1);
    pctx.drawImage(img, -Math.floor(fx * img.naturalWidth), -Math.floor(fy * img.naturalHeight));
    return pctx.getImageData(0, 0, 1, 1).data[3] > 20;
  } catch {                       // lienzo "contaminado" (abierto desde archivo): se usan zonas del cuerpo
    return fy >= ZONAS[k][0] && fy <= ZONAS[k][1];
  }
}
const prendaEn = (e) => [...PARTES].reverse().find((k) => toca(k, e));   // la de más arriba gana

let drag = null, miraCursor = false;
photo.addEventListener('pointerdown', (e) => {
  const k = prendaEn(e);
  if (!k) return;                 // tocar la modelo no hace nada
  drag = { k, sx: e.clientX, sy: e.clientY, ox: off[k].x, oy: off[k].y };
  photo.setPointerCapture(e.pointerId);
  photo.style.cursor = 'grabbing';
});
photo.addEventListener('pointermove', (e) => {
  if (!drag) {
    if (e.pointerType !== 'mouse' || miraCursor) return;   // con el dedo no hay "pasar por encima"
    miraCursor = true; const q = { clientX: e.clientX, clientY: e.clientY };
    requestAnimationFrame(() => { miraCursor = false; photo.style.cursor = prendaEn(q) ? 'grab' : 'default'; });
    return;
  }
  const lim = { x: photo.clientWidth, y: photo.clientHeight };
  mover(drag.k,
    Math.max(-lim.x, Math.min(lim.x, drag.ox + e.clientX - drag.sx)),
    Math.max(-lim.y, Math.min(lim.y, drag.oy + e.clientY - drag.sy)));
});
// Táctil: el scroll de la página solo se frena si el dedo agarra una prenda
photo.addEventListener('touchstart', (e) => { if (prendaEn(e.touches[0])) e.preventDefault(); }, { passive: false });

const soltar = () => {
  if (!drag) return;
  const { x, y } = off[drag.k];
  if (Math.hypot(x, y) < 24) mover(drag.k, 0, 0);   // cerca de su lugar: calza sola
  drag = null;
  photo.style.cursor = 'default';
};
photo.addEventListener('pointerup', soltar);
photo.addEventListener('pointercancel', soltar);

dressup.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (!calm.matches) { restart(b, 'boing'); estrellitas(b); }   // el botón rebota y suelta estrellitas
  if (b.dataset.paso) cambiar(activa, +b.dataset.paso);
  else if (b.classList.contains('pieza')) { activa = b.dataset.parte; marcar(); cambiar(activa, 1); }   // tocar una pieza del closet la elige y prueba la siguiente
  if (b.dataset.scene) {
    dressup.dataset.scene = (+dressup.dataset.scene + +b.dataset.scene + SCENES) % SCENES;
    if (!calm.matches) { restart(photo, 'flash'); restart(room, 'flash'); }
  }
});
