import type { AppCtx } from './apps';
import { ARCH, Cli } from './cli';
import { HOME } from './fs';
import { svg } from './icons';

const PID0 = 100;   // window id 1 shows up as PID 101
const h = (tag: string, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

/** Real terminal: the Cli engine over the shared virtual filesystem. */
export function mountTerminal(el: HTMLElement, ctx: AppCtx) {
  const sys = ctx.sys;
  const cli = new Cli(sys.fs, {
    notify: (title, body) => sys.notify.push({ app: 'terminal', title, body }),
    open: (app, arg) => { sys.comp.run('exec', arg ? `${app} ${arg}` : app); }, exit: () => ctx.close(),
    ps: () => [...sys.comp.wins.values()].map((w) => ({ pid: PID0 + w.id, app: w.app, ws: 1, state: w.maximized ? 'maximized' : w.minimized ? 'minimized' : 'open' })),
    kill: (pid) => { const id = pid - PID0; if (!sys.comp.wins.has(id)) return false; sys.comp.close(id); return true; },
  });
  const root = h('div', 'term'), log = h('div', 'tlog'), row = h('div', 'trow'), pr = h('span', 'prompt'), input = h('input') as HTMLInputElement;
  input.setAttribute('aria-label', 'Terminal input'); input.spellcheck = false; input.autocomplete = 'off';
  log.setAttribute('role', 'log'); row.append(pr, input); root.append(log, row); el.append(root);
  const say = (t: string, cls = '') => { if (!t) return; for (const l of t.replace(/\n$/, '').split('\n')) { const d = h('div', 'tline ' + cls); d.textContent = l; log.append(d); } };
  /** neofetch: logo and labels in Arch blue. */
  const art = (out: string) => out.replace(/\n$/, '').split('\n').forEach((l) => {
    const d = h('div', 'tline nf'), w = ARCH[0].length, info = l.slice(w), k = info.indexOf(': ');
    d.append(h('span', 'art', l.slice(0, w).padEnd(info ? w : 0)), h('span', k >= 0 || info.includes('@') ? 'key' : '', k >= 0 ? info.slice(0, k + 1) : info), k >= 0 ? info.slice(k + 1) : ''); log.append(d);
  });
  const setPrompt = () => { pr.textContent = cli.prompt() + ' '; };
  say('type "help", "tree" or "neofetch"', 'dim'); setPrompt();
  let hi = 0;
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const v = input.value; say(cli.prompt() + ' ' + v, 'dim'); input.value = '';
      const r = cli.run(v); if (r.clear) log.textContent = ''; if (v.trim() === 'neofetch') art(r.out); else say(r.out); say(r.err, 'err');
      hi = cli.history.length; setPrompt(); root.scrollTop = root.scrollHeight;
    } else if (e.key === 'Tab' && !e.altKey) {
      e.preventDefault(); const c = cli.complete(input.value); input.value = c.line; if (c.options.length) say(c.options.join('  '), 'dim');
    } else if (e.key === 'ArrowUp') { e.preventDefault(); if (hi > 0) input.value = cli.history[--hi]; }
    else if (e.key === 'ArrowDown') { e.preventDefault(); input.value = hi < cli.history.length - 1 ? cli.history[++hi] : ((hi = cli.history.length), ''); }
    else if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); log.textContent = ''; }
  });
  root.addEventListener('pointerdown', (e) => { if (e.target !== input) setTimeout(() => input.focus(), 0); });
  setTimeout(() => input.focus(), 30);
}

/** Text editor for any file in the virtual filesystem. Ctrl+S saves. Read-only files open read-only. */
export function mountEditor(el: HTMLElement, ctx: AppCtx) {
  const fs = ctx.sys.fs, root = h('div', 'cfged'), bar = h('div', 'cfgbar'), ta = h('textarea') as HTMLTextAreaElement, st = h('div', 'cfgstat');
  const path = ctx.arg ? fs.resolve(ctx.arg) : HOME + '/untitled.txt', ro = fs.isRo(path), save = h('button', 'pbtn', 'Save') as HTMLButtonElement;
  bar.append(h('span', 'dim', path + (ro ? ' (read-only)' : '')), h('span', 'sp'), save); root.append(bar, ta, st); el.append(root);
  ta.spellcheck = false; ta.wrap = 'off'; ta.setAttribute('aria-label', 'Editor'); ta.readOnly = ro; save.disabled = ro;
  try { ta.value = fs.read(path); } catch { ta.value = ''; }
  const doSave = () => { try { fs.write(path, ta.value); st.textContent = 'saved'; st.className = 'cfgstat good'; } catch (e) { st.textContent = (e as Error).message; st.className = 'cfgstat bad'; } };
  ta.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.code === 'KeyS') { e.preventDefault(); if (!ro) doSave(); } });
  save.onclick = doSave; setTimeout(() => ta.focus(), 30);
}

/** File manager: sidebar places, breadcrumbs, list view, open, new folder, delete, rename. Updates live when the terminal changes files. */
export function mountFiles(el: HTMLElement, ctx: AppCtx) {
  const fs = ctx.sys.fs; let cwd = ctx.arg && fs.isDir(fs.resolve(ctx.arg)) ? fs.resolve(ctx.arg) : HOME, sel = '';
  const root = h('div', 'fm'), side = h('div', 'fmside'), main = h('div', 'fmmain'), crumbs = h('div', 'fmcrumbs'), list = h('div', 'fmlist'), tools = h('div', 'fmtools');
  const prev = h('pre', 'fmprev'); prev.hidden = true; main.append(crumbs, list, prev, tools); root.append(side, main); el.append(root);
  const go = (p: string) => { cwd = p; sel = ''; paint(); };
  const fail = (e: unknown) => ctx.sys.notify.push({ app: 'files', title: 'Files', body: (e as Error).message });
  /** Make an element a drop target that moves the dragged path into `dest`. */
  const dropOn = (el: HTMLElement, dest: string) => {
    el.addEventListener('dragover', (e) => { e.preventDefault(); el.classList.add('drop'); });
    el.addEventListener('dragleave', () => el.classList.remove('drop'));
    el.addEventListener('drop', (e) => { e.preventDefault(); el.classList.remove('drop'); const src = e.dataTransfer?.getData('text/plain'); if (!src || src === dest) return; try { fs.mv(src, dest); } catch (er) { fail(er); } });
  };
  const paint = () => {
    side.textContent = ''; for (const [n, p] of [['Home', HOME], ['Documents', HOME + '/Documents'], ['Projects', HOME + '/projects']] as const) { const b = h('button', 'fmplace' + (cwd === p ? ' on' : ''), n); b.onclick = () => go(p); dropOn(b, p); side.append(b); }
    crumbs.textContent = ''; let acc = ''; for (const part of ['', ...cwd.split('/').filter(Boolean)]) { acc += part ? '/' + part : ''; const to = acc || '/', b = h('button', 'fmcrumb', part || '/'); b.onclick = () => go(to); dropOn(b, to); crumbs.append(b); }
    list.textContent = ''; let items; try { items = fs.ls(cwd); } catch { go(HOME); return; }
    if (!items.length) list.append(h('div', 'dim', 'This folder is empty.'));
    for (const n of items) {
      const p = (cwd === '/' ? '' : cwd) + '/' + n.name, b = h('button', 'fmrow' + (sel === p ? ' on' : '')); b.setAttribute('aria-label', n.name);
      const ic = h('span', n.kind === 'dir' ? 'fmic' : 'fmic file'); ic.append(svg(n.kind === 'dir' ? '<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.2h7a2 2 0 0 1 2 2v7.8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" fill="currentColor" fill-opacity=".22"/>' : '<path d="M7 3.5h7l4 4V20a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1zM14 3.5V8h4"/>', 'currentColor', 1.6));
      b.append(ic, h('span', 'fmname', n.name), h('span', 'dim fmmeta', [n.kind === 'dir' ? '' : `${n.data?.length ?? 0} B`, fs.isRo(p) ? 'read-only' : ''].filter(Boolean).join(' · ')));
      b.draggable = true; b.ondragstart = (e) => e.dataTransfer?.setData('text/plain', p); if (n.kind === 'dir') dropOn(b, p);
      b.onclick = () => { sel = p; paint(); }; b.ondblclick = () => (n.kind === 'dir' ? go(p) : ctx.sys.comp.run('exec', `editor ${p}`));
      b.onkeydown = (e) => { if (e.key === 'Enter') b.ondblclick!(e as unknown as MouseEvent); }; list.append(b);
    }
    prev.hidden = true;
    if (sel && fs.exists(sel) && fs.stat(sel).kind === 'file') { const t = fs.read(sel); prev.hidden = false; prev.textContent = t.length > 600 ? t.slice(0, 600) + '\n…' : t || '(empty file)'; }
    tools.textContent = '';
    const act = (label: string, f: () => void) => { const b = h('button', 'pbtn', label); b.onclick = () => { try { f(); } catch (e) { fail(e); } }; tools.append(b); };
    act('New folder', () => { let i = 1, p; do p = `${cwd === '/' ? '' : cwd}/folder${i++}`; while (fs.exists(p)); fs.mkdir(p); });
    act('New file', () => { let i = 1, p; do p = `${cwd === '/' ? '' : cwd}/untitled${i++}.txt`; while (fs.exists(p)); fs.write(p, ''); });
    if (sel) { act('Delete', () => { fs.rm(sel, true); sel = ''; }); act('Rename', () => { const to = prompt('New name', sel.slice(sel.lastIndexOf('/') + 1)); if (to) { fs.mv(sel, cwd + '/' + to); sel = ''; } }); }
  };
  paint(); return fs.on(paint);
}
