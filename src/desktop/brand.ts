/// <reference types="vite/client" />
/** Real brand and technology logos, bundled so they work offline. Marks belong to their owners. */
const URLS = import.meta.glob('../assets/{skills,brand}/*.{svg,png}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const url = (dir: 'skills' | 'brand', file: string) => URLS[`../assets/${dir}/${file}`] ?? '';

const img = (src: string, cls: string) => { const i = document.createElement('img'); i.src = src; i.alt = ''; i.draggable = false; i.className = cls; return i; };

/** Brand marks. GitHub ships a light and a dark version; CSS shows the one that fits the theme. */
export type Brand = 'github' | 'linkedin' | 'gmail';
export const isBrand = (id: string): id is Brand => id === 'github' || id === 'linkedin' || id === 'gmail';
export function brandEl(id: Brand): HTMLElement {
  const e = document.createElement('span'); e.className = 'brand';
  if (id === 'github') e.append(img(url('brand', 'github-white.svg'), 'on-dark'), img(url('brand', 'github-black.svg'), 'on-light'));
  else e.append(img(url('brand', id + '.png'), ''));
  return e;
}

/** A skill or stack name from the content files mapped to the logos it names (none for concepts like "OOP"). */
const TECH: [RegExp, string][] = [
  [/\bpython\b/i, 'python'], [/^c$/i, 'c'], [/c\+\+/i, 'cplusplus'], [/\bjava\b/i, 'java'], [/javascript/i, 'javascript'],
  [/typescript/i, 'typescript'], [/\bhtml/i, 'html5'], [/\bcss/i, 'css3'], [/\bgit\b/i, 'git'], [/github/i, 'github'],
  [/vs ?code|visual studio code/i, 'vscode'], [/arch linux/i, 'archlinux'],
  [/react/i, 'react'], [/three\.?js/i, 'threejs'], [/fastapi/i, 'fastapi'], [/postgres/i, 'postgresql'],
  [/supabase/i, 'supabase'], [/\bvite\b/i, 'vitejs'],
];
export const techIds = (name: string) => TECH.filter(([re]) => re.test(name)).map(([, id]) => id);
/** Logos for a name, on a light plate so dark marks stay readable on the dark desktop. */
export function techIcons(name: string): HTMLElement[] {
  return techIds(name).map((id) => { const p = document.createElement('span'); p.className = 'tech'; p.append(img(url('skills', id + '.svg'), '')); return p; });
}
