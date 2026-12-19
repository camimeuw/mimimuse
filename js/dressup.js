const dressup = document.querySelector('.dressup');
const looks = [...dressup.querySelectorAll('.look')];
const anuncio = dressup.querySelector('#anuncio');
let actual = 0;

dressup.addEventListener('click', (e) => {
  const b = e.target.closest('[data-paso]');
  if (!b) return;
  actual = (actual + +b.dataset.paso + looks.length) % looks.length;
  looks.forEach((l, i) => l.classList.toggle('activo', i === actual));
  anuncio.textContent = `Look ${actual + 1} de ${looks.length}`;
});
