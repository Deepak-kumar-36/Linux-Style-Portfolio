import { MODES, play, type Mode } from './ghgames';
import ghJson from '../content/github.json';

export interface GhDay { date: string; count: number; level: number }
export interface GhData { user: string; fetchedAt: string | null; total: number; days: GhDay[] }
export const GITHUB: GhData = ghJson as GhData;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const parse = (d: string) => { const [y, m, dd] = d.split('-').map(Number); return new Date(Date.UTC(y, m - 1, dd)); };

/** Lay days out in week columns (Sunday on top). Missing leading cells are null. Month labels sit on the first week that starts a month. */
export function buildWeeks(days: GhDay[]): { weeks: (GhDay | null)[][]; months: { week: number; label: string }[] } {
  const weeks: (GhDay | null)[][] = [], months: { week: number; label: string }[] = []; let last = -1;
  for (const d of days) {
    const dow = parse(d.date).getUTCDay();
    if (!weeks.length || dow === 0) weeks.push(new Array(7).fill(null));
    const col = weeks.length - 1; weeks[col][dow] = d;
    const m = parse(d.date).getUTCMonth();
    if (m !== last && (dow === 0 || col === 0)) { if (last !== -1 || col === 0) months.push({ week: col, label: MONTHS[m] }); last = m; }
  }
  return { weeks, months };
}

export const tipText = (d: GhDay) => `${d.count === 0 ? 'No' : d.count} contribution${d.count === 1 ? '' : 's'} on ${MONTHS[parse(d.date).getUTCMonth()]} ${parse(d.date).getUTCDate()}, ${parse(d.date).getUTCFullYear()}`;

/** Longest run of days with at least one contribution, and the run that ends on the last day. */
export function streaks(days: GhDay[]): { longest: number; current: number } {
  let longest = 0, run = 0; for (const d of days) { run = d.count > 0 ? run + 1 : 0; longest = Math.max(longest, run); }
  let current = 0; for (let i = days.length - 1; i >= 0; i--) { if (days[i].count > 0) current++; else if (i === days.length - 1) continue; else break; }
  return { longest, current };
}

const el = (tag: string, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

/** Public, token-free, CORS-enabled mirror of GitHub's contribution calendar. */
export const LIVE_URL = (user: string) => `https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(user)}?y=last`;
const CACHE_KEY = 'gh-heatmap-v1', CACHE_MS = 6 * 3600 * 1000;

/** Validate the live API's JSON. Returns null for anything that is not a usable calendar. */
export function parseLive(user: string, json: unknown, now = new Date()): GhData | null {
  const list = (json as { contributions?: unknown })?.contributions;
  if (!Array.isArray(list)) return null;
  const days: GhDay[] = [];
  for (const x of list) {
    const d = x as Partial<GhDay>;
    if (typeof d.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d.date) || typeof d.count !== 'number' || !(d.count >= 0)) continue;
    days.push({ date: d.date, count: Math.floor(d.count), level: Math.max(0, Math.min(4, Math.floor(Number(d.level) || 0))) });
  }
  if (days.length < 28) return null;
  days.sort((a, b) => a.date.localeCompare(b.date));
  return { user, fetchedAt: now.toISOString(), total: days.reduce((s, d) => s + d.count, 0), days };
}

/** Fetch the latest calendar (cached 6 h in localStorage). Resolves null on any failure so callers keep the snapshot. */
export async function loadLive(user: string, f: typeof fetch = fetch): Promise<GhData | null> {
  try {
    const hit = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null') as { at: number; data: GhData } | null;
    if (hit && hit.data?.user === user && Date.now() - hit.at < CACHE_MS && parseLive(user, { contributions: hit.data.days })) return hit.data;
  } catch { /* storage blocked or damaged: ignore */ }
  try {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 8000);
    const res = await f(LIVE_URL(user), { signal: ctl.signal }); clearTimeout(t);
    if (!res.ok) return null;
    const data = parseLive(user, await res.json());
    if (data) { try { localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), data })); } catch { /* ignore */ } }
    return data;
  } catch { return null; }
}

const stops = new WeakMap<HTMLElement, () => void>();
function paint(box: HTMLElement, data: GhData, live: boolean) {
  stops.get(box)?.(); box.replaceChildren();
  const head = el('div', 'ghhead'); head.append(el('h3', 'psec', 'GitHub activity'));
  if (!data.days.length) {
    box.append(head, el('p', 'dim', 'Contribution data could not be loaded right now.')); return;
  }
  const s = streaks(data.days); head.append(el('span', 'dim ghsum', `${data.total} contributions in the last year · longest streak ${s.longest} days${live ? ' · live' : ''}`));
  const { weeks, months } = buildWeeks(data.days), scroll = el('div', 'ghscroll'), grid = el('div', 'ghgrid'), lab = el('div', 'ghmonths');
  grid.style.gridTemplateColumns = `repeat(${weeks.length}, 11px)`; lab.style.gridTemplateColumns = `repeat(${weeks.length}, 11px)`;
  for (const m of months) { const l = el('span', '', m.label); l.style.gridColumnStart = String(m.week + 1); lab.append(l); }
  weeks.forEach((w) => w.forEach((d) => { const c = el('i', d ? 'ghc l' + Math.min(4, d.level) : 'ghc none'); if (d) { c.title = tipText(d); c.dataset.date = d.date; } grid.append(c); }));
  scroll.append(lab, grid);
  const legend = el('div', 'ghlegend'); legend.append(el('span', 'dim', 'Less')); for (let i = 0; i < 5; i++) legend.append(el('i', 'ghc l' + i)); legend.append(el('span', 'dim', 'More'));
  const tabs = el('div', 'ghtabs');
  const pick = (m: Mode) => {
    stops.get(box)?.(); box.dataset.mode = m; stops.set(box, play(grid, m));
    tabs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === m)));
  };
  MODES.forEach((m) => { const b = el('button', '', m) as HTMLButtonElement; b.type = 'button'; b.onclick = () => pick(m); tabs.append(b); });
  box.append(head, tabs, scroll, legend);
  pick((box.dataset.mode as Mode) || 'Grid');
  requestAnimationFrame(() => { scroll.scrollLeft = scroll.scrollWidth; });
}

/** The contribution heatmap card. Paints the bundled snapshot at once (if any), then swaps in live data when it arrives. */
export function heatmapEl(data: GhData = GITHUB, live = true): HTMLElement {
  const box = el('section', 'pbox ghmap');
  paint(box, data, false);
  if (live) loadLive(data.user).then((fresh) => { if (fresh) paint(box, fresh, true); });
  return box;
}
