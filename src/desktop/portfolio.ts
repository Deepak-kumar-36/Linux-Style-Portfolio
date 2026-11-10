import profileJson from '../content/profile.json';
import projectsJson from '../content/projects.json';
import skillsJson from '../content/skills.json';
import experienceJson from '../content/experience.json';
import achievementsJson from '../content/achievements.json';

/**
 * Portfolio data (Phase C). The content lives in `src/content/*.json`; at start-up it is seeded into the virtual
 * filesystem as read-only files under `~/portfolio/`, and the portfolio apps read it back from there, so the
 * Terminal (`cat ~/portfolio/projects.json`) and the windows always agree. Pure: no DOM.
 */
export interface Link { label: string; url: string }
export interface Project { id: string; name: string; tagline: string; status?: 'in-development'; problem: string; solution: string; stack: string[]; links: Link[] }
export interface Education { degree: string; school: string; period: string; details: string[] }
export interface Profile { name: string; role: string; bio: string; /** file in public/ (default profile.jpg); initials show until it loads */ photo?: string; interests: string[]; contact: { email: string; linkedin: string; github: string; githubUser: string; instagram?: string; instagramUser?: string }; education: Education[] }
/** URL of the profile picture (public/profile.jpg unless the profile says otherwise). */
export const photoUrl = (p: { photo?: string }) => { try { return new URL(p.photo || 'profile.jpg', document.baseURI).href; } catch { return ''; } };
/** An avatar circle: the photo when public/profile.jpg exists, the initials otherwise. */
export function avatarInto(host: HTMLElement, initials: string, src: string) {
  const t = document.createElement('span'); t.className = 'avini'; t.textContent = initials; host.append(t);
  if (!src) return;
  const img = new Image(); img.alt = ''; img.className = 'avimg'; img.decoding = 'async';
  img.onload = () => { host.classList.add('photo'); }; img.onerror = () => img.remove(); img.src = src; host.append(img);
}
export interface SkillGroup { title: string; items: string[] }
export interface Skills { groups: SkillGroup[]; learning: SkillGroup; exposure: SkillGroup & { note: string } }
export interface Experience { title: string; org: string; period: string; points: string[] }
export interface Achievement { title: string; detail: string }
export interface Portfolio { profile: Profile; projects: Project[]; skills: Skills; experience: Experience[]; achievements: Achievement[] }

export const PF_DIR = '/home/deepak/portfolio';
export const BUNDLED: Portfolio = { profile: profileJson as Profile, projects: projectsJson as Project[], skills: skillsJson as Skills, experience: experienceJson as Experience[], achievements: achievementsJson as Achievement[] };
const FILES: [keyof Portfolio, string][] = [['profile', 'profile.json'], ['projects', 'projects.json'], ['skills', 'skills.json'], ['experience', 'experience.json'], ['achievements', 'achievements.json']];

/** Only https links and mailto addresses are ever turned into clickable links. Everything else renders as plain text. */
export function safeHref(u: string): string | null {
  try { const x = new URL(u); return x.protocol === 'https:' || x.protocol === 'mailto:' ? x.href : null; } catch { return null; }
}

/** Build the mailto: URL for the Contact form. Nothing is sent anywhere: the visitor's own email app opens. */
export function mailtoUrl(to: string, subject: string, message: string, from = ''): string {
  const body = (from.trim() ? `From: ${from.trim()}\n\n` : '') + message.trim();
  return `mailto:${to}?subject=${encodeURIComponent(subject.trim().slice(0, 150))}&body=${encodeURIComponent(body.slice(0, 1500))}`;
}

const list = (a: string[]) => a.map((x) => `- ${x}`).join('\n');
const projectMd = (p: Project) => `# ${p.name}: ${p.tagline}${p.status ? '  [in development]' : ''}\n\nProblem:  ${p.problem}\nSolution: ${p.solution}\n\nTech stack:\n${list(p.stack)}\n\nLinks:\n${p.links.length ? list(p.links.map((l) => `${l.label}: ${l.url}`)) : '- not publicly available yet'}\n`;

/** Files that are seeded (read-only) into the virtual filesystem. */
export function seedFiles(d: Portfolio = BUNDLED): Record<string, string> {
  const out: Record<string, string> = {
    '/home/deepak/README.md': `# ${d.profile.name}: workstation\n\nMy portfolio, as a small Linux desktop in your browser.\n\nTry:\n  cat about.txt\n  ls projects\n  cat projects/verta.md\n  ls portfolio\n\nOpen the launcher with Alt+D, or type "help".\n`,
    '/home/deepak/about.txt': `${d.profile.name}\n${d.profile.role}\n\n${d.profile.bio}\n\nEmail:    ${d.profile.contact.email}\nGitHub:   ${d.profile.contact.github}\nLinkedIn: ${d.profile.contact.linkedin}\n${d.profile.contact.instagram ? `Instagram: ${d.profile.contact.instagram}\n` : ''}`,
    '/home/deepak/projects/README.md': `# Projects\n\n${d.projects.map((p) => `- ${p.id}.md  ${p.name}: ${p.tagline}${p.status ? ' (in development)' : ''}`).join('\n')}\n`,
    [PF_DIR + '/README.md']: '# ~/portfolio\n\nThe data behind the About, Projects, Skills, Experience and Achievements windows.\nThe files are read-only here; they are edited in src/content/ in the source project and rebuilt.\n',
  };
  for (const p of d.projects) out[`/home/deepak/projects/${p.id}.md`] = projectMd(p);
  for (const [k, f] of FILES) out[`${PF_DIR}/${f}`] = JSON.stringify(d[k], null, 2) + '\n';
  return out;
}

/** Read the portfolio back from the filesystem. Any file that is missing or malformed falls back to the bundled copy. */
export function loadPortfolio(fs: { read(p: string): string }): Portfolio {
  const out: Record<string, unknown> = {};
  for (const [k, f] of FILES) { try { const v = JSON.parse(fs.read(`${PF_DIR}/${f}`)); out[k] = v && typeof v === 'object' && Array.isArray(v) === Array.isArray(BUNDLED[k]) ? v : BUNDLED[k]; } catch { out[k] = BUNDLED[k]; } }
  return out as unknown as Portfolio;
}
