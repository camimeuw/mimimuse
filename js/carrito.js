/* ============ Carrito: arma el pedido y lo manda por WhatsApp ============
   Se guarda en este dispositivo (localStorage). Los precios se vuelven a mirar al abrir el carrito,
   así un precio cambiado o un producto agotado no se cuela en el pedido.
*/
(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const KEY = 'mimi-carrito', KEY_COD = 'mimi-cupon';
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const leer = (k, def) => { try { return JSON.parse(localStorage.getItem(k)) ?? def; } catch { return def; } };
  const guardar = (k, v) => { try { v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k); } catch { /* sin almacenamiento: el carrito dura lo que la página */ } };

  let lineas = leer(KEY, []).filter((l) => l && l.id != null && l.cant > 0);
  let codigo = leer(KEY_COD, '');                 // código que escribió la compradora (se vuelve a validar)
  let codigos = null;                             // el cupón escrito, leído de Firebase (la lista completa no es pública)
  let pedidoCodigos = null, pedidoDe = '';

  const dialogo = $('#carrito'), boton = $('.cart'), contador = $('.cart-count');
  const mismo = (a, b) => a.id === b.id && (a.talle || '') === (b.talle || '') && (a.color || '') === (b.color || '');
  const cantidad = () => lineas.reduce((a, l) => a + l.cant, 0);

  function pintarContador() {
    const n = cantidad();
    contador.textContent = n; contador.hidden = n === 0;
    boton.setAttribute('aria-label', `Carrito, ${n} producto${n === 1 ? '' : 's'}`);
  }

  // Cupones: se pide solo el código que escribió la compradora, y solo si hace falta
  function cargarCodigos(texto) {
    const id = Pedido.norm(texto);
    if (!pedidoCodigos || pedidoDe !== id) {
      pedidoDe = id;
      pedidoCodigos = (DB.enabled() && id ? DB.leer('codigos', id) : Promise.resolve(null)).then((c) => { codigos = c ? [c] : []; }).catch(() => { codigos = []; pedidoCodigos = null; });
    }
    return pedidoCodigos;
  }
  const promo = () => (codigo && codigos ? Pedido.buscarCodigo(codigos, codigo) : null);

  // Mira cada línea contra los productos de ahora: precio actual y si todavía se puede pedir
  function estadoLineas() {
    return lineas.map((l) => {
      const p = window.Tienda && window.Tienda.listo() ? window.Tienda.porId(l.id) : undefined;
      if (p === undefined) return { ...l, ok: true };                     // todavía no cargaron los productos: se deja como está
      if (!p || p.agotado || (l.talle && p.tallesAgotados.includes(l.talle))) return { ...l, ok: false };
      return { ...l, nombre: p.nombre, precio: p.precio, ok: true };
    });
  }

  function pintar() {
    const ls = estadoLineas(), buenas = ls.filter((l) => l.ok);
    const r = promo(), pct = r && r.pct ? r.pct : 0;
    const t = Pedido.totales(buenas, pct);
    $('#car-vacio').hidden = lineas.length > 0;
    $('#car-lineas').innerHTML = ls.map((l, i) => `
      <li class="car-linea${l.ok ? '' : ' no'}" style="--n:${i}">
        <div class="car-foto">${l.foto ? `<img alt="" data-foto="${esc(l.foto)}">` : ''}</div>
        <div class="car-dato">
          <p class="car-nombre">${esc(l.nombre)}</p>
          <p class="car-var">${esc([l.talle && `Talle ${l.talle}`, l.color].filter(Boolean).join(' · '))}</p>
          ${l.ok ? `<p class="car-precio">${Pedido.soles(l.precio)}</p>` : '<p class="car-aviso">Ya no está disponible</p>'}
        </div>
        <div class="car-cant">
          ${l.ok ? `<div class="car-paso"><button type="button" data-i="${i}" data-d="-1" aria-label="Uno menos de ${esc(l.nombre)}">−</button><span aria-live="polite">${l.cant}</span><button type="button" data-i="${i}" data-d="1" aria-label="Uno más de ${esc(l.nombre)}">+</button></div>` : ''}
          <button type="button" class="car-quitar" data-i="${i}" data-q="1" aria-label="Quitar ${esc(l.nombre)}">Quitar</button>
        </div>
      </li>`).join('');
    $('#car-lineas').querySelectorAll('img[data-foto]').forEach((img) => DB.pintarFoto(img, img.dataset.foto));
    $('#car-totales').hidden = !buenas.length;
    $('#car-sub').textContent = Pedido.soles(t.subtotal);
    $('#car-desc-fila').hidden = !t.descuento;
    $('#car-desc-nombre').textContent = t.descuento ? `Cupón ${r.codigo} (−${pct}%)` : '';
    $('#car-desc').textContent = t.descuento ? `−${Pedido.soles(t.descuento)}` : '';
    $('#car-total').textContent = Pedido.soles(t.total);
    const msg = $('#car-cupon-msg');
    if (r && r.error) { msg.textContent = r.error; msg.className = 'car-cupon-msg mal'; }
    else if (r) { msg.textContent = `Código ${r.codigo} aplicado: ${r.pct}% de descuento.`; msg.className = 'car-cupon-msg ok'; }
    else if (!codigo) { msg.textContent = ''; msg.className = 'car-cupon-msg'; }
    $('#car-quitar-cupon').hidden = !(r && r.pct);
    const pedir = $('#car-pedir'), numero = typeof WHATSAPP !== 'undefined' ? WHATSAPP : '';
    const puede = buenas.length > 0 && !!numero;
    pedir.setAttribute('aria-disabled', String(!puede));
    pedir.href = puede ? Pedido.enlace(numero, Pedido.mensaje(buenas, r && r.codigo, pct)) : '#';
    pintarContador();
  }

  function cambiar() { guardar(KEY, lineas); pintar(); }

  function agregar(l) {
    const i = lineas.findIndex((x) => mismo(x, l));
    if (i >= 0) lineas[i].cant = Math.min(20, lineas[i].cant + 1); else lineas.push({ ...l, cant: 1 });
    guardar(KEY, lineas); pintarContador();
  }

  // ---- Sonidito: dos notas suaves y cortitas, tipo "pi-ling" (Web Audio, sin archivos) ----
  const KEY_SON = 'mimi-sonido';
  let sonido = leer(KEY_SON, '') !== 'no', audio = null;
  function nota(t, f, dur, vol) {
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + dur + .05);
  }
  function sonar() {
    if (!sonido) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
      const t = audio.currentTime + .02;
      nota(t, 784, .16, .07); nota(t + .09, 1174.7, .32, .06);   // sol → re
    } catch { /* sin audio: no pasa nada */ }
  }
  const reinicia = (el, clase) => { el.classList.remove(clase); void el.offsetWidth; el.classList.add(clase); };
  // Se llama al agregar algo: suena, el botón rebota y el carrito de arriba hace boing
  function celebrar(origen) {
    sonar();
    if (origen) reinicia(origen, 'rebota');
    reinicia(boton, 'salta'); reinicia(contador, 'sube');
  }

  const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // La foto del producto sale volando de la tarjeta hasta el carrito de arriba. Devuelve una promesa que se cumple al "aterrizar"
  function volar(desde) {
    const R = desde.getBoundingClientRect();
    if (quieto() || !R.width || !desde.animate) return Promise.resolve();
    const C = boton.getBoundingClientRect();
    const vuelo = document.createElement('div');
    vuelo.className = 'vuelo'; vuelo.setAttribute('aria-hidden', 'true'); vuelo.setAttribute('popover', 'manual');
    const clon = desde.cloneNode(true);
    clon.removeAttribute('id'); clon.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
    clon.style.cssText = `width:${R.width}px;height:${R.height}px;margin:0;visibility:visible`;
    vuelo.style.cssText = `left:${R.left}px;top:${R.top}px;width:${R.width}px;height:${R.height}px`;
    vuelo.append(clon);
    if (vuelo.showPopover) { document.body.append(vuelo); try { vuelo.showPopover(); } catch { /* queda como un div normal */ } }   // el "popover" queda por encima de la tarjeta (capa superior)
    else (desde.closest('dialog') || document.body).append(vuelo);
    desde.style.visibility = 'hidden';                                   // la foto "se va" de la tarjeta
    const tx = C.left + C.width / 2 - (R.left + R.width / 2);
    const ty = Math.max(C.top + C.height / 2, 28) - (R.top + R.height / 2);   // si el carrito quedó arriba de la pantalla, vuela hacia el borde de arriba
    const fin = Math.max(.07, 38 / R.width), arco = Math.max(0, Math.min(140, Math.abs(ty) * .25 + 50, R.top + R.height / 2 + ty * .3 - 30));   // el arco no se sale por arriba de la pantalla
    const a = vuelo.animate([
      { transform: 'translate(0, 0) scale(1) rotate(0deg)', opacity: 1, offset: 0, easing: 'cubic-bezier(.3, 0, .6, 1)' },
      { transform: `translate(${tx * .3}px, ${ty * .3 - arco}px) scale(.62) rotate(-7deg)`, opacity: 1, offset: .42, easing: 'cubic-bezier(.5, 0, .9, .7)' },
      { transform: `translate(${tx}px, ${ty}px) scale(${fin}) rotate(9deg)`, opacity: .85, offset: 1 },
    ], { duration: 780, fill: 'forwards' });
    return a.finished.catch(() => {}).then(() => { vuelo.remove(); });
  }

  // Aviso suave al agregar: dice cuánto lleva y deja ir al carrito o seguir mirando
  let aviso = null, avisoReloj;
  function avisar() {
    if (!aviso) {
      aviso = document.createElement('div');
      aviso.className = 'aviso-car'; aviso.setAttribute('role', 'status');
      aviso.innerHTML = '<span class="aviso-txt"><b>agregado ♡</b><small></small></span><button type="button" class="aviso-ver">ver carrito</button>';
      aviso.querySelector('.aviso-ver').addEventListener('click', () => { aviso.classList.remove('visible'); abrir(); });
      document.body.append(aviso);
    }
    const n = cantidad();
    aviso.querySelector('small').textContent = `llevas ${n} producto${n === 1 ? '' : 's'}`;
    reinicia(aviso, 'visible');
    clearTimeout(avisoReloj); avisoReloj = setTimeout(() => aviso.classList.remove('visible'), 4500);
  }

  function cerrar() {
    if (!dialogo.open || dialogo.classList.contains('cerrando')) return;
    if (quieto()) return dialogo.close();
    dialogo.classList.add('cerrando');
    dialogo.addEventListener('animationend', () => { dialogo.classList.remove('cerrando'); dialogo.close(); }, { once: true });
  }
  dialogo.addEventListener('cancel', (e) => { e.preventDefault(); cerrar(); });           // Esc también cierra con animación

  async function abrir() {
    pintar(); dialogo.classList.add('abriendo'); dialogo.showModal(); dialogo.querySelector('.car-cuerpo').scrollTop = 0;
    setTimeout(() => dialogo.classList.remove('abriendo'), 1200);   // los productos entran solo al abrir, no al quitar o cambiar uno
    if (codigo && !codigos) { await cargarCodigos(codigo); pintar(); }
  }

  dialogo.addEventListener('click', (e) => {
    if (e.target === dialogo) return cerrar();
    const b = e.target.closest('button[data-i]'); if (!b) return;
    const i = Number(b.dataset.i);
    if (b.dataset.q) lineas.splice(i, 1);
    else lineas[i].cant = Math.max(1, Math.min(20, lineas[i].cant + Number(b.dataset.d)));
    cambiar();
    if (!b.dataset.q) { const n = $('#car-lineas').querySelectorAll('.car-paso span')[i]; if (n) n.classList.add('sube'); }
  });
  $('#car-cerrar').addEventListener('click', cerrar);
  const botonSon = $('#car-sonido');
  const pintarSon = () => { botonSon.setAttribute('aria-pressed', sonido); botonSon.setAttribute('aria-label', `Sonidito al agregar: ${sonido ? 'activado' : 'apagado'}`); };
  botonSon.addEventListener('click', () => { sonido = !sonido; guardar(KEY_SON, sonido ? null : 'no'); pintarSon(); if (sonido) sonar(); });
  pintarSon();
  boton.addEventListener('click', abrir);
  $('#car-pedir').addEventListener('click', (e) => { if ($('#car-pedir').getAttribute('aria-disabled') === 'true') e.preventDefault(); });

  // Cupón: se escribe en el carrito o llega por link (?codigo=HOLA10)
  async function aplicarCodigo(texto, silencioso) {
    await cargarCodigos(texto);
    const r = Pedido.buscarCodigo(codigos, texto);
    if (r.error) { if (silencioso) { codigo = ''; guardar(KEY_COD, ''); } else { $('#car-cupon-msg').textContent = r.error; $('#car-cupon-msg').className = 'car-cupon-msg mal'; } return false; }
    codigo = r.codigo; guardar(KEY_COD, codigo); pintar(); return true;
  }
  $('#car-cupon').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (await aplicarCodigo($('#car-codigo').value, false)) $('#car-codigo').value = '';
  });
  $('#car-quitar-cupon').addEventListener('click', () => { codigo = ''; guardar(KEY_COD, ''); $('#car-cupon-msg').textContent = ''; pintar(); });
  try { const q = new URLSearchParams(location.search).get('codigo'); if (q) aplicarCodigo(q, true); } catch { /* sin link con código */ }

  pintarContador();
  window.Carrito = { agregar, celebrar, volar, avisar, abrir, pintar, cantidad: () => cantidad() };
})();
