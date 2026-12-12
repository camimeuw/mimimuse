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
  vieja.alt = ''; vieja.classList.remove('aparece'); vieja.classList.add('saliendo');
  vieja.addEventListener('animationend', () => vieja.remove());
  capas[k].after(vieja);
}

// ---- La muñeca: modelo fija + una capa por parte, todas del mismo tamaño y apiladas ----
const ORDEN = ['abajo', 'arriba', 'zapatos'];   // de atrás hacia adelante
const PARTES = ORDEN;                             // una parte sin prendas queda apagada en el closet hasta que haya productos
const elegida = { arriba: 0, abajo: 0, zapatos: 0 };
const capas = {}, textos = {}, minis = {};

// Precarga: cambiar de prenda no deja la capa en blanco mientras baja el PNG
const cache = {};
const precargar = (src) => (cache[src] ??= Object.assign(new Image(), { src, decoding: 'async' }));
// Al abrir solo se baja lo que se ve (la prenda elegida de cada parte); el resto se precarga cuando el navegador está libre
const precargarTodo = () => { if (navigator.connection && navigator.connection.saveData) return; PARTES.forEach((k) => ROPA[k].forEach((it) => precargar(it.src))); };
addEventListener('load', () => (window.requestIdleCallback ? requestIdleCallback(precargarTodo, { timeout: 4000 }) : setTimeout(precargarTodo, 1500)));

const capa = (src, alt) => {
  const i = new Image();
  i.src = src; i.alt = alt; i.draggable = false; i.decoding = 'async';
  doll.appendChild(i);
  return i;
};
capa(MODELO, 'Modelo');
PARTES.forEach((k) => { capas[k] = capa('', ''); capas[k].removeAttribute('src'); capas[k].style.display = 'none'; });
dressup.querySelectorAll('.pieza-wrap').forEach((f) => {
  const k = f.dataset.parte;
  textos[k] = f.querySelector('.prenda');
  minis[k] = f.querySelector('.mini-prenda');
  textos[k].textContent = 'sin prendas'; f.querySelector('.pieza').disabled = true;     // se habilita cuando llegan los productos
});
// Las flechas de abajo cambian la parte elegida en el closet (arriba, al empezar)
let activa = 'arriba';
const marcar = () => { dressup.querySelectorAll('.pieza').forEach((b) => b.setAttribute('aria-pressed', b.dataset.parte === activa)); if (typeof actualizarVer === 'function') actualizarVer(); };
marcar();

// ---- Productos de la tienda en el closet: su foto (sin fondo) se acomoda sobre la modelo según la categoría ----
// Cajas en % de la capa de 730 x 1790 (la zona del cuerpo que cubre cada tipo de prenda)
const CAJAS = {
  arriba:  { l: 18.8, t: 17.8, w: 61.8, h: 28.2 },
  abajo:   { l: 21.1, t: 42.5, w: 57.1, h: 17.7 },
  largo:   { l: 23.3, t: 42.5, w: 53.4, h: 41.3 },      // pantalones y jeans: llegan hasta los tobillos
  vestido: { l: 19.2, t: 17.8, w: 61.6, h: 52.0 },
  zapatos: { l: 35.8, t: 85.1, w: 27.0, h: 14.1 },
};
const sinTildes = (s) => String(s).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
function dondeVa(p) {   // a qué parte del cuerpo va un producto (null: carteras, accesorios… no se pueden poner)
  const t = sinTildes(`${p.cat} ${p.sub} ${p.nombre}`);
  if (/zapat|zapatill|bota|sandalia|calzado|taco|mocasin|sneaker|plataforma/.test(t)) return { parte: 'zapatos', caja: 'zapatos' };
  if (/vestido|enterito|mono\b/.test(t)) return { parte: 'arriba', caja: 'vestido' };
  if (/pantal|jean|jogger|cargo|palazzo/.test(t)) return { parte: 'abajo', caja: 'largo' };
  if (/falda|pollera|short|bermuda|calza|minifalda/.test(t)) return { parte: 'abajo', caja: 'abajo' };
  if (/blusa|remera|top|polera|camis|buzo|sweater|sueter|campera|chaleco|cardigan|corset|body|musculosa|hoodie|casaca|baby ?tee|shirt/.test(t)) return { parte: 'arriba', caja: 'arriba' };
  return null;
}
function sumarProductos() {
  PARTES.forEach((k) => { ROPA[k] = ROPA[k].filter((it) => !it.id); });          // por si la lista se carga otra vez
  (window.Tienda ? Tienda.todos() : []).filter((p) => !p.agotado && (p.thumbs[0] || p.imgs[0])).forEach((p) => {
    const v = dondeVa(p);
    if (v && PARTES.includes(v.parte)) ROPA[v.parte].push({ nombre: p.nombre, id: p.id, caja: v.caja, ref: p.thumbs[0] || p.imgs[0], src: '' });
  });
  PARTES.forEach((k) => { if (elegida[k] >= ROPA[k].length) elegida[k] = 0; });
  if (!ROPA[activa].length) activa = PARTES.find((k) => ROPA[k].length) || activa;
  marcar(); mostrarRopa();
}
document.addEventListener('tienda:lista', sumarProductos);

function mostrarRopa() {   // no se llama "mostrar": productos.js ya usa ese nombre y lo pisaba
  PARTES.forEach((k) => {
    const item = ROPA[k][elegida[k]], capaK = capas[k], f = dressup.querySelector(`.pieza-wrap[data-parte="${k}"]`);
    f.querySelector('.pieza').disabled = !item;
    if (!item) {                                                    // sin productos de esta parte: la modelo queda sin nada puesto
      capaK.style.display = 'none'; textos[k].textContent = 'sin prendas'; if (minis[k]) minis[k].style.backgroundImage = 'none';
      return;
    }
    const prod = !!item.id;
    capaK.style.display = '';
    if (prod && !item.src) {                                        // la foto del producto se baja de Firebase y recién ahí se ve
      capaK.classList.add('prod'); capaK.removeAttribute('src'); capaK.alt = ''; textos[k].textContent = item.nombre;
      if (!item.cargando) { item.cargando = true; DB.fotoSrc(item.ref).then((s) => { item.src = s; item.cargando = false; if (ROPA[k][elegida[k]] === item) mostrarRopa(); }).catch(() => { item.cargando = false; }); }
      return;
    }
    precargar(item.src);
    capaK.classList.toggle('prod', prod);
    if (prod) { const c = CAJAS[item.caja]; capaK.style.setProperty('--l', c.l + '%'); capaK.style.setProperty('--t', c.t + '%'); capaK.style.setProperty('--w', c.w + '%'); capaK.style.setProperty('--h', c.h + '%'); }
    if (capaK.getAttribute('src') !== item.src && !calm.matches) restart(capaK, 'aparece');   // la prenda nueva aparece con un fundido
    capaK.src = item.src;
    capaK.alt = item.nombre;
    textos[k].textContent = `${item.nombre} ${elegida[k] + 1}/${ROPA[k].length}`;
    if (minis[k]) {                                                 // la miniatura del closet es la prenda puesta (la del producto, entera)
      minis[k].style.backgroundImage = `url("${item.src}")`;
      minis[k].style.backgroundSize = prod ? 'contain' : ''; minis[k].style.backgroundPosition = prod ? 'center' : '';
    }
  });
  actualizarVer();
}
// "Ver producto": aparece cuando la prenda elegida en la parte activa es un producto de la tienda
function actualizarVer() {
  const ver = dressup.querySelector('#ver-prenda');
  const item = ROPA[activa]?.[elegida[activa]];
  ver.hidden = !item?.id;
  if (item?.id) { ver.textContent = `ver ${item.nombre}`; ver.dataset.id = item.id; }
}
dressup.querySelector('#ver-prenda').addEventListener('click', (e) => { const id = e.currentTarget.dataset.id; Tienda.abrir(Number.isNaN(+id) ? id : +id); });

function cambiar(parte, d) {
  const n = ROPA[parte]?.length;
  if (!n) return;
  elegida[parte] = (elegida[parte] + d + n) % n;   // en loop
  fundir(parte);
  mostrarRopa();
  anuncio.textContent = `${parte}: ${ROPA[parte][elegida[parte]].nombre}`;
}
mostrarRopa();
if (window.Tienda && Tienda.listo()) sumarProductos();

// ---- Tocar una prenda de la tienda abre su tarjeta. Las prendas no se mueven: quedan siempre en su lugar sobre la modelo ----
const px = document.createElement('canvas');
px.width = px.height = 1;
const pctx = px.getContext('2d', { willReadFrequently: true });

// ¿La prenda `k` tiene algo dibujado justo bajo el puntero? Se mira la transparencia de su foto (la foto queda centrada y entera en su caja).
function toca(k, e) {
  const item = ROPA[k][elegida[k]];
  if (!item || !item.src) return false;
  const img = precargar(item.src), c = CAJAS[item.caja], R = doll.getBoundingClientRect();
  if (!img.naturalWidth || !R.width) return false;
  const bw = R.width * c.w / 100, bh = R.height * c.h / 100;
  const esc = Math.min(bw / img.naturalWidth, bh / img.naturalHeight), w = img.naturalWidth * esc, h = img.naturalHeight * esc;
  const fx = (e.clientX - (R.left + R.width * c.l / 100 + (bw - w) / 2)) / w, fy = (e.clientY - (R.top + R.height * c.t / 100 + (bh - h) / 2)) / h;
  if (fx < 0 || fx > 1 || fy < 0 || fy > 1) return false;
  try {
    pctx.clearRect(0, 0, 1, 1);
    pctx.drawImage(img, -Math.floor(fx * img.naturalWidth), -Math.floor(fy * img.naturalHeight));
    return pctx.getImageData(0, 0, 1, 1).data[3] > 20;
  } catch { return true; }         // lienzo "contaminado" (abierto desde archivo): vale tocar en cualquier parte de su recuadro
}
const prendaEn = (e) => [...PARTES].reverse().find((k) => toca(k, e));   // la de más arriba gana

let miraCursor = false;
photo.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || miraCursor) return;   // con el dedo no hay "pasar por encima"
  miraCursor = true; const q = { clientX: e.clientX, clientY: e.clientY };
  requestAnimationFrame(() => { miraCursor = false; const k = prendaEn(q); photo.style.cursor = k && ROPA[k][elegida[k]]?.id ? 'pointer' : 'default'; });
});
photo.addEventListener('click', (e) => {
  const k = prendaEn(e);
  const item = k && ROPA[k][elegida[k]];
  if (item?.id) Tienda.abrir(item.id);
});

dressup.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || b.id === 'ver-prenda') return;
  if (!calm.matches) { restart(b, 'boing'); estrellitas(b); }   // el botón rebota y suelta estrellitas
  if (b.dataset.paso) cambiar(activa, +b.dataset.paso);
  else if (b.classList.contains('pieza')) { activa = b.dataset.parte; marcar(); cambiar(activa, 1); }   // tocar una pieza del closet la elige y prueba la siguiente
  if (b.dataset.scene) {
    dressup.dataset.scene = (+dressup.dataset.scene + +b.dataset.scene + SCENES) % SCENES;
    if (!calm.matches) { restart(photo, 'flash'); restart(room, 'flash'); }
  }
});
