import type { AppCtx } from './apps';
import { avatarInto, loadPortfolio, mailtoUrl, photoUrl, safeHref, type Link, type Portfolio } from './portfolio';
import { iconDef, svg } from './icons';
import { brandEl, isBrand, techIcons } from './brand';
import { heatmapEl } from './heatmap';

const h = (tag: string, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const chips = (items: string[], cls = '') => { const w = h('div', 'pchips'); items.forEach((t) => { const c = h('span', 'pchip ' + cls, t); c.prepend(...techIcons(t)); w.append(c); }); return w; };
/** A stable hue (0-359) from a string, so every project and skill group keeps its own colour. */
export const hueOf = (s: string) => { let n = 0; for (const c of s) n = (n * 31 + c.charCodeAt(0)) >>> 0; return n % 360; };
export const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';

/** The portfolio windows, in the order shown in the nav bar. */
export const PORTFOLIO_APPS = [['about', 'About'], ['projects', 'Projects'], ['skills', 'Skills'], ['experience', 'Experience'], ['education', 'Education'], ['achievements', 'Achievements'], ['contact', 'Contact'], ['resume', 'Resume']] as const;

/** A link is clickable only if it is https or mailto; anything else is shown as plain text. */
export function linkEl(l: Link): HTMLElement {
  const href = safeHref(l.url);
  if (!href) return h('span', 'plink dead', `${l.label}: ${l.url}`);
  const a = h('a', 'plink', l.label) as HTMLAnchorElement;
  a.href = href; a.title = href; if (href.startsWith('https:')) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
  return a;
}

/** Shared frame for the portfolio apps. Every app is standalone: its own window with a scrolling body and no links to the others. */
function frame(el: HTMLElement, ctx: AppCtx, current: string, build: (body: HTMLElement, d: Portfolio) => void) {
  const root = h('div', 'pf'), body = h('div', 'pfbody');
  const [c1, c2] = iconDef(current).c; root.style.setProperty('--h1', c1); root.style.setProperty('--h2', c2);
  root.append(body); el.append(root);
  build(body, loadPortfolio(ctx.sys.fs));
  [...body.children].forEach((c, i) => (c as HTMLElement).style.setProperty('--i', String(Math.min(i, 12))));   // stagger the entrance
}

const pageHead = (title: string, sub: string) => { const w = h('header', 'phead'); w.append(h('h2', 'ptitle2', title), h('p', 'dim psub', sub)); return w; };

const GLYPH = {
  mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2.4"/><path d="m4.6 7.6 7.4 5.9 7.4-5.9"/>',
  linkedin: '<rect x="3.5" y="3.5" width="17" height="17" rx="3.2"/><path d="M8 10.5V16M8 7.8v.01M11.5 16v-5.5M11.5 13c0-1.6 1-2.6 2.4-2.6s2.1 1 2.1 2.6V16"/>',
  instagram: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="3.9"/><path d="M16.9 7.1v.01"/>',
  github: '<circle cx="7" cy="6" r="2"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="9" r="2"/><path d="M7 8v8M17 11c0 3-3.2 3.4-8.4 5"/>',
  copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2.2"/><path d="M15.5 8.5V6.2a1.7 1.7 0 0 0-1.7-1.7H6.2a1.7 1.7 0 0 0-1.7 1.7v7.6a1.7 1.7 0 0 0 1.7 1.7h2.3"/>',
  trophy: '<path d="M8 4.5h8v5a4 4 0 0 1-8 0zM8 6.5H5.2c0 2.6 1 3.9 3.2 4.2M16 6.5h2.8c0 2.6-1 3.9-3.2 4.2M12 13.5v3.2M8.8 19.5h6.4M10 16.7h4"/>',
  arrow: '<path d="M7 17 17 7M9 7h8v8"/>',
  doc: '<path d="M7 3.5h7l4 4V20a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1z"/><path d="M14 3.5V8h4M9 12.5h6M9 16h6"/>',
  dl: '<path d="M12 4v11m0 0 4-4m-4 4-4-4M5 19.5h14"/>',
};

export function mountAbout(el: HTMLElement, ctx: AppCtx) {
  frame(el, ctx, 'about', (b, d) => {
    const p = d.profile, ed = p.education[0];
    const hero = h('header', 'abhero'), av = h('div', 'abavatar'), who = h('div', 'abwho');
    avatarInto(av, initials(p.name), photoUrl(p)); av.setAttribute('aria-hidden', 'true');
    who.append(h('h1', 'abname', p.name), h('p', 'abrole', p.role));
    const soc = h('div', 'psocial');
    for (const [label, url, g] of [['GitHub', p.contact.github, GLYPH.github], ['LinkedIn', p.contact.linkedin, GLYPH.linkedin], ['Instagram', p.contact.instagram ?? '', GLYPH.instagram]] as const) {
      const href = safeHref(url); if (!href) continue;
      const a = h('a', 'pchipbtn') as HTMLAnchorElement; a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer'; const id = label.toLowerCase(); a.append(isBrand(id) ? brandEl(id) : svg(g, 'currentColor', 1.7), document.createTextNode(label)); soc.append(a);
    }
    const plain = h('a', 'pchipbtn', 'Text version') as HTMLAnchorElement; plain.href = 'about.html'; plain.target = '_blank'; plain.rel = 'noopener'; soc.append(plain);
    hero.append(av, who); b.append(hero);
    const building = d.projects.filter((x) => x.status).map((x) => x.name);
    b.append(h('p', 'ablead', p.bio + (building.length ? ` Currently building ${building.slice(0, 2).join(' and ')}.` : '')));
    const cta = h('div', 'abcta'), mail = safeHref('mailto:' + p.contact.email), cv = h('button', 'abbtn', 'View resume') as HTMLButtonElement;
    if (mail) { const m = h('a', 'abbtn main', 'Send an email') as HTMLAnchorElement; m.href = mail; m.prepend(svg(GLYPH.mail, 'currentColor', 1.7)); cta.append(m); }
    cv.type = 'button'; cv.prepend(svg(GLYPH.doc, 'currentColor', 1.7)); cv.onclick = () => ctx.navigate('resume'); cta.append(cv);
    b.append(cta, h('h3', 'abh', 'Find me on'), soc, heatmapEl());

    const work = h('div', 'abwork');
    d.projects.slice(0, 4).forEach((x) => {
      const card = h('button', 'abproj') as HTMLButtonElement; card.type = 'button'; card.onclick = () => ctx.navigate('projects');
      card.append(h('b', '', x.name), h('span', '', x.tagline), h('small', '', x.stack.slice(0, 4).join(' · ')));
      work.append(card);
    });
    b.append(h('h3', 'abh', 'Projects'), work);
    if (ed) b.append(h('h3', 'abh', 'Education'), h('p', 'abedu', [ed.degree, ed.school, ed.period].filter(Boolean).join(' · ')));
  });
}

export function mountProjects(el: HTMLElement, ctx: AppCtx) {
  frame(el, ctx, 'projects', (b, d) => {
    b.append(pageHead('Projects', `${d.projects.length} projects · things I have built or am building`));
    const grid = h('div', 'pgrid');
    d.projects.forEach((p, n) => {
      const c = h('article', 'pcard proj'); c.style.setProperty('--n', String(n));
      const head = h('div', 'pcardhead'); head.append(h('h3', '', p.name)); if (p.status === 'in-development') head.append(h('span', 'pstat', 'In development'));
      const body = h('div', 'pcbody'); body.append(head, h('p', 'dim ptag', p.tagline));
      const kv = (k: string, v: string, cls: string) => { const r = h('p', 'pkv ' + cls); r.append(h('b', '', k), document.createTextNode(v)); return r; };
      body.append(kv('Problem', p.problem, 'prob'), kv('Solution', p.solution, 'sol'), chips(p.stack));
      const links = h('div', 'plinks'); if (p.links.length) p.links.forEach((l) => links.append(linkEl(l))); else links.append(h('span', 'dim', 'Not publicly available yet'));
      body.append(links); c.append(body); grid.append(c);
    });
    b.append(grid);
  });
}

/** One skill area as a card: a chip per item, with its logo where there is one. */
function skillGroup(title: string, items: string[], cls = '', note = ''): HTMLElement {
  const box = h('section', `skcard ${cls}`), head = h('div', 'skhead');
  head.append(h('h3', '', title), h('span', 'skcount', String(items.length)));
  box.append(head, chips(items, 'skchip'));
  if (note) box.append(h('p', 'sknote', note));
  return box;
}

export function mountSkills(el: HTMLElement, ctx: AppCtx) {
  frame(el, ctx, 'skills', (b, d) => {
    const s = d.skills, total = s.groups.reduce((a, g) => a + g.items.length, 0);
    const core = h('div', 'skcards'), more = h('div', 'skcards');
    s.groups.forEach((g) => core.append(skillGroup(g.title, g.items)));
    more.append(skillGroup(s.learning.title, s.learning.items, 'growing'), skillGroup(s.exposure.title, s.exposure.items, 'faint', s.exposure.note));
    b.append(pageHead('Skills', `${total} skills in ${s.groups.length} areas`), core, h('h4', 'sklabel', 'Also exploring'), more);
  });
}

function timelineItem(title: string, org: string, period: string, points: string[], n: number) {
  const li = h('article', 'tlitem'); li.style.setProperty('--n', String(n)); li.style.setProperty('--ph', String(hueOf(title)));
  li.append(h('i', 'tldot'));
  const card = h('div', 'pcard'), head = h('div', 'pcardhead'); head.append(h('h3', '', title)); if (period) head.append(h('span', 'pperiod', period));
  card.append(head); if (org) card.append(h('p', 'dim torg', org));
  if (points.length) { const ul = h('ul', 'plist'); points.forEach((t) => ul.append(h('li', '', t))); card.append(ul); }
  li.append(card); return li;
}

export function mountExperience(el: HTMLElement, ctx: AppCtx) {
  frame(el, ctx, 'experience', (b, d) => {
    b.append(pageHead('Experience & Leadership', 'Programmes, communities and roles'));
    const tl = h('div', 'timeline roles'); d.experience.forEach((x, n) => tl.append(timelineItem(x.title, x.org, x.period, x.points, n))); b.append(tl);
  });
}

export function mountEducation(el: HTMLElement, ctx: AppCtx) {
  frame(el, ctx, 'education', (b, d) => {
    b.append(pageHead('Education', 'Where I study and have studied'));
    const te = h('div', 'timeline'); d.profile.education.forEach((e, n) => te.append(timelineItem(e.degree, e.school, e.period, e.details, n))); b.append(te);
  });
}

/** Laid out like About Me: a header for each achievement, a lead line, then its focus areas as cards. */
export function mountAchievements(el: HTMLElement, ctx: AppCtx) {
  frame(el, ctx, 'achievements', (b, d) => {
    d.achievements.forEach((a) => {
      const year = /\s*\b(20\d\d)$/.exec(a.title), title = year ? a.title.slice(0, year.index) : a.title;
      const role = d.experience.find((e) => e.title === title);   // the matching role says what the selection involves
      const hero = h('header', 'abhero'), badge = h('div', 'abavatar'), who = h('div', 'abwho');
      badge.append(svg(GLYPH.trophy, 'currentColor', 1.4)); badge.setAttribute('aria-hidden', 'true');
      who.append(h('h1', 'abname', title), h('p', 'abrole', [role?.org, year?.[1]].filter(Boolean).join(' · ')));
      hero.append(badge, who);
      const [lead, ...rest] = role?.points.length ? role.points : [a.detail];
      b.append(hero, h('p', 'ablead', lead));
      if (rest.length) { const grid = h('div', 'abwork'); rest.forEach((t) => grid.append(h('p', 'abpoint', t))); b.append(h('h3', 'abh', 'Focus areas'), grid); }
    });
    const cta = h('div', 'abcta'), more = h('button', 'abbtn', 'View experience') as HTMLButtonElement;
    more.type = 'button'; more.onclick = () => ctx.navigate('experience'); cta.append(more); b.append(cta);
  });
}

export function mountContact(el: HTMLElement, ctx: AppCtx) {
  frame(el, ctx, 'contact', (b, d) => {
    const c = d.profile.contact; b.append(pageHead('Contact', 'The fastest way to reach me is email'));
    const cards = h('div', 'ccards');
    const card = (label: string, value: string, url: string, g: string, hue: number) => {
      const href = safeHref(url), a = h(href ? 'a' : 'div', 'ccard') as HTMLAnchorElement; a.style.setProperty('--ph', String(hue));
      if (href) { a.href = href; if (href.startsWith('https:')) { a.target = '_blank'; a.rel = 'noopener noreferrer'; } }
      const ic = h('span', 'cicon'), id = label === 'Email' ? 'gmail' : label.toLowerCase(); ic.append(isBrand(id) ? brandEl(id) : svg(g, '#fff', 1.7)); const tx = h('span', 'ctext'); tx.append(h('small', 'dim', label), h('b', '', value));
      a.append(ic, tx, svg(GLYPH.arrow, 'currentColor', 1.6)); cards.append(a);
    };
    card('Email', c.email, 'mailto:' + c.email, GLYPH.mail, 205); card('LinkedIn', 'Connect on LinkedIn', c.linkedin, GLYPH.linkedin, 215); card('GitHub', c.githubUser, c.github, GLYPH.github, 270);
    if (c.instagram) card('Instagram', '@' + (c.instagramUser || 'instagram'), c.instagram, GLYPH.instagram, 330);
    b.append(cards);
    const form = h('section', 'pbox pform'); form.append(h('h3', 'psec', 'Write a message'), h('p', 'dim pnote', 'This opens your own email app with the message filled in. Nothing is sent from this page.'));
    const field = (label: string, input: HTMLInputElement | HTMLTextAreaElement) => { const l = h('label', 'pfield'); l.append(h('span', 'dim', label), input); input.setAttribute('aria-label', label); return l; };
    const from = h('input') as HTMLInputElement, subject = h('input') as HTMLInputElement, msg = h('textarea') as HTMLTextAreaElement;
    from.placeholder = 'Your name or email (optional)'; subject.value = `Hello ${d.profile.name.split(' ')[0]}`; msg.rows = 5; msg.maxLength = 1500; msg.placeholder = 'Your message';
    [from, subject, msg].forEach((x) => { x.spellcheck = false; });
    const status = h('p', 'dim pnote'); status.setAttribute('role', 'status');
    const open = h('button', 'pbtn primary', 'Open in my email app'), copy = h('button', 'pbtn', 'Copy email address');
    open.onclick = () => {
      if (!msg.value.trim()) { status.textContent = 'Write a message first.'; msg.focus(); return; }
      const a = document.createElement('a'); a.href = mailtoUrl(c.email, subject.value, msg.value, from.value); a.hidden = true; document.body.append(a); a.click(); a.remove(); status.textContent = 'If nothing opened, copy the address and write from your own email app.';
    };
    copy.onclick = () => { navigator.clipboard?.writeText(c.email).then(() => { status.textContent = 'Address copied.'; }, () => { status.textContent = c.email; }) ?? (status.textContent = c.email); };
    const row = h('div', 'pacts'); row.append(open, copy);
    const privacy = h('a', 'plink', 'Privacy note') as HTMLAnchorElement; privacy.href = './privacy.html'; privacy.target = '_blank'; privacy.rel = 'noopener';
    form.append(field('Name or email', from), field('Subject', subject), field('Message', msg), row, status, privacy); b.append(form);
  });
}

/** Looks for resume.pdf next to the page. Returns null when it cannot tell (e.g. opened from file://). */
export async function probeResume(url: string): Promise<boolean | null> {
  try { const r = await fetch(url, { method: 'HEAD', cache: 'no-cache' }); return r.ok && !/html/i.test(r.headers.get('content-type') ?? ''); } catch { return null; }
}

export function mountResume(el: HTMLElement, ctx: AppCtx) {
  frame(el, ctx, 'resume', (b, d) => {
    b.classList.add('pfres'); b.append(pageHead('Resume', 'A one-page summary you can keep'));
    const url = new URL('resume.pdf', document.baseURI).href, holder = h('div', 'presv');
    const card = h('section', 'pbox rcard'), paper = h('div', 'rpaper'), info = h('div', 'rinfo'), status = h('p', 'dim', 'Checking for resume.pdf…');
    paper.setAttribute('aria-hidden', 'true'); paper.append(h('i', 'rl rl-h'), h('i', 'rl'), h('i', 'rl s'), h('i', 'rl'), h('i', 'rl s'), h('i', 'rl'), h('i', 'rl s'));
    info.append(h('h3', 'rname', `${d.profile.name} · Resume`), status); card.append(paper, info); b.append(card, holder);
    const links = () => {
      const r = h('div', 'pacts'), a = h('a', 'pbtn primary') as HTMLAnchorElement, dl = h('a', 'pbtn') as HTMLAnchorElement;
      a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.append(svg(GLYPH.doc, 'currentColor', 1.7), document.createTextNode('Open in a new tab'));
      dl.href = url; dl.download = `${d.profile.name.replace(/\s+/g, '-')}-Resume.pdf`; dl.append(svg(GLYPH.dl, 'currentColor', 1.7), document.createTextNode('Download')); r.append(a, dl); return r;
    };
    void probeResume(url).then((ok) => {
      if (!el.isConnected) return;
      if (ok === false) { status.textContent = 'The resume is not available here yet.'; info.append(h('p', 'dim pnote', 'Owner: put your file at public/resume.pdf in the project and rebuild.')); return; }
      status.textContent = 'PDF · opens in your browser'; info.append(links());
      const obj = h('object', 'pdfobj') as HTMLObjectElement; obj.data = url; obj.type = 'application/pdf'; obj.setAttribute('aria-label', 'Resume (PDF)');
      obj.append(h('p', 'dim pnote', 'Your browser cannot show PDFs inline. Use Open or Download above.')); holder.append(obj);
    });
  });
}
