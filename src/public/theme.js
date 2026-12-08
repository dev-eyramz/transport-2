/* Appearance preferences — loaded early (in <head>) so there is no flash.
   Every option maps to a CSS token on <html>; see ui.css section 1. */
(() => {
  const KEY = 'transport-prefs-v2', LEGACY = 'transport-theme-mode';
  const DEFAULTS = { mode: 'system', accent: '#0b7f8c', font: 'modern', size: 100, density: 'comfortable', shape: 'soft', width: 'wide', rows: 10, contrast: 'normal' };
  const CHOICES = {
    mode: ['system', 'light', 'dark'], font: ['modern', 'system', 'humanist', 'rounded', 'serif', 'readable', 'mono'],
    density: ['compact', 'comfortable', 'spacious'], shape: ['square', 'soft', 'round', 'pill'],
    width: ['focused', 'wide', 'full'], contrast: ['normal', 'high'], rows: [5, 10, 25, 50, 100]
  };
  const PALETTE = [['Teal', '#0b7f8c'], ['Blue', '#2563eb'], ['Indigo', '#4f46e5'], ['Violet', '#7c3aed'], ['Rose', '#e11d48'], ['Orange', '#c2410c'], ['Green', '#15803d'], ['Slate', '#475569']];

  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const validHex = v => /^#[0-9a-f]{6}$/i.test(String(v || ''));
  const sanitize = raw => {
    const p = { ...DEFAULTS }, r = raw && typeof raw === 'object' ? raw : {};
    for (const k of ['mode', 'font', 'density', 'shape', 'width', 'contrast']) if (CHOICES[k].includes(r[k])) p[k] = r[k];
    if (validHex(r.accent)) p.accent = r.accent.toLowerCase();
    const size = Number(r.size); if (Number.isFinite(size)) p.size = clamp(Math.round(size), 80, 140);
    const rows = Number(r.rows); if (CHOICES.rows.includes(rows)) p.rows = rows;
    return p;
  };
  const read = () => {
    try {
      const stored = localStorage.getItem(KEY);
      if (stored) return sanitize(JSON.parse(stored));
      const legacy = localStorage.getItem(LEGACY);
      return sanitize({ mode: legacy });
    } catch { return { ...DEFAULTS }; }
  };
  const hexToHsl = hex => {
    const n = parseInt(hex.slice(1), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
    let h = 0, s = 0;
    if (d) {
      s = d / (1 - Math.abs(2 * l - 1));
      h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h = Math.round((h * 60 + 360) % 360);
    }
    return { h, s: Math.round(s * 100), l: Math.round(l * 100) };
  };

  let prefs = read();
  const media = matchMedia('(prefers-color-scheme: dark)');
  const scheme = p => p.mode === 'dark' || (p.mode === 'system' && media.matches) ? 'dark' : 'light';

  const apply = (next = prefs) => {
    prefs = sanitize(next);
    const el = document.documentElement, { h, s, l } = hexToHsl(prefs.accent);
    // keep text on the accent readable: clamp lightness per scheme, desaturate greys
    el.style.setProperty('--ah', h);
    el.style.setProperty('--as', Math.max(s, 8) + '%');
    el.style.setProperty('--al', clamp(l, 26, 42) + '%');
    el.style.setProperty('--al-d', clamp(l + 14, 56, 72) + '%');
    el.style.setProperty('--text-scale', (prefs.size / 100).toFixed(3));
    const d = el.dataset;
    d.mode = prefs.mode; d.theme = prefs.mode; d.scheme = scheme(prefs); d.font = prefs.font; d.density = prefs.density;
    d.shape = prefs.shape; d.width = prefs.width; d.contrast = prefs.contrast;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', d.scheme === 'dark' ? '#0d1416' : '#f2f6f7');
    document.querySelectorAll('#theme-mode').forEach(select => { if (select.value !== prefs.mode) select.value = prefs.mode; });
    window.dispatchEvent(new CustomEvent('prefs-changed', { detail: { ...prefs } }));
    return prefs;
  };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch { /* storage unavailable: preference lasts for this page only */ } };
  const set = (patch, persist = true) => { apply({ ...prefs, ...patch }); if (persist) save(); return prefs; };
  const reset = () => { try { localStorage.removeItem(KEY); } catch { } return apply(DEFAULTS); };

  window.TransportPrefs = { DEFAULTS, CHOICES, PALETTE, get: () => ({ ...prefs }), set, reset, apply };
  // backwards-compatible theme API used by older code
  window.TransportTheme = { getMode: () => prefs.mode, setMode: mode => set({ mode }).mode };
  apply(prefs);
  media.addEventListener?.('change', () => { if (prefs.mode === 'system') apply(prefs); });
  window.addEventListener('storage', e => { if (e.key === KEY) apply(read()); });
  document.addEventListener('change', e => { if (e.target?.matches?.('#theme-mode')) set({ mode: e.target.value }); });
})();
