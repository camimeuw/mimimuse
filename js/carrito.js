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
    $('#car-sin-numero').hidden = !!numero;
    pintarContador();
  }

  function cambiar() { guardar(KEY, lineas); pintar(); }

  function agregar(l) {
    const i = lineas.findIndex((x) => mismo(x, l));
    if (i >= 0) lineas[i].cant = Math.min(20, lineas[i].cant + 1); else lineas.push({ ...l, cant: 1 });
    guardar(KEY, lineas); pintarContador();
  }

  // ---- Sonidito de princesa: un arpegio de campanitas que sube y brilla (Web Audio, sin archivos) ----
  const KEY_SON = 'mimi-sonido';
  let sonido = leer(KEY_SON, '') !== 'no', audio = null;
  function campanita(t, f, vol) {
    for (const [mult, v, dur] of [[1, 1, .9], [2.76, .35, .45], [5.4, .15, .25]]) {   // fundamental + armónicos de campana
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = 'sine'; o.frequency.value = f * mult;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * v, t + .012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + dur + .05);
    }
  }
  function sonar() {
    if (!sonido) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
      const t = audio.currentTime + .02;
      [1046.5, 1318.5, 1568, 2093, 2637].forEach((f, i) => campanita(t + i * .075, f, .09 - i * .008));   // do mi sol do mi
    } catch { /* sin audio: no pasa nada */ }
  }
  function chispas(origen) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !origen) return;
    const r = origen.getBoundingClientRect(), raiz = origen.closest('dialog') || document.body;
    for (let i = 0; i < 9; i++) {
      const s = document.createElement('i'), ang = (i / 9) * Math.PI * 2 + Math.random() * .5, d = 46 + Math.random() * 40;
      s.className = 'chispa-c'; s.style.cssText = `left:${r.left + r.width / 2 + (Math.random() - .5) * r.width * .6}px;top:${r.top + r.height / 2}px;--dx:${Math.cos(ang) * d}px;--dy:${Math.sin(ang) * d - 18}px;color:${['#ff6fb8', '#ffb7dd', '#c9a0ff', '#fff27a'][i % 4]}`;
      raiz.append(s); s.addEventListener('animationend', () => s.remove());
    }
  }
  const reinicia = (el, clase) => { el.classList.remove(clase); void el.offsetWidth; el.classList.add(clase); };
  // Se llama al agregar algo: suena, saltan chispitas, el botón rebota y el carrito de arriba hace boing
  function celebrar(origen) {
    sonar(); chispas(origen);
    if (origen) reinicia(origen, 'rebota');
    reinicia(boton, 'salta'); reinicia(contador, 'sube');
  }

  const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function cerrar() {
    if (!dialogo.open || dialogo.classList.contains('cerrando')) return;
    if (quieto()) return dialogo.close();
    dialogo.classList.add('cerrando');
    dialogo.addEventListener('animationend', () => { dialogo.classList.remove('cerrando'); dialogo.close(); }, { once: true });
  }
  dialogo.addEventListener('cancel', (e) => { e.preventDefault(); cerrar(); });           // Esc también cierra con animación

  async function abrir() {
    pintar(); dialogo.showModal(); dialogo.querySelector('.car-cuerpo').scrollTop = 0;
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
  window.Carrito = { agregar, celebrar, abrir, pintar, cantidad: () => cantidad() };
})();
