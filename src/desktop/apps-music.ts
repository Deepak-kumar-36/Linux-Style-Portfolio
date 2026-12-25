import list from '../content/spotify.json';

const KEY = 'ws.playlists';
type Playlist = { name: string; url: string };

/** A playlist, album or track link (or URI) as its Spotify embed address; null for anything else. */
export function embedUrl(link: string): string | null {
  const m = /^(?:https:\/\/open\.spotify\.com\/(?:intl-[\w-]+\/)?(playlist|album|track)\/|spotify:(playlist|album|track):)([A-Za-z0-9]{22})(?:[/?#].*)?$/.exec(link);
  return m ? `https://open.spotify.com/embed/${m[1] ?? m[2]}/${m[3]}?theme=0` : null;
}

const h = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };

function stored(): Playlist[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((p): p is Playlist => typeof p?.name === 'string' && typeof p?.url === 'string' && !!embedUrl(p.url)) : [];
  } catch { return []; }
}
const save = (mine: Playlist[]) => { try { localStorage.setItem(KEY, JSON.stringify(mine)); return true; } catch { return false; } };

/** A Spotify client: playlists on the left, Spotify's own player (which plays the audio) on the right. */
export function mountMusic(root: HTMLElement) {
  const box = h('div', 'sp'), side = h('nav', 'sp-side'), main = h('div', 'sp-main'), open = h('a', 'sp-open', 'Open in Spotify');
  const note = h('p', 'sp-note'), frame = h('iframe', 'sp-frame');
  open.target = '_blank'; open.rel = 'noopener noreferrer';
  frame.title = 'Spotify player'; frame.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
  side.append(h('b', 'sp-head', 'Your Library')); side.setAttribute('aria-label', 'Playlists');
  const rows = h('div', 'sp-list'), form = h('form', 'sp-add'), link = h('input'), name = h('input'), add = h('button', 'sp-addbtn', 'Add'), msg = h('p', 'sp-msg');
  link.placeholder = 'Paste a Spotify link'; link.setAttribute('aria-label', 'Spotify link'); name.placeholder = 'Name (optional)'; name.setAttribute('aria-label', 'Name');
  name.maxLength = 40; add.type = 'submit'; msg.setAttribute('role', 'status');
  form.append(h('b', 'sp-head', 'Add music'), link, name, add, msg);
  side.append(rows, form);

  let mine = stored();
  const play = (p: Playlist, b: HTMLElement) => {
    const src = embedUrl(p.url)!;
    rows.querySelectorAll('.sp-item').forEach((x) => x.classList.toggle('on', x === b));
    if (frame.src !== src) frame.src = src;
    open.href = src.replace('/embed/', '/').replace('?theme=0', '');
  };
  const draw = (current?: string) => {
    rows.textContent = '';
    let pick: (() => void) | undefined;
    [...list, ...mine].forEach((p, n) => {
      if (!embedUrl(p.url)) return;
      const row = h('div', 'sp-row'), b = h('button', 'sp-item', p.name); b.type = 'button'; b.onclick = () => play(p, b); row.append(b);
      if (n >= list.length) {   // only the visitor's own entries can be removed
        const del = h('button', 'sp-del', '×'); del.type = 'button'; del.setAttribute('aria-label', `Remove ${p.name}`);
        del.onclick = () => { const playing = b.classList.contains('on') ? undefined : rows.querySelector('.sp-item.on')?.textContent ?? undefined; mine = mine.filter((x) => x !== p); save(mine); draw(playing); };
        row.append(del);
      }
      rows.append(row);
      if (!pick || p.name === current) pick = () => play(p, b);
    });
    pick?.();
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    const url = link.value.trim();
    if (!embedUrl(url)) { msg.textContent = 'Use a Spotify playlist, album or track link.'; return; }
    if ([...list, ...mine].some((p) => embedUrl(p.url) === embedUrl(url))) { msg.textContent = 'That one is already in your library.'; return; }
    const p = { name: name.value.trim() || `My music ${mine.length + 1}`, url };
    mine = [...mine, p]; msg.textContent = save(mine) ? 'Added. Saved in this browser.' : 'Added for this visit only.';
    form.reset(); draw(p.name);
  };
  const offline = () => { note.textContent = navigator.onLine ? 'Full tracks need a Spotify login in this browser; otherwise you may hear previews.' : 'You are offline. Spotify needs an internet connection.'; };
  addEventListener('online', offline); addEventListener('offline', offline); offline();
  const privacy = h('a', 'sp-open', 'Privacy note'); privacy.href = './privacy.html'; privacy.target = '_blank'; privacy.rel = 'noopener';
  main.append(frame, note, open, privacy); box.append(side, main); root.append(box); draw();
  return () => { removeEventListener('online', offline); removeEventListener('offline', offline); };
}
