// Light or dark by daylight in Stockholm, unless the visitor picks one.
// Load it in <head>, before the stylesheets, so the first paint is right.
// Modes, saved under "theme": auto (default) | light | dark.
(function () {
  const KEY = 'theme', LAT = 59.33, LON = 18.07, DAWN = -6;   // civil twilight

  // The sun's altitude in degrees (low-precision formulas, good to a minute or two).
  function sunAltitude(date) {
    const rad = Math.PI / 180, d = date.getTime() / 86400000 - 10957.5;
    const g = rad * (357.529 + 0.98560028 * d), q = 280.459 + 0.98564736 * d;
    const L = rad * (q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g));
    const e = rad * (23.439 - 0.00000036 * d);
    const dec = Math.asin(Math.sin(e) * Math.sin(L)), ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
    const ha = rad * ((18.697374558 + 24.06570982441908 * d) * 15 + LON) - ra;
    return Math.asin(Math.sin(LAT * rad) * Math.sin(dec) + Math.cos(LAT * rad) * Math.cos(dec) * Math.cos(ha)) / rad;
  }
  const daylight = (date = new Date()) => sunAltitude(date) > DAWN;

  let mode = 'auto';
  try { const v = localStorage.getItem(KEY); if (v === 'light' || v === 'dark' || v === 'auto') mode = v; } catch (e) { /* private window */ }
  const resolve = () => (mode === 'auto' ? (daylight() ? 'light' : 'dark') : mode);
  const apply = () => {
    const root = document.documentElement, t = resolve();
    root.dataset.theme = t; root.dataset.themeMode = mode;
    // Phones tint the address bar with this; keep it the colour of the paper.
    const bar = document.querySelector('meta[name="theme-color"]');
    if (bar) bar.content = t === 'light' ? '#F4EFE3' : '#151C15';
  };
  apply();

  window.theme = {
    get mode() { return mode; },
    daylight, resolve,
    // Every click flips what you see. When the flip lands on what daylight would show
    // anyway, that's Auto again, so no click is ever a visible no-op.
    cycle() {
      const now = daylight() ? 'light' : 'dark', next = resolve() === 'light' ? 'dark' : 'light';
      mode = next === now ? 'auto' : next;
      try { localStorage.setItem(KEY, mode); } catch (e) { /* still applied */ }
      apply();
      return mode;
    },
  };
  // Auto crosses dawn or dusk while the page is open, or the tab comes back later.
  const check = () => { if (mode === 'auto') apply(); };
  setInterval(check, 5 * 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
})();
