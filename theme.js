// Light or dark by daylight where the visitor is, unless they pick one.
// Load it in <head>, before the stylesheets, so the first paint is right.
// Modes, saved under "theme": auto (default) | light | dark.
(function () {
  const KEY = 'theme', DAWN = -6;   // civil twilight

  // Where the visitor is, roughly, from the time zone their device is set to (no
  // location permission needed): a few common zones by name, otherwise the
  // clock's offset from UTC as longitude (15° an hour) at a middling latitude,
  // south if summer time falls in January. Close enough for dusk to the hour.
  const ZONES = {
    'Europe/Stockholm': [59.33, 18.07], 'Europe/Oslo': [59.91, 10.75], 'Europe/Copenhagen': [55.68, 12.57],
    'Europe/Helsinki': [60.17, 24.94], 'Europe/London': [51.51, -0.13], 'Europe/Dublin': [53.35, -6.26],
    'Europe/Berlin': [52.52, 13.40], 'Europe/Paris': [48.86, 2.35], 'Europe/Amsterdam': [52.37, 4.90],
    'Europe/Madrid': [40.42, -3.70], 'Europe/Rome': [41.90, 12.50], 'Europe/Warsaw': [52.23, 21.01],
    'America/New_York': [40.71, -74.01], 'America/Chicago': [41.88, -87.63], 'America/Denver': [39.74, -104.99],
    'America/Phoenix': [33.45, -112.07], 'America/Los_Angeles': [37.77, -122.42], 'America/Vancouver': [49.28, -123.12],
    'America/Toronto': [43.65, -79.38], 'America/Sao_Paulo': [-23.55, -46.63], 'Asia/Tokyo': [35.68, 139.69],
    'Asia/Seoul': [37.57, 126.98], 'Asia/Shanghai': [31.23, 121.47], 'Asia/Singapore': [1.35, 103.82],
    'Asia/Kolkata': [19.08, 72.88], 'Asia/Dubai': [25.20, 55.27], 'Australia/Sydney': [-33.87, 151.21],
    'Australia/Melbourne': [-37.81, 144.96], 'Australia/Brisbane': [-27.47, 153.03], 'Pacific/Auckland': [-36.85, 174.76],
  };
  function place() {
    let tz = '';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { /* very old browser */ }
    if (ZONES[tz]) return ZONES[tz];
    const y = new Date().getFullYear();
    const jan = -new Date(y, 0, 1).getTimezoneOffset(), jul = -new Date(y, 6, 1).getTimezoneOffset();
    const south = jan > jul || /^(Australia|Antarctica)\/|^Pacific\/(Auckland|Fiji)|^America\/(Argentina|Santiago|Montevideo|Asuncion|Lima|La_Paz)|^Africa\/(Johannesburg|Maputo|Harare|Windhoek)/.test(tz);
    return [south ? -35 : 45, Math.min(jan, jul) / 60 * 15];
  }
  const [LAT, LON] = place();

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
