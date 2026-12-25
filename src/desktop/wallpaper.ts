/** Generative wallpapers (original, nothing copyrighted) and accent-colour extraction from their pixels. */
export interface Wallpaper { id: string; name: string; /** Fixed UI accent; when absent it is picked from the wallpaper's pixels. */ accent?: string; /** appearance that suits the picture; applied when it is chosen (dark if unset) */ theme?: 'light' | 'dark'; base: [string, string]; blobs: [number, number, number, string, number][]; grid?: boolean; scene?: 'aurora' | 'dunes' | 'arch' | 'topo'; /** a visitor-supplied image (see public/wallpapers/wallpapers.json) */ image?: string }

// blobs: [x, y, radius (fraction of width), colour, alpha]
export const WALLPAPERS: Wallpaper[] = [
  // built in, so the default is right from the first paint: wallpapers.json loads a moment later
  { id: 'img-nord', name: 'Nord Window', accent: '#88c0d0', theme: 'dark', base: ['#2e3440', '#2e3440'], blobs: [], image: 'nord.jpg' },
  { id: 'topo', name: 'Topo', accent: '#c3f542', base: ['#06080a', '#0a0f0c'], blobs: [], scene: 'topo' },
  { id: 'arch', name: 'Arch Blue', accent: '#1793d1', base: ['#07090d', '#0c1a27'], blobs: [], scene: 'arch' },
  { id: 'aubergine', name: 'Aubergine', accent: '#e95420', base: ['#2c001e', '#4a1239'], blobs: [[0.2, 0.15, 0.6, '#77216f', 0.42], [0.88, 0.95, 0.55, '#e95420', 0.34], [0.55, 0.5, 0.4, '#5e2750', 0.3]] },
  { id: 'ember', name: 'Ember', base: ['#110c0b', '#1c1010'], blobs: [[0.2, 0.3, 0.5, '#d9603b', 0.3], [0.85, 0.9, 0.5, '#8a2a1a', 0.3], [0.6, 0.15, 0.25, '#f0a25c', 0.14]] },
  { id: 'tide', name: 'Tide', base: ['#0a1014', '#0d1a20'], blobs: [[0.8, 0.75, 0.55, '#3bb4c9', 0.26], [0.1, 0.2, 0.45, '#1f6f86', 0.3], [0.5, 0.45, 0.25, '#7be0ea', 0.1]] },
  { id: 'moss', name: 'Moss', base: ['#0b100c', '#111a12'], blobs: [[0.25, 0.7, 0.55, '#6fbf73', 0.24], [0.85, 0.2, 0.45, '#3e7a4a', 0.3], [0.55, 0.5, 0.2, '#b4e0a0', 0.08]] },
  { id: 'aurora', name: 'Aurora', base: ['#070b1a', '#0d1330'], blobs: [[0.5, 0.05, 0.6, '#3b4fd6', 0.18]], scene: 'aurora' },
  { id: 'dunes', name: 'Dunes', base: ['#2a1346', '#f28a5a'], blobs: [], scene: 'dunes' },
  { id: 'graphite', name: 'Graphite', base: ['#0d0e10', '#14161a'], blobs: [[0.7, 0.3, 0.5, '#7f93b5', 0.18], [0.2, 0.8, 0.4, '#4a5568', 0.22]], grid: true },
];
export const DEFAULT_WALLPAPER = 'img-nord';
export const wallpaperById = (id: string) => WALLPAPERS.find((w) => w.id === id) ?? WALLPAPERS.find((w) => w.id === DEFAULT_WALLPAPER)!;

export const FALLBACK_ACCENT = '#1793d1';

/** Paint a wallpaper. Flat and matte: soft gradients only, no noise. */
export function drawWallpaper(ctx: CanvasRenderingContext2D, wp: Wallpaper, w: number, h: number) {
  if (wp.scene === 'aurora') return drawAurora(ctx, wp, w, h);
  if (wp.scene === 'dunes') return drawDunes(ctx, w, h);
  if (wp.scene === 'arch') return drawArch(ctx, wp, w, h);
  if (wp.scene === 'topo') return drawTopo(ctx, wp, w, h);
  const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, wp.base[0]); g.addColorStop(1, wp.base[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  for (const [x, y, r, col, a] of wp.blobs) {
    const rg = ctx.createRadialGradient(x * w, y * h, 0, x * w, y * h, r * w);
    rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = a * 2.2; ctx.fillStyle = rg; ctx.fillRect(0, 0, w, h);
  }
  ctx.globalAlpha = 1;
  if (wp.grid) { ctx.strokeStyle = 'rgba(255,255,255,0.035)'; ctx.lineWidth = 1; const s = Math.round(w / 32); for (let x = 0; x < w; x += s) { ctx.beginPath(); ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, h); ctx.stroke(); } for (let y = 0; y < h; y += s) { ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(w, y + 0.5); ctx.stroke(); } }
}

export function hslToHex(h: number, s: number, l: number): string {
  const a = s * Math.min(l, 1 - l), f = (n: number) => { const k = (n + h / 30) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return '#' + [f(0), f(8), f(4)].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
}

/** Pick the dominant saturated hue in RGBA pixel data, then normalise it to a readable UI accent. */
export function accentFromPixels(data: ArrayLike<number>): string {
  const BINS = 24, weight = new Array(BINS).fill(0), hueSum = new Array(BINS).fill(0);
  for (let i = 0; i + 3 < data.length; i += 4) {
    const r = data[i] / 255, g = data[i + 1] / 255, b = data[i + 2] / 255, a = data[i + 3] / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    if (a < 0.5 || d < 0.04) continue;
    const s = d / (1 - Math.abs(2 * l - 1) || 1);
    if (s < 0.25 || l < 0.1 || l > 0.92) continue;
    const hue = ((mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 + 360) % 360;
    const w = s * Math.min(l, 1 - l), bin = Math.floor(hue / (360 / BINS)) % BINS;
    weight[bin] += w; hueSum[bin] += hue * w;
  }
  let best = 0; for (let i = 1; i < BINS; i++) if (weight[i] > weight[best]) best = i;
  return weight[best] <= 0 ? FALLBACK_ACCENT : hslToHex(hueSum[best] / weight[best], 0.68, 0.68);
}

export interface Rendered { url: string; accent: string }
const cache = new Map<string, Rendered>(), custom = new Map<string, Rendered>();
/** Render a wallpaper to a data URL and extract its accent. Browser only; cached. */
export function renderWallpaper(id: string, w = 960, h = 540): Rendered {
  const own = custom.get(id); if (own) return own;   // a visitor image was rendered once at load
  const picked = wallpaperById(id);
  // a picture that has not been processed yet: show the file itself (absolute, because the lock screen reads it from a stylesheet)
  if (picked.image) return custom.get(picked.id) ?? { url: new URL('wallpapers/' + picked.image, document.baseURI).href, accent: picked.accent ?? FALLBACK_ACCENT };
  const key = `${id}:${w}`; const hit = cache.get(key); if (hit) return hit;
  const wp = wallpaperById(id), c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d')!; drawWallpaper(ctx, wp, w, h);
  const small = document.createElement('canvas'); small.width = 64; small.height = 36; const sctx = small.getContext('2d')!; sctx.drawImage(c, 0, 0, 64, 36);
  const out = { url: c.toDataURL('image/jpeg', 0.9), accent: wp.accent ?? accentFromPixels(sctx.getImageData(0, 0, 64, 36).data) };
  cache.set(key, out); return out;
}

/** Deterministic pseudo-random numbers so a wallpaper looks the same every time. */
function rng(seed: number) { let t = seed >>> 0; return () => { t = (t + 0x6d2b79f5) >>> 0; let x = Math.imul(t ^ (t >>> 15), 1 | t); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }

/** Night sky with a few stars and three soft ribbons of green, teal and violet light. */
function drawAurora(ctx: CanvasRenderingContext2D, wp: Wallpaper, w: number, h: number) {
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, wp.base[0]); g.addColorStop(1, wp.base[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  const r = rng(7); ctx.fillStyle = '#fff';
  for (let i = 0; i < 90; i++) { ctx.globalAlpha = 0.15 + r() * 0.55; const s = r() < 0.12 ? 1.6 : 0.9; ctx.fillRect(r() * w, r() * h * 0.7, s, s); }
  const ribbon = (y0: number, amp: number, phase: number, col: string, a: number, thick: number) => {
    for (let x = 0; x < w; x += 1) {
      const y = h * y0 + Math.sin(x / w * 5.2 + phase) * h * amp + Math.sin(x / w * 11 + phase * 2) * h * amp * 0.35, len = h * thick * (0.75 + 0.25 * Math.sin(x / w * 7 + phase));
      const lg = ctx.createLinearGradient(0, y - len, 0, y + len * 0.25); lg.addColorStop(0, 'rgba(0,0,0,0)'); lg.addColorStop(0.7, col); lg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = a; ctx.fillStyle = lg; ctx.fillRect(x, y - len, 1, len * 1.25);   // 1px columns that never overlap: no stripes
    }
  };
  ribbon(0.5, 0.07, 0.4, '#3ee6a8', 0.34, 0.28); ribbon(0.46, 0.06, 2.1, '#35b6e8', 0.26, 0.24); ribbon(0.58, 0.05, 4.0, '#9a6bff', 0.22, 0.22);
  ctx.globalAlpha = 1;
  const hill = ctx.createLinearGradient(0, h * 0.82, 0, h); hill.addColorStop(0, '#05070f'); hill.addColorStop(1, '#02030a'); ctx.fillStyle = hill;
  ctx.beginPath(); ctx.moveTo(0, h);
  for (let x = 0; x <= w; x += w / 60) ctx.lineTo(x, h * 0.86 + Math.sin(x / w * 3.4 + 1) * h * 0.035 + Math.sin(x / w * 8) * h * 0.012);
  ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
}

/** A low sun over layered dunes, from warm orange at the horizon to deep purple. */
function drawDunes(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.7); sky.addColorStop(0, '#1d1140'); sky.addColorStop(0.55, '#7a2f7a'); sky.addColorStop(1, '#ff9a62'); ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  const sun = ctx.createRadialGradient(w * 0.68, h * 0.58, 0, w * 0.68, h * 0.58, h * 0.34); sun.addColorStop(0, 'rgba(255,236,190,1)'); sun.addColorStop(0.25, 'rgba(255,190,120,.8)'); sun.addColorStop(1, 'rgba(255,140,90,0)'); ctx.fillStyle = sun; ctx.fillRect(0, 0, w, h);
  const layers: [number, number, number, string, string][] = [[0.62, 0.05, 0.4, '#b3476a', '#80305f'], [0.7, 0.06, 1.7, '#7d2c62', '#53214f'], [0.79, 0.07, 3.1, '#43194a', '#2a1138'], [0.89, 0.06, 4.6, '#1d0c2b', '#12071d']];
  for (const [y0, amp, ph, c1, c2] of layers) {
    const lg = ctx.createLinearGradient(0, h * y0 - h * amp, 0, h); lg.addColorStop(0, c1); lg.addColorStop(1, c2); ctx.fillStyle = lg;
    ctx.beginPath(); ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += w / 80) ctx.lineTo(x, h * y0 + Math.sin(x / w * 3.1 + ph) * h * amp + Math.sin(x / w * 7.3 + ph * 1.7) * h * amp * 0.28);
    ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
  }
}

/** Minimal Arch-blue wallpaper (original artwork, no logo): deep navy with a cool glow, fine concentric rings and a faint diagonal grid. */
function drawArch(ctx: CanvasRenderingContext2D, wp: Wallpaper, w: number, h: number) {
  const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, wp.base[0]); g.addColorStop(1, wp.base[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  const glow = (x: number, y: number, r: number, col: string, a: number) => { const rg = ctx.createRadialGradient(x * w, y * h, 0, x * w, y * h, r * w); rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = a; ctx.fillStyle = rg; ctx.fillRect(0, 0, w, h); };
  glow(0.78, 0.82, 0.62, '#1793d1', 0.5); glow(0.12, 0.12, 0.5, '#0f4c75', 0.4); ctx.globalAlpha = 1;
  ctx.save(); ctx.strokeStyle = 'rgba(120,190,255,0.05)'; ctx.lineWidth = 1;
  for (let i = -h; i < w; i += Math.round(w / 40)) { ctx.beginPath(); ctx.moveTo(i, h); ctx.lineTo(i + h, 0); ctx.stroke(); }
  ctx.restore();
  ctx.strokeStyle = 'rgba(23,147,209,0.16)'; ctx.lineWidth = Math.max(1, w / 900);
  for (let i = 1; i <= 9; i++) { ctx.globalAlpha = 1 - i * 0.08; ctx.beginPath(); ctx.arc(w * 0.78, h * 0.82, i * w * 0.06, 0, Math.PI * 2); ctx.stroke(); }
  ctx.globalAlpha = 1;
}

const COVER_W = 1280, COVER_H = 720, SAFE_FILE = /^[\w.\- ()]+\.(jpe?g|png|webp|avif)$/i;
/** Add the visitor's own wallpapers listed in public/wallpapers/wallpapers.json: [{ "id", "name", "file", "accent"?, "default"? }]. Resolves to the id to make
 *  the default, if one entry is marked. Silent when the file is absent. */
export async function loadCustomWallpapers(base: string, f: typeof fetch = fetch): Promise<string | null> {
  let list: unknown; try { const r = await f(base + 'wallpapers.json', { cache: 'no-cache' }); if (!r.ok) return null; list = await r.json(); } catch { return null; }
  if (!Array.isArray(list)) return null;
  let def: string | null = null;
  for (const x of list.slice(0, 12) as Record<string, unknown>[]) {
    if (!x || typeof x.file !== 'string' || !SAFE_FILE.test(x.file)) continue;
    const id = 'img-' + String(x.id ?? x.file).replace(/[^\w-]/g, '').slice(0, 24); const builtIn = WALLPAPERS.find((w) => w.id === id); if (!id || (builtIn && !builtIn.image)) continue;
    try {
      const img = new Image(); img.decoding = 'async'; img.src = base + encodeURIComponent(x.file); await img.decode();
      const c = document.createElement('canvas'); c.width = COVER_W; c.height = COVER_H; const ctx = c.getContext('2d')!;
      const k = Math.max(COVER_W / img.naturalWidth, COVER_H / img.naturalHeight); ctx.drawImage(img, (COVER_W - img.naturalWidth * k) / 2, (COVER_H - img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k);
      const small = document.createElement('canvas'); small.width = 64; small.height = 36; const sc = small.getContext('2d')!; sc.drawImage(c, 0, 0, 64, 36);
      const accent = typeof x.accent === 'string' && /^#[0-9a-f]{6}$/i.test(x.accent) ? x.accent : accentFromPixels(sc.getImageData(0, 0, 64, 36).data);
      custom.set(id, { url: c.toDataURL('image/jpeg', 0.92), accent });
      if (!builtIn) WALLPAPERS.unshift({ id, name: typeof x.name === 'string' ? x.name.slice(0, 30) : 'My wallpaper', accent, theme: x.theme === 'light' ? 'light' : 'dark', base: ['#000', '#000'], blobs: [], image: x.file });
      if (x.default === true && !def) def = id;
    } catch { /* unreadable image: skip it */ }
  }
  return def;
}

/** Topographic contour lines around two summits, a dot grid and survey marks: the desktop's signature wallpaper. */
function drawTopo(ctx: CanvasRenderingContext2D, wp: Wallpaper, w: number, h: number) {
  const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, wp.base[0]); g.addColorStop(1, wp.base[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  const ac = wp.accent ?? '#c3f542', u = w / 1000;
  ctx.fillStyle = ac; ctx.globalAlpha = 0.07; for (let x = 20 * u; x < w; x += 40 * u) for (let y = 20 * u; y < h; y += 40 * u) ctx.fillRect(x, y, 1.5 * u, 1.5 * u);
  const peaks: [number, number, number, number][] = [[0.72, 0.42, 34, 0.9], [0.18, 0.82, 26, 1.7]];
  for (const [cx, cy, rings, ph] of peaks) {
    for (let k = 1; k <= rings; k++) {
      ctx.beginPath();
      for (let i = 0; i <= 120; i++) {
        const a = (i / 120) * Math.PI * 2, wob = 1 + 0.16 * Math.sin(a * 3 + ph + k * 0.07) + 0.09 * Math.sin(a * 5 - ph * 2 + k * 0.05) + 0.04 * Math.sin(a * 9 + k * 0.11);
        const r = k * 15 * u * wob, x = cx * w + Math.cos(a) * r * 1.35, y = cy * h + Math.sin(a) * r * 0.82;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.closePath(); ctx.strokeStyle = ac; ctx.globalAlpha = (k % 5 === 0 ? 0.42 : 0.15) * (1 - k / (rings * 1.25)); ctx.lineWidth = (k % 5 === 0 ? 1.5 : 0.8) * u; ctx.stroke();
    }
  }
  ctx.globalAlpha = 0.5; ctx.fillStyle = ac; ctx.font = `${Math.round(11 * u)}px ui-monospace, Menlo, Consolas, monospace`;
  ctx.fillText('30.7333\u00b0N  76.7794\u00b0E', 84 * u, h - 26 * u); ctx.globalAlpha = 0.28; ctx.fillText('// workstation', 84 * u, h - 44 * u);
  for (const [x, y] of [[0.5, 0.5], [0.72, 0.42], [0.18, 0.82]]) { ctx.globalAlpha = 0.5; ctx.fillRect(x * w - 6 * u, y * h, 12 * u, 1); ctx.fillRect(x * w, y * h - 6 * u, 1, 12 * u); }
  ctx.globalAlpha = 1;
}
