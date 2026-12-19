/* Menú del gatito: se abre con un toque, se cierra al elegir algo, tocar afuera o con Esc */
(() => {
  'use strict';
  const btn = document.querySelector('#menu-btn'), menu = document.querySelector('#menu-mimi');
  if (!btn || !menu) return;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const enProductos = () => document.body.classList.contains('ver-productos');
  const botonProductos = document.querySelector('#btn-productos');

  // WhatsApp: el número sale de data/config.js (sin él, la opción no aparece)
  const num = typeof WHATSAPP !== 'undefined' ? String(WHATSAPP).replace(/\D/g, '') : '';
  if (num) {
    const bonito = num.length > 9 ? `+${num.slice(0, num.length - 9)} ${num.slice(-9, -6)} ${num.slice(-6, -3)} ${num.slice(-3)}` : num;
    const li = menu.querySelector('#menu-wa'), a = li.querySelector('a');
    a.href = `https://wa.me/${num}`;
    a.querySelector('small').textContent = bonito;
    li.hidden = false;
    const pie = document.querySelector('#pie-wa');                // también abajo de la página, junto al mail
    if (pie) { pie.querySelector('a').href = a.href; pie.querySelector('a').textContent = `WhatsApp ${bonito}`; pie.hidden = false; }
  }

  const abrir = (si) => {
    menu.hidden = !si;
    if (!si) desplegar(false);
    btn.setAttribute('aria-expanded', si);
    if (si) menu.querySelector('button, a')?.focus({ preventScroll: true });
  };
  const cerrar = (devolverFoco) => { if (menu.hidden) return; abrir(false); if (devolverFoco) btn.focus({ preventScroll: true }); };

  // Volver del listado de productos al juego antes de ir a una parte de la portada
  const alJuego = () => { if (enProductos()) botonProductos.click(); };
  const suave = quieto ? 'auto' : 'smooth';
  const acciones = {
    inicio() { alJuego(); window.scrollTo({ top: 0, behavior: suave }); },
    dressup() { const ir = () => document.querySelector('#dressup')?.scrollIntoView({ behavior: suave, block: 'start' }); if (enProductos()) { alJuego(); setTimeout(ir, 550); } else ir(); },
    carrito() { document.querySelector('.car-btn')?.click(); },
  };

  // "ver productos" despliega las categorías aquí mismo; al elegir una se abre el listado ya filtrado
  const prod = menu.querySelector('#menu-prod'), cats = menu.querySelector('#menu-cats'), sub = menu.querySelector('#menu-sub');
  const hacerCats = () => {
    const { cats: lista, oferta } = window.Tienda?.categorias?.() || { cats: [], oferta: false };
    const fila = (texto, datos) => { const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.textContent = texto; Object.assign(b.dataset, datos); li.append(b); return li; };
    cats.replaceChildren(fila('todos', { cat: '' }), ...(oferta ? [fila('en oferta', { oferta: '1' })] : []), ...lista.map((c) => fila(c, { cat: c })));
  };
  const desplegar = (si) => { if (si) hacerCats(); sub.classList.toggle('abierto', si); sub.inert = !si; prod.setAttribute('aria-expanded', si); };
  prod.addEventListener('click', () => desplegar(!sub.classList.contains('abierto')));
  cats.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    cerrar(false);
    window.Tienda?.ver(b.dataset.oferta ? { oferta: true } : { cat: b.dataset.cat });
  });

  btn.addEventListener('click', () => abrir(menu.hidden));
  menu.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-ir]');
    if (b) { cerrar(false); acciones[b.dataset.ir]?.(); } else if (e.target.closest('a')) cerrar(false);
  });
  document.addEventListener('click', (e) => { if (!menu.hidden && !menu.contains(e.target) && !btn.contains(e.target)) cerrar(false); });
  document.addEventListener('keydown', (e) => {
    if (menu.hidden) return;
    if (e.key === 'Escape') { e.stopPropagation(); cerrar(true); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const items = [...menu.querySelectorAll('button, a')].filter((n) => !n.closest('[hidden], [inert]'));
      const i = items.indexOf(document.activeElement);
      items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
      e.preventDefault();
    }
  });
})();
