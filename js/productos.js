const catalog = document.querySelector('#catalog');
const more = document.querySelector('#ver-mas');
const SIZES = [470, 330, 380, 290, 440, 320, 480, 295, 400, 400]; // anchos base del modo flotante (celular), se repiten
const PAGE = 12;
let shown = 0;
let todos = [];                 // todos los productos
let vista = [];                 // los que pasan los filtros
const f = { cat: '', sub: '', q: '', oferta: false };
const EJEMPLOS = location.protocol === 'file:';   // solo al abrir el archivo en tu compu para diseñar se ven los de ejemplo
const CACHE = 'mimi-productos';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = (s) => String(s).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
// Aleatorio estable (misma disposición cada vez) por id de producto
const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const between = (r, a, b) => a + r() * (b - a);
const money = (n) => (n == null ? 'S/ —' : `S/ ${Number(n).toFixed(2)}`);
const enOferta = (p) => p.precioAntes != null && p.precioAntes > p.precio;
const descuento = (p) => Math.round((1 - p.precio / p.precioAntes) * 100);
const precioHtml = (p) => (enOferta(p) ? `${money(p.precio)} <s>${money(p.precioAntes)}</s>` : money(p.precio));

// ---------- Tarjetas ----------
// Las fotos se bajan de Firebase solo cuando la tarjeta se ve (o está por verse): así la portada carga rápido en el celu
const alVer = 'IntersectionObserver' in window ? new IntersectionObserver((vistos) => vistos.forEach((v) => {
  if (v.isIntersecting) { alVer.unobserve(v.target); DB.pintarFoto(v.target, v.target.dataset.foto); }
}), { rootMargin: '400px 0px' }) : null;
const pintarFoto = (img) => (alVer ? alVer.observe(img) : DB.pintarFoto(img, img.dataset.foto));

function render() {
  vista.slice(shown, shown + PAGE).forEach((p, k) => {
    const i = shown + k, w = SIZES[i % SIZES.length], r = rng(p.id * 7919 + 13);
    const main = p.thumbs[0] || p.imgs[0], alt = p.thumbs[1] || p.imgs[1];   // en la tarjeta van las miniaturas; las fotos grandes, en el popup
    const li = document.createElement('li');
    li.className = 'tarjeta' + (w >= 380 ? ' big' : '') + (i % 2 ? ' flip' : '') + (p.agotado ? ' is-sold' : '');
    li.style.cssText = `--w:${w}px;--r:${between(r, -5, 5).toFixed(1)}deg;--dy:${Math.round(between(r, 0, 26))}px;--delay:${(0.4 + Math.min(k, 9) * 0.2).toFixed(2)}s;--fd:${between(r, 7, 12).toFixed(1)}s;--fdl:${(-between(r, 0, 8)).toFixed(1)}s`;
    li.innerHTML = `
      <div class="float"><div class="tilt">
        <div class="pic${alt ? ' has-alt' : ''}${main ? '' : p.ejemplo ? ' empty' : ' sinfoto'}">
          <span class="badge">${i + 1}</span>
          ${p.agotado ? '<span class="sold">Agotado</span>' : enOferta(p) ? `<span class="sale">-${descuento(p)}%</span>` : ''}
          ${main ? `<img class="main" data-foto="${esc(main)}" alt="${esc(p.nombre)}">` : p.ejemplo ? 'tu imagen aquí' : ''}
          ${alt ? `<img class="alt" data-foto="${esc(alt)}" alt="">` : ''}
        </div>
        <div class="cap"><p class="name">${esc(p.nombre)}</p><p class="price">${precioHtml(p)}</p></div>
      </div></div>
      <button type="button" class="abrir" data-i="${i}" aria-label="Ver ${esc(p.nombre)}"></button>`;
    catalog.appendChild(li);
    li.querySelectorAll('img[data-foto]').forEach(pintarFoto);
  });
  shown = Math.min(shown + PAGE, vista.length);
  more.hidden = shown >= vista.length;
}
more.addEventListener('click', render);

function mensaje(html) { catalog.innerHTML = `<li class="vacio">${html}</li>`; more.hidden = true; }

// ---------- Filtros ----------
const filtros = document.querySelector('#filtros'), chipsCat = document.querySelector('#chips-cat'), chipsSub = document.querySelector('#chips-sub'), buscar = document.querySelector('#buscar-tienda');
const lupa = document.querySelector('#lupa'), buscaCaja = document.querySelector('#busca-caja');
const unicos = (lista) => [...new Set(lista.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
function chip(texto, activo, fn) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'chip-f'; b.textContent = texto; b.setAttribute('aria-pressed', activo);
  b.addEventListener('click', fn);
  return b;
}
function pintarFiltros() {
  filtros.hidden = !todos.length;
  const cats = unicos(todos.map((p) => p.cat)), subs = f.cat ? unicos(todos.filter((p) => p.cat === f.cat).map((p) => p.sub)) : [];
  const cambiar = (cambios) => { Object.assign(f, cambios); aplicar(); };
  chipsCat.replaceChildren(
    chip('Todos', !f.cat && !f.oferta, () => cambiar({ cat: '', sub: '', oferta: false })),
    ...(todos.some(enOferta) ? [chip('En oferta', f.oferta, () => cambiar({ cat: '', sub: '', oferta: !f.oferta }))] : []),
    ...cats.map((c) => chip(c, f.cat === c, () => cambiar({ cat: f.cat === c ? '' : c, sub: '', oferta: false }))));
  chipsSub.hidden = !subs.length;
  chipsSub.replaceChildren(...subs.map((s) => chip(s, f.sub === s, () => cambiar({ sub: f.sub === s ? '' : s }))));
}
// La barra de búsqueda se despliega desde la lupa; al cerrarla se borra la búsqueda
function busca(abrir) {
  lupa.setAttribute('aria-expanded', abrir);
  buscaCaja.classList.toggle('abierta', abrir);
  buscaCaja.firstElementChild.inert = !abrir;
  if (abrir) setTimeout(() => buscar.focus({ preventScroll: true }), 120);
  else if (buscar.value) { buscar.value = ''; f.q = ''; aplicar(); }
}
lupa.addEventListener('click', () => busca(lupa.getAttribute('aria-expanded') !== 'true'));
buscar.addEventListener('keydown', (e) => { if (e.key === 'Escape') { busca(false); lupa.focus(); } });
let espera;
buscar.addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(() => { f.q = buscar.value.trim(); aplicar(); }, 150); });

function aplicar() {
  vista = todos.filter((p) => (!f.oferta || enOferta(p)) && (!f.cat || p.cat === f.cat) && (!f.sub || p.sub === f.sub) && (!f.q || norm(`${p.nombre} ${p.cat} ${p.sub}`).includes(norm(f.q))));
  shown = 0; catalog.replaceChildren(); pintarFiltros();
  if (vista.length) render();
  else if (todos.length) {
    mensaje('No hay productos con ese filtro. <button type="button" class="ver-mas" id="limpiar-f">Ver todos</button>');
    document.querySelector('#limpiar-f').addEventListener('click', () => { Object.assign(f, { cat: '', sub: '', q: '', oferta: false }); buscar.value = ''; busca(false); aplicar(); });
  } else mensaje('Pronto verás los productos aquí.');
}
let cargado = false;
function mostrar(items) {
  cargado = true; todos = items; Object.assign(f, { cat: '', sub: '', q: '', oferta: false }); buscar.value = ''; aplicar();
  document.dispatchEvent(new CustomEvent('tienda:lista'));   // el dress up suma estos productos a su closet
}

// ---------- Popup del producto ----------
const popup = document.querySelector('#popup');
const $p = (s) => popup.querySelector(s);
// Talles y colores: los que hay se pueden elegir (una sola opción); los agotados quedan tachados
function fichas(ul, lista, agotadas = [], elegir = null) {
  ul.hidden = ul.previousElementSibling.hidden = !lista.length;
  ul.innerHTML = lista.map((t) => agotadas.includes(t) ? `<li class="ficha agotado">${esc(t)}<span class="sr-only"> (agotado)</span></li>`
    : `<li><button type="button" class="ficha elegible" aria-pressed="false" data-v="${esc(t)}">${esc(t)}</button></li>`).join('');
  ul.onclick = (e) => {
    const b = e.target.closest('button.ficha'); if (!b) return;
    ul.querySelectorAll('button.ficha').forEach((x) => x.setAttribute('aria-pressed', x === b));
    elegir(b.dataset.v);
    $p('#pp-msg').textContent = '';
  };
}
function abrir(p) {
  const elegido = { talle: '', color: '' };
  const foto = (k) => {
    const cont = $p('#pp-foto');
    cont.className = 'pp-foto' + (p.imgs[k] ? '' : ' sinfoto');
    cont.innerHTML = p.imgs[k] ? `<img alt="${esc(p.nombre)}, foto ${k + 1}">` : '';
    const img = cont.querySelector('img');
    if (img) {                                    // primero la miniatura (ya está en el dispositivo), después la foto grande
      if (p.thumbs[k]) DB.fotoSrc(p.thumbs[k]).then((s) => { if (!img.dataset.grande) img.src = s; }).catch(() => {});
      DB.fotoSrc(p.imgs[k]).then((s) => { img.dataset.grande = '1'; img.src = s; }).catch(() => {});
    }
    $p('#pp-minis').querySelectorAll('button').forEach((b, n) => b.setAttribute('aria-current', n === k));
  };
  $p('#pp-minis').innerHTML = p.imgs.length > 1 ? p.imgs.map((u, k) => `<button type="button" aria-label="Ver foto ${k + 1}"><img alt="" data-foto="${esc(p.thumbs[k] || u)}"></button>`).join('') : '';
  $p('#pp-minis').querySelectorAll('img[data-foto]').forEach((img) => DB.pintarFoto(img, img.dataset.foto));
  $p('#pp-minis').onclick = (e) => { const b = e.target.closest('button'); if (b) foto([...$p('#pp-minis').children].indexOf(b)); };
  foto(0);
  $p('#pp-ruta').textContent = ['mimimuse', p.cat, p.sub].filter(Boolean).join(' › ').toLowerCase();
  $p('#pp-nombre').textContent = p.nombre;
  $p('#pp-precio').innerHTML = precioHtml(p) + (enOferta(p) ? ` <span class="sale-txt">-${descuento(p)}%</span>` : '');
  $p('#pp-agotado').hidden = !p.agotado;
  $p('#pp-desc').textContent = p.desc;
  fichas($p('#pp-talles'), p.talles, p.tallesAgotados, (v) => { elegido.talle = v; });
  fichas($p('#pp-colores'), p.colores, [], (v) => { elegido.color = v; });
  $p('#pp-msg').textContent = '';
  const agregar = $p('#pp-agregar');
  agregar.hidden = p.agotado;
  $p('#pp-foto').style.visibility = '';
  agregar.onclick = () => {
    if (agregar.dataset.volando) return;                              // un toque a la vez mientras la foto vuela
    const hayTalles = p.talles.some((t) => !p.tallesAgotados.includes(t));
    if (hayTalles && !elegido.talle) { $p('#pp-msg').textContent = 'Elige un talle.'; return; }
    if (p.colores.length && !elegido.color) { $p('#pp-msg').textContent = 'Elige un color.'; return; }
    const linea = { id: p.id, nombre: p.nombre, precio: p.precio, talle: elegido.talle, color: elegido.color, foto: p.thumbs[0] || p.imgs[0] || '' };
    $p('#pp-msg').textContent = 'Agregado al carrito ♡';
    agregar.classList.remove('rebota'); void agregar.offsetWidth; agregar.classList.add('rebota');
    agregar.dataset.volando = '1';
    // La foto sale de la tarjeta y vuela al carrito; al llegar suena, el carrito rebota, la tarjeta se cierra y un aviso invita a seguir mirando
    Carrito.volar($p('#pp-foto')).then(() => {
      delete agregar.dataset.volando;
      Carrito.agregar(linea);
      Carrito.celebrar();
      setTimeout(cerrarPopup, 380);
      setTimeout(Carrito.avisar, 700);
    });
  };
  popup.showModal();
  popup.scrollTop = 0;
}
catalog.addEventListener('click', (e) => { const b = e.target.closest('.abrir'); if (b) abrir(vista[+b.dataset.i]); });
function cerrarPopup() {                       // se cierra con un fundido (sin animación si la persona pidió "reducir movimiento")
  if (!popup.open || popup.classList.contains('cerrando')) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return popup.close();
  popup.classList.add('cerrando');
  popup.addEventListener('animationend', () => { popup.classList.remove('cerrando'); popup.close(); }, { once: true });
}
$p('#pp-cerrar').addEventListener('click', cerrarPopup);
popup.addEventListener('click', (e) => { if (e.target === popup) cerrarPopup(); });
popup.addEventListener('cancel', (e) => { e.preventDefault(); cerrarPopup(); });

// ---------- Carga ----------
const deApi = (items) => items.map((p) => {
  const talles = p.talles || [], agotadas = p.tallesAgotados || [];
  return {
    id: p.id, nombre: p.nombre, precio: p.precio, precioAntes: p.precioAntes ?? null, cat: p.cat || '', sub: p.sub || '', desc: p.desc || '',
    talles, tallesAgotados: agotadas, colores: p.colores || [], imgs: p.imgs || [], thumbs: p.thumbs || [], ejemplo: !!p.ejemplo,
    // agotado si lo marcó entero o si no queda ningún talle disponible
    agotado: !!p.agotado || (talles.length > 0 && talles.every((t) => agotadas.includes(t))),
  };
});

// Los productos vienen de Firebase: un solo documento con los visibles (1 lectura por visita). Si falla, se muestra la última lista que se vio bien;
// si no hay ninguna, un aviso con "Reintentar". Los productos de ejemplo no se muestran nunca en el sitio publicado.
async function cargar() {
  mensaje('Cargando productos…');
  try {
    if (!DB.enabled()) throw new Error('Firebase sin conectar');
    const d = await DB.leer('catalogo', 'publico');
    const items = d && d.json ? JSON.parse(d.json) : [];
    try { localStorage.setItem(CACHE, JSON.stringify(items)); } catch { /* sin almacenamiento */ }
    mostrar(deApi(items));
  } catch {
    let guardados = null;
    try { guardados = JSON.parse(localStorage.getItem(CACHE)); } catch { /* nada guardado */ }
    if (guardados?.length) mostrar(deApi(guardados));
    else if (EJEMPLOS) mostrar(deApi(PRODUCTS.map((p) => ({ ...p, ejemplo: true }))));
    else {
      mensaje('No pudimos cargar los productos. <button type="button" class="ver-mas" id="reintentar">Reintentar</button>');
      document.querySelector('#reintentar').addEventListener('click', cargar);
    }
  }
}
window.Tienda = { porId: (id) => todos.find((p) => p.id === id) || null, listo: () => cargado, todos: () => todos, abrir: (id) => { const p = todos.find((x) => x.id === id); if (p) abrir(p); } };
cargar();

// El botón de arriba del juego abre los productos y vuelve al dress up. `antes` corre justo antes del cambio (el menú lo usa para filtrar por categoría)
const btn = document.querySelector('#btn-productos');
function vistaProductos(abierto, antes) {
  const cambiar = () => {
    antes?.();
    document.body.classList.toggle('ver-productos', abierto);
    btn.textContent = abierto ? '← volver al dress up' : 'ver todos los productos →';
    btn.setAttribute('aria-expanded', abierto);
    window.scrollTo(0, 0);                          // siempre arriba de todo
  };
  // Con View Transitions la pantalla se funde sola; sin ellas el cambio es directo
  if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(cambiar);
  else cambiar();
}
btn.addEventListener('click', () => vistaProductos(!document.body.classList.contains('ver-productos')));

// Para el menú del gatito: las categorías que hay y abrir los productos ya filtrados
Tienda.categorias = () => ({ cats: unicos(todos.map((p) => p.cat)), oferta: todos.some(enOferta) });
Tienda.ver = (cambios = {}) => vistaProductos(true, () => {
  busca(false);
  Object.assign(f, { cat: '', sub: '', q: '', oferta: false }, cambios);
  aplicar();
});
