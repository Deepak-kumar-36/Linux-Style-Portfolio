import { ui } from '../desktop/icons';
/** The lock screen as it appears on the laptop display in the 3D room.
 *  A page that is tilted in 3D by CSS cannot draw text reliably (glyphs break up and flicker while the camera moves), so in the room the lock screen is
 *  painted onto the display's canvas texture, the same way the boot log is. Once you enter, the real page lock screen (src/desktop/lock.ts) takes over
 *  full-window. Keep the sizes here in step with lock.css and the .lock rules in tty.css. */
export interface LockInfo { name: string; photo: string }


const loadImg = (src: string, done: () => void): HTMLImageElement | null => {
  if (!src) return null; const i = new Image(); i.decoding = 'async'; i.onload = done; i.onerror = () => { i.dataset.bad = '1'; }; i.src = src; return i;
};

export class LockCanvas {
  private wallSrc = ''; private wall: HTMLImageElement | null = null; private photo: HTMLImageElement | null = null;
  private tray: (HTMLImageElement | null)[];
  constructor(private g: CanvasRenderingContext2D, private tex: { needsUpdate: boolean }, private info: LockInfo, private lock: HTMLElement) {
    this.photo = loadImg(info.photo, () => this.redraw());
    this.tray = ['wifi', 'volume', 'battery'].map((n) => {
      const svg = ui(n, 64); svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      return loadImg('data:image/svg+xml,' + encodeURIComponent(new XMLSerializer().serializeToString(svg).replace(/currentColor/g, '#fff')), () => this.redraw());
    });
    void Promise.all([400, 700].map((w) => document.fonts.load(`${w} 16px "JetBrains Mono"`))).then(() => this.redraw());
  }
  private last = '';
  private redraw() { if (this.last) this.draw(this.last); }

  /** Paint the lock screen. `wallCss` is the wallpaper's CSS `background-image` value (url("…")). */
  draw(wallCss: string) {
    this.last = wallCss;
    const m = /url\(\s*["']?(.*?)["']?\s*\)/.exec(wallCss || ''), src = m ? m[1] : '';
    if (src !== this.wallSrc) { this.wallSrc = src; this.wall = loadImg(src, () => this.redraw()); }
    const g = this.g, cw = g.canvas.width, ch = g.canvas.height;
    const H = parseFloat((this.lock.parentElement as HTMLElement).style.height) || 720, k = ch / H, W = cw / k;
    const css = getComputedStyle(this.lock), v = (n: string, d: string) => css.getPropertyValue(n).trim() || d;
    const accent = v('--accent', '#c3f542'), dim = v('--dim', '#8a8f98'), mono = v('--mono', '"JetBrains Mono", monospace');
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0b0d11'; g.fillRect(0, 0, cw, ch);
    const w = this.wall;
    if (w && w.complete && w.naturalWidth && !w.dataset.bad) {   // background-size: cover
      const s = Math.max(cw / w.naturalWidth, ch / w.naturalHeight), dw = w.naturalWidth * s, dh = w.naturalHeight * s; g.drawImage(w, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
    }
    g.fillStyle = 'rgba(0,0,0,.42)'; g.fillRect(0, 0, cw, ch);
    g.setTransform(k, 0, 0, k, 0, 0); g.textBaseline = 'middle';
    const top = (H - 346) / 2, cx = W / 2;   // 346: height of the page's centred column
    const text = (t: string, x: number, y: number, size: number, weight: number, colour: string, spacing = 0) => {
      g.font = `${weight} ${size}px ${mono}`; g.fillStyle = colour; g.letterSpacing = `${spacing}px`; g.fillText(t, x, y);
    };
    /** Two differently styled runs, centred together. */
    const pair = (lead: string, leadColour: string, rest: string, restColour: string, weight: number, y: number, size: number) => {
      g.textAlign = 'left'; g.letterSpacing = '0px';
      g.font = `400 ${size}px ${mono}`; const a = g.measureText(lead).width;
      g.font = `${weight} ${size}px ${mono}`; const x = cx - (a + g.measureText(rest).width) / 2;
      text(lead, x, y, size, 400, leadColour); text(rest, x + a, y, size, weight, restColour);
    };
    this.tray.forEach((i, n) => { if (i && i.complete && i.naturalWidth) g.drawImage(i, W - 18 - 16 - (2 - n) * 30, 9, 16, 16); });
    const d = new Date();
    const time = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).replace(/\s?[AaPp]\.?[Mm]\.?$/, '');
    g.textAlign = 'center';
    text(time, cx, top + 52, 96, 700, '#fff', -4.8);
    text(d.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' }).toLowerCase(), cx, top + 114, 15, 400, accent, 0.6);
    // square avatar with its offset shadow
    const x = cx - 46, y = top + 168;
    g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(x + 6, y + 6, 92, 92);
    g.fillStyle = '#0b0f0e'; g.fillRect(x, y, 92, 92);
    const p = this.photo;
    if (p && p.complete && p.naturalWidth && !p.dataset.bad) {
      g.save(); g.beginPath(); g.rect(x, y, 92, 92); g.clip();
      const s = Math.max(92 / p.naturalWidth, 92 / p.naturalHeight), dw = p.naturalWidth * s, dh = p.naturalHeight * s; g.drawImage(p, cx - dw / 2, y + 46 - dh / 2, dw, dh); g.restore();
    } else {
      text(this.info.name.split(/\s+/).filter(Boolean).slice(0, 2).map((c) => c[0]).join('').toUpperCase() || '?', cx, y + 46, 34, 600, accent, 0.7);
    }
    g.lineWidth = 1; g.strokeStyle = accent; g.strokeRect(x + 0.5, y + 0.5, 91, 91);
    pair('login: ', dim, this.info.name.toLowerCase(), '#fff', 700, top + 289, 16);
    pair('> ', accent, 'Click the screen to start', dim, 400, top + 338, 13);
    g.restore(); this.tex.needsUpdate = true;
  }
}
