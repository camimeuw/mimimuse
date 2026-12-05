// Contador de visitas: un dígito por casillero (el número sale de data/config.js)
document.querySelector('#visitas').innerHTML = String(VISITAS).padStart(6, '0').split('').map((d) => `<i>${d}</i>`).join('');

// Reloj de la franja de arriba (hora del aparato, como "02 : 50 PM")
const reloj = document.querySelector('#reloj');
function hora() {
  const d = new Date(), h = d.getHours() % 12 || 12, m = String(d.getMinutes()).padStart(2, '0');
  reloj.textContent = `${String(h).padStart(2, '0')} : ${m} ${d.getHours() < 12 ? 'AM' : 'PM'}`;
}
hora(); setInterval(hora, 20000);
