/* Shared behaviour for the Creston Store marketing pages. */
const clockFormat = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

export function initStoreChrome() {
  const nav = document.querySelector('.store-nav');
  if (nav) {
    const solid = () => nav.classList.toggle('is-solid', window.scrollY > 8);
    solid();
    window.addEventListener('scroll', solid, { passive: true });
  }

  const clocks = document.querySelectorAll('[data-clock]');
  if (clocks.length) {
    const tick = () => clocks.forEach((c) => (c.textContent = clockFormat.format(new Date()).replace(',', ' ·')));
    tick();
    setInterval(tick, 30_000);
  }

  document.querySelectorAll('[data-year]').forEach((y) => (y.textContent = new Date().getFullYear()));
}
