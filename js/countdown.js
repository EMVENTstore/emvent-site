/* DROP DATE — modifiez ici */
const DROP_DATE = new Date('2026-07-04T20:00:00+02:00');

function pad(n) { return String(n).padStart(2, '0'); }

function updateCountdown() {
  const now  = new Date();
  const diff = DROP_DATE - now;

  if (diff <= 0) {
    document.getElementById('cd-days')?.parentElement.parentElement.parentElement
      .replaceWith(Object.assign(document.createElement('p'), {
        className: 'countdown-label',
        textContent: 'DISPONIBLE MAINTENANT'
      }));
    return;
  }

  const days  = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const mins  = Math.floor((diff % 3600000)  / 60000);
  const secs  = Math.floor((diff % 60000)    / 1000);

  const set = (id, val) => {
    const el = document.getElementById(id);
    if (el && el.textContent !== val) el.textContent = val;
  };

  set('cd-days',  pad(days));
  set('cd-hours', pad(hours));
  set('cd-mins',  pad(mins));
  set('cd-secs',  pad(secs));
}

document.addEventListener('DOMContentLoaded', () => {
  updateCountdown();
  setInterval(updateCountdown, 1000);
});
