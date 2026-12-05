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
  arriba:  { l: 18.8, t: 17.8, w: 61.8, h: 28.2, pos: 'top' },      // la prenda se apoya desde los hombros hacia abajo
  abajo:   { l: 21.1, t: 42.5, w: 57.1, h: 17.7, pos: 'top' },      // desde la cintura
  largo:   { l: 23.3, t: 42.5, w: 53.4, h: 41.3, pos: 'top' },      // pantalones y jeans: llegan hasta los tobillos
  vestido: { l: 19.2, t: 17.8, w: 61.6, h: 52.0, pos: 'top' },
  zapatos: { l: 35.8, t: 85.1, w: 27.0, h: 14.1, pos: 'bottom' },   // los zapatos se apoyan en el piso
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
    if (v && PARTES.includes(v.parte)) ROPA[v.parte].push({ nombre: p.nombre, id: p.id, caja: v.caja, ref: p.thumbs[0] || p.imgs[0], src: '', aj: { x: 0, y: 0, s: 1, r: 0 } });
  });
  PARTES.forEach((k) => { if (elegida[k] >= ROPA[k].length) elegida[k] = 0; });
  if (!ROPA[activa].length) activa = PARTES.find((k) => ROPA[k].length) || activa;
  marcar(); mostrarRopa();
}
document.addEventListener('tienda:lista', sumarProductos);

// La foto del producto se recorta al borde de la prenda (sin los márgenes transparentes) para que encaje igual en todas
function recortar(src) {
  return new Promise((ok) => {
    const im = new Image();
    im.onload = () => {
      try {
        const k = Math.min(1, 700 / Math.max(im.naturalWidth, im.naturalHeight)), w = Math.round(im.naturalWidth * k), h = Math.round(im.naturalHeight * k);
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h);
        const dt = x.getImageData(0, 0, w, h).data; let x0 = w, x1 = -1, y0 = h, y1 = -1;
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (dt[(j * w + i) * 4 + 3] > 24) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; }
        if (x1 < 0 || (x1 - x0 + 1) * (y1 - y0 + 1) > w * h * .98) return ok(src);   // nada que recortar (o foto con fondo)
        const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1;
        o.getContext('2d').drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
        ok(o.toDataURL('image/png'));
      } catch { ok(src); }                                           // lienzo bloqueado: se usa la foto tal cual
    };
    im.onerror = () => ok(src); im.src = src;
  });
}
// El ajuste de cada prenda (mover, agrandar, girar) lo guarda la propia prenda mientras dura la visita
const poner = (k) => {
  const a = ROPA[k][elegida[k]]?.aj || { x: 0, y: 0, s: 1, r: 0 };
  capas[k].style.translate = `${a.x}px ${a.y}px`; capas[k].style.scale = a.s; capas[k].style.rotate = `${a.r}deg`;
};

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
      if (!item.cargando) { item.cargando = true; DB.fotoSrc(item.ref).then(recortar).then((s) => { item.src = s; item.cargando = false; if (ROPA[k][elegida[k]] === item) mostrarRopa(); }).catch(() => { item.cargando = false; }); }
      return;
    }
    precargar(item.src);
    capaK.classList.toggle('prod', prod);
    if (prod) { const c = CAJAS[item.caja]; capaK.style.setProperty('--l', c.l + '%'); capaK.style.setProperty('--t', c.t + '%'); capaK.style.setProperty('--w', c.w + '%'); capaK.style.setProperty('--h', c.h + '%'); capaK.style.setProperty('--pos', c.pos); }
    capaK.src = item.src;
    capaK.alt = item.nombre;
    poner(k);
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
  dressup.querySelector('#ajuste').hidden = !item?.id;
  if (item?.id) { ver.textContent = `ver ${item.nombre}`; ver.dataset.id = item.id; }
}
dressup.querySelector('#ver-prenda').addEventListener('click', (e) => { const id = e.currentTarget.dataset.id; Tienda.abrir(Number.isNaN(+id) ? id : +id); });
const mover = (k, x, y) => { const a = ROPA[k][elegida[k]].aj; a.x = x; a.y = y; poner(k); };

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

// ---- Arrastrar prendas (la modelo no se mueve). Se escucha en todo el escenario: así una prenda que salió de la muñeca se puede volver a agarrar ----
const px = document.createElement('canvas');
px.width = px.height = 1;
const pctx = px.getContext('2d', { willReadFrequently: true });

// ¿La prenda `k` tiene algo dibujado justo bajo el puntero? Se deshace el movimiento, el giro y el tamaño de la prenda y se mira la transparencia de su foto.
function toca(k, e) {
  const item = ROPA[k][elegida[k]];
  if (!item || !item.src) return false;
  const img = precargar(item.src), c = CAJAS[item.caja], a = item.aj, R = doll.getBoundingClientRect();
  if (!img.naturalWidth || !R.width) return false;
  const bw = R.width * c.w / 100, bh = R.height * c.h / 100;
  const cx = R.left + R.width * c.l / 100 + bw / 2 + a.x, cy = R.top + R.height * c.t / 100 + bh / 2 + a.y;   // centro de la caja, ya movida
  const t = -a.r * Math.PI / 180, dx = e.clientX - cx, dy = e.clientY - cy;
  const u = (dx * Math.cos(t) - dy * Math.sin(t)) / a.s + bw / 2, v = (dx * Math.sin(t) + dy * Math.cos(t)) / a.s + bh / 2;   // punto dentro de la caja sin ajustar
  const esc = Math.min(bw / img.naturalWidth, bh / img.naturalHeight), w = img.naturalWidth * esc, h = img.naturalHeight * esc;
  const ox = (bw - w) / 2, oy = c.pos === 'top' ? 0 : c.pos === 'bottom' ? bh - h : (bh - h) / 2;
  const fx = (u - ox) / w, fy = (v - oy) / h;
  if (fx < 0 || fx > 1 || fy < 0 || fy > 1) return false;
  try {
    pctx.clearRect(0, 0, 1, 1);
    pctx.drawImage(img, -Math.floor(fx * img.naturalWidth), -Math.floor(fy * img.naturalHeight));
    return pctx.getImageData(0, 0, 1, 1).data[3] > 20;
  } catch { return true; }         // lienzo "contaminado" (abierto desde archivo): vale tocar en cualquier parte de su recuadro
}
const prendaEn = (e) => [...PARTES].reverse().find((k) => toca(k, e));   // la de más arriba gana

let drag = null, miraCursor = false;
photo.addEventListener('pointerdown', (e) => {
  const k = prendaEn(e);
  if (!k) return;                 // tocar la modelo no hace nada
  const aj = ROPA[k][elegida[k]].aj;
  drag = { k, sx: e.clientX, sy: e.clientY, ox: aj.x, oy: aj.y, max: 0 };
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
  drag.max = Math.max(drag.max, Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy));
  const lim = { x: photo.clientWidth, y: photo.clientHeight };
  mover(drag.k,
    Math.max(-lim.x, Math.min(lim.x, drag.ox + e.clientX - drag.sx)),
    Math.max(-lim.y, Math.min(lim.y, drag.oy + e.clientY - drag.sy)));
});
// Táctil: el scroll de la página solo se frena si el dedo agarra una prenda
photo.addEventListener('touchstart', (e) => { if (prendaEn(e.touches[0])) e.preventDefault(); }, { passive: false });

const soltar = (e) => {
  if (!drag) return;
  const { k, max } = drag;
  drag = null;
  photo.style.cursor = 'default';
  // Un toque (sin arrastrar) sobre una prenda de la tienda abre la tarjeta de ese producto
  const item = ROPA[k][elegida[k]];
  if (e.type === 'pointerup' && max < 8 && item?.id) Tienda.abrir(item.id);
};
photo.addEventListener('pointerup', soltar);
photo.addEventListener('pointercancel', soltar);

// ---- Acomodar la prenda puesta: agrandar, achicar, girar y volver a empezar (mover se hace arrastrando la prenda) ----
const AJUSTES = {
  mas: (a) => { a.s = Math.min(2, +(a.s * 1.05).toFixed(3)); }, menos: (a) => { a.s = Math.max(.4, +(a.s / 1.05).toFixed(3)); },
  izq: (a) => { a.r = Math.max(-60, a.r - 2); }, der: (a) => { a.r = Math.min(60, a.r + 2); },
  reset: (a) => { a.x = 0; a.y = 0; a.s = 1; a.r = 0; },
};
function ajustar(clave) {
  const item = ROPA[activa]?.[elegida[activa]];
  if (!item?.id) return;
  AJUSTES[clave](item.aj); poner(activa);
}
const panel = dressup.querySelector('#ajuste');
let repite = null;
const parar = () => { clearTimeout(repite); clearInterval(repite); repite = null; };
panel.addEventListener('pointerdown', (e) => {                      // mantener apretado repite el ajuste
  const b = e.target.closest('button[data-aj]'); if (!b) return;
  e.preventDefault(); ajustar(b.dataset.aj); parar();
  if (b.dataset.aj !== 'reset') repite = setTimeout(() => { repite = setInterval(() => ajustar(b.dataset.aj), 70); }, 350);
});
['pointerup', 'pointerleave', 'pointercancel'].forEach((t) => panel.addEventListener(t, parar));
panel.addEventListener('click', (e) => { const b = e.target.closest('button[data-aj]'); if (b && e.detail === 0) ajustar(b.dataset.aj); });   // con teclado

dressup.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || b.closest('#ajuste') || b.id === 'ver-prenda') return;
  if (!calm.matches) { restart(b, 'boing'); estrellitas(b); }   // el botón rebota y suelta estrellitas
  if (b.dataset.paso) cambiar(activa, +b.dataset.paso);
  else if (b.classList.contains('pieza')) { activa = b.dataset.parte; marcar(); cambiar(activa, 1); }   // tocar una pieza del closet la elige y prueba la siguiente
  if (b.dataset.scene) {
    dressup.dataset.scene = (+dressup.dataset.scene + +b.dataset.scene + SCENES) % SCENES;
    if (!calm.matches) { restart(photo, 'flash'); restart(room, 'flash'); }
  }
});
