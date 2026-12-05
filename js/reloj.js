
// Reloj de la franja de arriba: siempre hora de Perú (Lima, UTC-5, sin horario de verano), como "02 : 50 PM"
const reloj = document.querySelector('#reloj');
const formato = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Lima', hour: '2-digit', minute: '2-digit', hour12: true });
function hora() {
  const p = Object.fromEntries(formato.formatToParts(new Date()).map((x) => [x.type, x.value]));
  reloj.textContent = `${p.hour} : ${p.minute} ${p.dayPeriod.toUpperCase()}`;
}
hora(); setInterval(hora, 20000);
