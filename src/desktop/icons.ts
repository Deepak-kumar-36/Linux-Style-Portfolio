import { brandEl, isBrand } from './brand';

/** App icons: the colour artwork listed in ART below. The line glyphs here cover anything without artwork. */
export interface IconDef { c: [string, string]; g: string }

const SLATE: [string, string] = ['#5f7391', '#3b4a60'];
export const ICONS: Record<string, IconDef> = {
  about: { c: SLATE, g: '<circle cx="12" cy="8" r="3.6"/><path d="M4.8 20c.9-4 3.9-6 7.2-6s6.3 2 7.2 6"/>' },
  me: { c: SLATE, g: '<circle cx="12" cy="8" r="3.6"/><path d="M4.8 20c.9-4 3.9-6 7.2-6s6.3 2 7.2 6"/>' },
  github: { c: SLATE, g: '<path d="M9 19c-4 1.4-4-2-6-2m12 4v-3.4c0-1 .1-1.400-.5-2 3-.3 5.500-1.400 5.500-6a4.600 4.600 0 0 0-1.300-3.200 4.200 4.200 0 0 0-.1-3.200s-1.100-.3-3.500 1.300a12 12 0 0 0-6.200 0C6.500 2.9 5.400 3.200 5.400 3.200a4.200 4.200 0 0 0-.1 3.200A4.600 4.600 0 0 0 4 9.600c0 4.600 2.500 5.700 5.500 6-.6.6-.6 1.2-.5 2V21"/>' },
  linkedin: { c: SLATE, g: '<rect x="3.5" y="3.5" width="17" height="17" rx="2"/><path d="M8 10.500V17M8 7.200v.1M12 17v-6.500M12 13c0-1.600 1-2.500 2.300-2.500S16.5 11.500 16.500 13v4"/>' },
  projects: { c: SLATE, g: '<rect x="4" y="4" width="7" height="7" rx="1.8"/><rect x="13" y="4" width="7" height="7" rx="1.8"/><rect x="4" y="13" width="7" height="7" rx="1.8"/><rect x="13" y="13" width="7" height="7" rx="1.8"/>' },
  skills: { c: SLATE, g: '<path d="M13.2 3 5.5 13.4h5.8L10.6 21l7.9-10.6h-5.8z"/>' },
  experience: { c: SLATE, g: '<rect x="3.5" y="7.5" width="17" height="12" rx="2.4"/><path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5M3.5 13h17"/>' },
  education: { c: SLATE, g: '<path d="m2.8 9.2 9.2-4.4 9.2 4.4-9.2 4.4z"/><path d="M6.4 11.4v4.4c0 1.3 2.6 2.7 5.6 2.7s5.6-1.4 5.6-2.7v-4.4M21.2 9.2v5.6"/>' },
  achievements: { c: SLATE, g: '<path d="m12 3.6 2.6 5.3 5.8.9-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.9z"/>' },
  contact: { c: SLATE, g: '<rect x="3.5" y="5.5" width="17" height="13" rx="2.4"/><path d="m4.6 7.6 7.4 5.9 7.4-5.9"/>' },
  resume: { c: SLATE, g: '<path d="M7 3.5h7l4 4V20a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1z"/><path d="M14 3.5V8h4M9 12.5h6M9 16h6"/>' },
  music: { c: SLATE, g: '<path d="M9 18V6.2l10-2V16"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>' },
  files: { c: SLATE, g: '<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.2h7a2 2 0 0 1 2 2v7.8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>' },
  terminal: { c: SLATE, g: '<path d="m5.5 8 4.5 4-4.5 4M12.5 17h6"/>' },
  editor: { c: SLATE, g: '<path d="M5 19.5 6 15 16.6 4.4a2 2 0 0 1 2.9 2.9L8.9 17.9z"/><path d="m14.6 6.4 3 3"/>' },
  wallpapers: { c: SLATE, g: '<rect x="3.5" y="5" width="17" height="14" rx="2.4"/><circle cx="9" cy="10" r="1.6"/><path d="m4 17 5-4.5 3.5 3 3-2.5 4.5 4"/>' },
  keys: { c: SLATE, g: '<rect x="3" y="6.5" width="18" height="11" rx="2.4"/><path d="M7 10.5h.01M10.5 10.5h.01M14 10.5h.01M17 10.5h.01M8 14h8"/>' },
};
export const FALLBACK_ICON: IconDef = { c: SLATE, g: '<rect x="5" y="5" width="14" height="14" rx="3"/>' };
export const iconDef = (id: string): IconDef => ICONS[id] ?? FALLBACK_ICON;

const NS = 'http://www.w3.org/2000/svg';
/** Parse constant SVG markup into a node (no innerHTML). */
export function svg(inner: string, stroke = '#fff', width = 1.8): SVGElement {
  const doc = new DOMParser().parseFromString(`<svg xmlns="${NS}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${inner}</svg>`, 'image/svg+xml');
  return document.importNode(doc.documentElement, true) as unknown as SVGElement;
}

/** App artwork in public/icons/local/, keyed by app id. Anything not listed here (brand logos) keeps its own drawing. */
export const ART: Record<string, string> = {
  me: 'me', about: 'me', files: 'files', terminal: 'terminal', music: 'music', wallpapers: 'wallpapers', projects: 'projects', resume: 'resume',
  contact: 'contact', editor: 'editor', skills: 'skills', experience: 'experience', education: 'education', achievements: 'achievements', keys: 'keys',
};

/** The icon for an app, `size` px square. */
export function iconEl(id: string, size = 48): HTMLElement {
  const d = iconDef(id), e = document.createElement('span');
  e.className = 'ico'; e.style.setProperty('--s', size + 'px'); e.style.setProperty('--c1', d.c[0]); e.style.setProperty('--c2', d.c[1]);
  const art = ART[id];
  if (art) {
    const img = document.createElement('img'); img.src = `./icons/local/${art}.svg`; img.alt = ''; img.draggable = false;
    e.classList.add('art'); e.append(img);
  } else e.append(isBrand(id) ? brandEl(id) : svg(d.g, '#cfd6e3', 1.7));
  return e;
}

/** Window-control glyphs. */
export const GLYPH = {
  min: () => svg('<path d="M6 12h12"/>', 'currentColor', 1.6),
  max: () => svg('<rect x="6.5" y="6.5" width="11" height="11" rx="1.6"/>', 'currentColor', 1.6),
  restore: () => svg('<rect x="5.5" y="9" width="9.5" height="9.5" rx="1.6"/><path d="M9 9V7.2a1.6 1.6 0 0 1 1.6-1.6h6.2a1.6 1.6 0 0 1 1.6 1.6v6.2a1.6 1.6 0 0 1-1.6 1.6H15"/>', 'currentColor', 1.5),
  close: () => svg('<path d="m7 7 10 10M17 7 7 17"/>', 'currentColor', 1.6),
};

/** Small interface glyphs (media controls, bell, note). One stroke style, colour from the text (`currentColor`). */
const UI: Record<string, string> = {
  sun: '<circle cx="12" cy="12" r="3.8"/><path d="M12 3.6v1.8M12 18.6v1.8M3.6 12h1.8M18.6 12h1.8M6.1 6.1l1.3 1.3M16.6 16.6l1.3 1.3M17.9 6.1l-1.3 1.3M7.4 16.6l-1.3 1.3"/>',
  moon: '<path d="M19.5 14.6A7.8 7.8 0 0 1 9.4 4.5a7.8 7.8 0 1 0 10.1 10.1z"/>',
  play: '<path d="M8.5 5.8v12.4L18.8 12z" fill="currentColor"/>',
  pause: '<rect x="7" y="5.5" width="3.6" height="13" rx="1" fill="currentColor"/><rect x="13.4" y="5.5" width="3.6" height="13" rx="1" fill="currentColor"/>',
  prev: '<path d="M6.5 6v12" /><path d="M18 6.6v10.8L9.6 12z" fill="currentColor"/>',
  next: '<path d="M17.5 6v12" /><path d="M6 6.6v10.8L14.4 12z" fill="currentColor"/>',
  shuffle: '<path d="M4 7h3c4 0 4.5 10 9 10h3.5M4 17h3c1.6 0 2.7-1.5 3.6-3.2M13.4 9.6C14.2 8.2 15.2 7 16.6 7h2.9M17 4.5 19.5 7 17 9.5M17 14.5l2.5 2.5L17 19.5"/>',
  repeat: '<path d="M5 12V10a3 3 0 0 1 3-3h11M16.5 4 19 7l-2.5 3M19 12v2a3 3 0 0 1-3 3H5M7.5 20 5 17l2.5-3"/>',
  repeat1: '<path d="M5 12V10a3 3 0 0 1 3-3h11M16.5 4 19 7l-2.5 3M19 12v2a3 3 0 0 1-3 3H5M7.5 20 5 17l2.5-3M11 10.8l1.4-.8v4.6"/>',
  volume: '<path d="M4.5 9.7h3L12 6v12l-4.5-3.7h-3z"/><path d="M15.4 9.3a3.8 3.8 0 0 1 0 5.4M17.9 6.8a7.2 7.2 0 0 1 0 10.4"/>',
  mute: '<path d="M4.5 9.7h3L12 6v12l-4.5-3.7h-3z"/><path d="m16 9.6 4.4 4.8M20.4 9.6 16 14.4"/>',
  power: '<path d="M12 4v8"/><path d="M7.5 6.8a7.5 7.5 0 1 0 9 0"/>',
  lock: '<rect x="5.5" y="10.5" width="13" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
  bluetooth: '<path d="M7 7.5l10 9-5 4.5V3l5 4.5-10 9"/>',
  bell: '<path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.5H5z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  apps: '<g fill="currentColor" stroke="none">'+[6,12,18].flatMap((y)=>[6,12,18].map((x)=>`<circle cx="${x}" cy="${y}" r="1.7"/>`)).join('')+'</g>',
  wifi: '<path d="M3.8 9.6a11.6 11.6 0 0 1 16.4 0M6.8 12.8a7.3 7.3 0 0 1 10.4 0M9.8 16a3 3 0 0 1 4.4 0"/><path d="M12 19.2h.01"/>',
  battery: '<rect x="3" y="8" width="16" height="8.4" rx="2"/><path d="M21 11v2.4"/><path d="M5.8 10.8h9.4v2.8H5.8z" fill="currentColor"/>',
  note: '<path d="M9 18V6.2l10-2V16"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
};
/** A small interface icon (`size` px), drawn in the surrounding text colour. */
export function ui(name: string, size = 16): SVGElement {
  const e = svg(UI[name] ?? '', 'currentColor', 1.7); e.classList.add('uic'); e.setAttribute('width', String(size)); e.setAttribute('height', String(size)); return e;
}
/** Swap a button's icon only when it changed (cheap to call on every repaint). */
export function setUi(b: HTMLElement, name: string, size = 16) { if (b.dataset.g !== name) { b.dataset.g = name; b.replaceChildren(ui(name, size)); } }
