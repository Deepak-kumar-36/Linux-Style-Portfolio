import { appById, type AppCtx } from './apps';

/** The portfolio as one window: a sidebar of sections, each rendered by the existing app of the same name. */
export const SECTIONS: [string, string][] = [['about', 'About Me'], ['education', 'Education'], ['skills', 'Skills'], ['projects', 'Projects'], ['experience', 'Experience'], ['achievements', 'Achievements'], ['resume', 'Resume'], ['contact', 'Contact']];
const isSection = (id: string) => SECTIONS.some(([s]) => s === id);
let pending: string | null = null;

/** Open (or raise) the About window on a given section. */
export function openSection(comp: { run: (n: string, a?: string) => unknown }, id: string) {
  pending = id; comp.run('exec', 'me');
  dispatchEvent(new CustomEvent('me:goto', { detail: id }));   // the window may already be mounted
}

export function mountMe(root: HTMLElement, ctx: AppCtx) {
  const box = document.createElement('div'), nav = document.createElement('nav'), pane = document.createElement('div');
  box.className = 'me'; nav.className = 'me-nav'; pane.className = 'me-pane'; nav.setAttribute('aria-label', 'Sections'); box.append(nav, pane); root.append(box);
  let cleanup: void | (() => void);
  const buttons = new Map<string, HTMLButtonElement>();
  const go = (id: string) => {
    if (!isSection(id)) return;
    cleanup?.(); pane.textContent = ''; pane.scrollTop = 0;
    const view = document.createElement('div'); view.className = 'me-view'; pane.append(view);
    cleanup = appById(id)!.mount(view, { ...ctx, arg: undefined, navigate: (to) => (isSection(to) ? go(to) : ctx.navigate(to)) });
    buttons.forEach((b, k) => { b.classList.toggle('on', k === id); b.setAttribute('aria-current', String(k === id)); });
  };
  for (const [id, label] of SECTIONS) { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = () => go(id); buttons.set(id, b); nav.append(b); }
  const onGoto = (e: Event) => { pending = null; go((e as CustomEvent<string>).detail); };
  addEventListener('me:goto', onGoto);
  go(pending ?? 'about'); pending = null;
  return () => { removeEventListener('me:goto', onGoto); cleanup?.(); };
}
