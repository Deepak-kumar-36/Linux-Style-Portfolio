import { mountMe } from './apps-me';
import { SHORTCUTS } from './shortcuts';
import type { System } from './system';
import { mountEditor, mountFiles, mountTerminal } from './apps-fs';
import { mountAbout, mountAchievements, mountContact, mountEducation, mountExperience, mountProjects, mountResume, mountSkills } from './apps-portfolio';
import { mountMusic } from './apps-music';
import { WALLPAPERS, renderWallpaper } from './wallpaper';

/** Application registry: the single source of truth for launcher, dock and window rules (PRD 11.4). */
export interface AppCtx { windowId: number; arg?: string; focusWindow: () => void; close: () => void; navigate: (appId: string) => void; sys: System }
export interface AppDef {
  id: string;
  title: string;
  category: string;
  keywords: string;
  single?: boolean;                    // opening it again focuses the open window instead of making a second one
  floating?: boolean;                  // default window rule
  size: { w: number; h: number };      // default window size (floating windows; every window on the classic desktop)
  hidden?: boolean;                    // a section of the About window: not listed on the dock or in the launcher
  desk?: number;                       // position on the classic desktop (icon order, column by column); absent = not on the desktop
  mount: (el: HTMLElement, ctx: AppCtx) => void | (() => void);
}

const h = (tag: string, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

function mountWallpapers(el: HTMLElement, ctx: AppCtx) {
  const root = h('div', 'app-pad'), grid = h('div', 'wallgrid');
  root.append(h('h2', '', 'Wallpapers'), h('p', 'dim', 'Generated in your browser. The accent colour is extracted from the picture and re-themes the desktop.'), grid); el.append(root);
  const paint = () => {
    grid.textContent = '';
    for (const wp of WALLPAPERS) {
      const b = h('button', 'wallitem' + (ctx.sys.settings.wallpaper === wp.id ? ' on' : '')), img = new Image(); let accent = '#888';
      b.setAttribute('aria-pressed', String(ctx.sys.settings.wallpaper === wp.id));
      try { const r = renderWallpaper(wp.id, 320, 180); img.src = r.url; accent = r.accent; } catch { /* no canvas */ }
      img.alt = ''; const label = h('span'), dot = h('i', 'dot'); dot.style.background = accent; label.append(dot, document.createTextNode(wp.name));
      b.append(img, label); b.onclick = () => ctx.sys.set('wallpaper', wp.id); grid.append(b);
    }
  };
  paint(); return ctx.sys.subscribe(paint);
}

export const APPS: AppDef[] = [
  { id: 'me', title: 'About Me', category: 'Portfolio', keywords: 'about education skills projects experience achievements resume contact portfolio', single: true, size: { w: 920, h: 580 }, desk: 0, mount: mountMe },
  { id: 'terminal', title: 'Terminal', category: 'System', keywords: 'shell console cli', size: { w: 640, h: 400 }, desk: 2, mount: mountTerminal },
  { id: 'wallpapers', title: 'Wallpapers', category: 'System', keywords: 'background theme accent colour color', size: { w: 640, h: 440 }, desk: 4, mount: mountWallpapers },
  { id: 'files', title: 'Files', category: 'System', keywords: 'file manager folders', size: { w: 680, h: 440 }, desk: 1, mount: mountFiles },
  { id: 'editor', title: 'Editor', category: 'System', keywords: 'text edit notes', size: { w: 620, h: 440 }, mount: mountEditor },
  { id: 'music', title: 'Spotify', category: 'Media', keywords: 'music songs playlist audio', single: true, floating: true, size: { w: 900, h: 600 }, desk: 3, mount: mountMusic },
  { id: 'about', title: 'About', category: 'Portfolio', keywords: 'me profile bio deepak who', single: true, size: { w: 800, h: 580 }, hidden: true, mount: mountAbout },
  { id: 'projects', title: 'Projects', category: 'Portfolio', keywords: 'work portfolio verta trinetra kisan railmind zommy github', single: true, size: { w: 920, h: 610 }, hidden: true, mount: mountProjects },
  { id: 'skills', title: 'Skills', category: 'Portfolio', keywords: 'languages tools technologies stack learning', single: true, size: { w: 820, h: 590 }, hidden: true, mount: mountSkills },
  { id: 'experience', title: 'Experience', category: 'Portfolio', keywords: 'leadership ambassador hackathon gssoc community roles', single: true, size: { w: 820, h: 600 }, hidden: true, mount: mountExperience },
  { id: 'education', title: 'Education', category: 'Portfolio', keywords: 'university school degree cgpa btech class marks', single: true, size: { w: 760, h: 560 }, hidden: true, mount: mountEducation },
  { id: 'achievements', title: 'Achievements', category: 'Portfolio', keywords: 'certificates certifications awards selected', single: true, size: { w: 780, h: 540 }, hidden: true, mount: mountAchievements },
  { id: 'contact', title: 'Contact', category: 'Portfolio', keywords: 'email mail linkedin github hire message reach', single: true, size: { w: 740, h: 620 }, hidden: true, mount: mountContact },
  { id: 'resume', title: 'Resume', category: 'Portfolio', keywords: 'cv pdf download', single: true, size: { w: 800, h: 620 }, hidden: true, mount: mountResume },
  {
    id: 'keys', title: 'Keyboard Shortcuts', category: 'System', keywords: 'help shortcuts cheatsheet', floating: true, size: { w: 500, h: 460 },
    mount: (el) => {
      const b = h('div', 'app-pad'); b.append(h('h2', '', 'Keyboard Shortcuts'), h('p', 'dim', 'Hold Alt. Alt + drag moves a window, Alt + right-drag resizes it.'));
      const t = h('div', 'kb'); SHORTCUTS.forEach((x) => t.append(h('kbd', '', x.keys), h('span', 'dim', x.label))); b.append(t); el.append(b);
    },
  },
];
export const appById = (id: string) => APPS.find((a) => a.id === id);
/** The apps that have an icon on the classic desktop, in icon order. */
export const DESKTOP_APPS = APPS.filter((a) => a.desk !== undefined).sort((a, b) => a.desk! - b.desk!);
