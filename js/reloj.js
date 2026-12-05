
// Reloj de la franja de arriba (hora del aparato, como "02 : 50 PM")
const reloj = document.querySelector('#reloj');
function hora() {
  const d = new Date(), h = d.getHours() % 12 || 12, m = String(d.getMinutes()).padStart(2, '0');
  reloj.textContent = `${String(h).padStart(2, '0')} : ${m} ${d.getHours() < 12 ? 'AM' : 'PM'}`;
}
hora(); setInterval(hora, 20000);
