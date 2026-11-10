import list from '../content/spotify.json';

/** A playlist link or URI as its Spotify embed address; null for anything else. */
export function embedUrl(link: string): string | null {
  const id = /^(?:https:\/\/open\.spotify\.com\/(?:intl-[\w-]+\/)?playlist\/|spotify:playlist:)([A-Za-z0-9]{22})(?:[?#].*)?$/.exec(link)?.[1];
  return id ? `https://open.spotify.com/embed/playlist/${id}?theme=0` : null;
}

const h = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };

/** A Spotify client: playlists on the left, Spotify's own player (which plays the audio) on the right. */
export function mountMusic(root: HTMLElement) {
  const box = h('div', 'sp'), side = h('nav', 'sp-side'), main = h('div', 'sp-main'), open = h('a', 'sp-open', 'Open in Spotify');
  const note = h('p', 'sp-note'), frame = h('iframe', 'sp-frame');
  open.target = '_blank'; open.rel = 'noopener noreferrer';
  frame.title = 'Spotify player'; frame.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
  side.append(h('b', 'sp-head', 'Your Library')); side.setAttribute('aria-label', 'Playlists');
  const items = list.flatMap((p) => {
    const src = embedUrl(p.url); if (!src) return [];
    const b = h('button', 'sp-item', p.name); b.type = 'button';
    b.onclick = () => { items.forEach((i) => i.b.classList.toggle('on', i.b === b)); if (frame.src !== src) frame.src = src; open.href = p.url; };
    side.append(b); return [{ b }];
  });
  const offline = () => { note.textContent = navigator.onLine ? 'Full tracks need a Spotify login in this browser; otherwise you may hear previews.' : 'You are offline. Spotify needs an internet connection.'; };
  addEventListener('online', offline); addEventListener('offline', offline); offline();
  main.append(frame, note, open); box.append(side, main); root.append(box); items[0]?.b.click();
  return () => { removeEventListener('online', offline); removeEventListener('offline', offline); };
}
