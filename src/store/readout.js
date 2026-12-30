/* ------------------------------------------------------------------
   The weighbridge readout. Each digit is its own rolling column. Like an
   odometer, only the last place turns freely; a higher place moves only
   while the places below it carry over, so a settled reading always
   shows whole digits. Leading zeros are dimmed, as on a real display.
------------------------------------------------------------------- */
export function createReadout(figure, { int = 3, dec = 3 } = {}) {
  const make = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  figure.textContent = '';
  const step = 10 ** -dec;
  const cols = [];
  const addColumn = (place) => {
    const col = make('span', 'rd');
    const strip = make('span', 'rd__strip');
    for (let i = 0; i <= 10; i++) strip.append(make('span', '', String(i % 10)));
    col.append(strip);
    figure.append(col);
    cols.push({ col, strip, place, unit: 10 ** place });
  };

  for (let p = int - 1; p >= 0; p--) addColumn(p);
  figure.append(make('span', 'rd--dot', '.'));
  for (let p = -1; p >= -dec; p--) addColumn(p);

  // unlit segments behind the digits, as on a real display
  const ghost = make('span', 'rd-ghost');
  ghost.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < int; i++) ghost.append(make('span', 'rd-ghost__cell', '8'));
  ghost.append(make('span', 'rd--dot', '.'));
  for (let i = 0; i < dec; i++) ghost.append(make('span', 'rd-ghost__cell', '8'));
  figure.append(ghost);

  let value = 0;
  const set = (v) => {
    value = Math.max(0, Math.min(v, 10 ** int - step));
    for (const { col, strip, place, unit } of cols) {
      const whole = Math.floor(value / unit + 1e-9);
      let pos = whole % 10;
      const rem = value - whole * unit;
      if (place === -dec) {
        pos += rem / unit;
      } else if (rem > unit - step) {
        pos += (rem - (unit - step)) / step; // carrying over from the place below
      }
      strip.style.transform = `translate3d(0, ${((-pos * 100) / 11).toFixed(4)}%, 0)`; // 11 cells: 0–9 and a wrap-around 0
      col.style.opacity = place > 0 && value < unit ? '0.22' : '1';
    }
  };

  set(Number(figure.dataset?.value) || 0);
  return {
    set,
    get value() {
      return value;
    },
  };
}
