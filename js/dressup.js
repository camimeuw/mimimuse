const dressup = document.querySelector('.dressup');
const fotos = [...dressup.querySelectorAll('.look')];
const closet = dressup.querySelector('.closet');
const anuncio = dressup.querySelector('#anuncio');
let actual = 0;
let productos = [];   // el producto de cada cuadro del look que se ve (o undefined si todavía no está)

function pintarCloset() {
  const piezas = LOOKS[actual] || [];
  productos = piezas.map(({ producto }) => producto && window.Tienda?.todos().find((p) => sinTildes(p.nombre) === sinTildes(producto)));
  closet.replaceChildren(...piezas.map(({ cuadro }, i) => {
    const p = productos[i], fila = document.createElement('div');
    fila.className = 'pieza-wrap';
    fila.innerHTML = `<button class="pieza" type="button" data-i="${i}" ${p ? `aria-label="Ver ${esc(p.nombre)}"` : 'disabled aria-label="Todavía sin producto"'}><span class="mini-prenda"></span></button><span class="pieza-et" aria-hidden="true">${esc(cuadro)}</span>`;
    const foto = p && (p.thumbs[0] || p.imgs[0]);
    if (foto) DB.fotoSrc(foto).then((src) => { fila.querySelector('.mini-prenda').style.backgroundImage = `url("${src}")`; }).catch(() => {});
    return fila;
  }));
}

dressup.addEventListener('click', (e) => {
  const paso = e.target.closest('[data-paso]');
  if (paso) {
    actual = (actual + +paso.dataset.paso + fotos.length) % fotos.length;
    fotos.forEach((f, i) => f.classList.toggle('activo', i === actual));
    anuncio.textContent = `Look ${actual + 1} de ${fotos.length}`;
    pintarCloset();
    return;
  }
  const pieza = e.target.closest('.pieza');
  if (pieza && productos[+pieza.dataset.i]) Tienda.abrir(productos[+pieza.dataset.i].id);
});
document.addEventListener('tienda:lista', pintarCloset);
pintarCloset();
