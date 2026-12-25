/** Everything search engines and link previews read, built from src/content so it never drifts from the site. Pure: no DOM, no Node. */
import profile from '../content/profile.json';
import projects from '../content/projects.json';
import skills from '../content/skills.json';
import experience from '../content/experience.json';
import achievements from '../content/achievements.json';

export const TITLE = `${profile.name} | Linux-Style OS Portfolio`;
export const DESCRIPTION = `${profile.name}'s portfolio, built as a Linux-style OS desktop. Projects, skills and resume of a Computer Science student at CGC University.`;

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
/** "example.com" or "https://example.com/x" as "https://example.com/x/"; empty when no address is known. */
export const siteUrl = (raw = '') => (raw.trim() ? raw.trim().replace(/^(?!https?:\/\/)/, 'https://').replace(/\/*$/, '/') : '');

function jsonLd(site: string) {
  const c = profile.contact, id = site + '#person';
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': [
    { '@type': 'Person', '@id': id, name: profile.name, description: profile.bio, url: site || undefined,
      image: site ? site + profile.photo : undefined, sameAs: [c.github, c.linkedin, c.instagram],
      affiliation: { '@type': 'CollegeOrUniversity', name: 'CGC University' }, knowsAbout: [...profile.interests, ...skills.groups[0].items] },
    { '@type': 'WebSite', name: TITLE, url: site || undefined, description: DESCRIPTION, author: { '@id': id } },
    { '@type': 'ProfilePage', name: TITLE, url: site || undefined, mainEntity: { '@id': id } },
    ...projects.map((p) => ({ '@type': 'CreativeWork', name: p.name, description: `${p.tagline}. ${p.solution}`, keywords: p.stack.join(', '), creator: { '@id': id } })),
  ] }).replace(/</g, '\\u003c');
}

/** The tags for <head>. Tags that need a full address are left out until one is known. */
export function headTags(site: string, page = ''): string {
  const meta = (k: string, v: string, a = 'name') => `<meta ${a}="${k}" content="${esc(v)}">`;
  return [
    meta('description', DESCRIPTION), meta('author', profile.name), meta('robots', 'index, follow, max-image-preview:large'), meta('theme-color', '#06080a'),
    '<link rel="icon" href="./favicon.svg" type="image/svg+xml">', '<link rel="apple-touch-icon" href="./apple-touch-icon.png">',
    meta('og:type', 'website', 'property'), meta('og:title', TITLE, 'property'), meta('og:description', DESCRIPTION, 'property'), meta('og:site_name', profile.name, 'property'),
    meta('twitter:card', 'summary_large_image'),
    ...(site ? [
      `<link rel="canonical" href="${esc(site + page)}">`, meta('og:url', site + page, 'property'),
      meta('og:image', site + 'og.png', 'property'), meta('og:image:width', '1200', 'property'), meta('og:image:height', '630', 'property'),
      meta('twitter:image', site + 'og.png'),
    ] : []),
    `<script type="application/ld+json">${jsonLd(site)}</script>`,
  ].join('\n');
}

/** The portfolio as plain headings, text and links: for crawlers that do not run JavaScript, and for people without it. */
export function content(): string {
  const a = (url: string, label: string) => `<a href="${esc(url)}">${esc(label)}</a>`;
  const list = (items: string[]) => `<ul>${items.map((t) => `<li>${t}</li>`).join('')}</ul>`;
  const c = profile.contact;
  return [
    `<h1>${esc(profile.name)}</h1>`, `<p>${esc(profile.role)}. This portfolio is built as a Linux-style OS desktop.</p>`, `<p>${esc(profile.bio)}</p>`,
    '<h2>Projects</h2>', ...projects.map((p) => `<h3>${esc(p.name)}: ${esc(p.tagline)}</h3><p>${esc(p.solution)}</p><p>Built with ${esc(p.stack.join(', '))}.</p>` + (p.links.length ? list(p.links.map((l) => a(l.url, `${p.name} ${l.label}`))) : '')),
    '<h2>Skills</h2>', list(skills.groups.map((g) => esc(`${g.title}: ${g.items.join(', ')}`))),
    '<h2>Experience</h2>', ...experience.map((e) => `<h3>${esc([e.title, e.org].filter(Boolean).join(', '))}</h3>` + list(e.points.map(esc))),
    '<h2>Achievements</h2>', list(achievements.map((x) => esc(x.title))),
    '<h2>Education</h2>', list(profile.education.map((e) => esc([e.degree, e.school, e.period].filter(Boolean).join(', ')))),
    '<h2>Contact</h2>', list([a('mailto:' + c.email, c.email), a(c.github, 'GitHub'), a(c.linkedin, 'LinkedIn'), a(c.instagram, 'Instagram'), a('./resume.pdf', 'Resume (PDF)')]),
  ].join('\n');
}

export const indexHtml = (html: string, site: string) => html
  .replace(/<title>.*?<\/title>/, () => `<title>${esc(TITLE)}</title>\n${headTags(site)}`)
  .replace('</body>', () => `<noscript><main style="position:fixed;inset:0;overflow:auto;padding:24px;background:#0b0f0e;color:#eee;font:16px/1.6 sans-serif">\n<style>noscript a{color:#88c0d0}</style>\n<p><a href="./about.html">Read this portfolio as a plain page</a></p>\n${content()}\n</main></noscript>\n</body>`);

export const aboutHtml = (site: string) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>About ${esc(profile.name)}: Projects, Skills and Resume</title>
${headTags(site, 'about.html')}
<style>body{max-width:720px;margin:0 auto;padding:24px 18px 48px;background:#0b0f0e;color:#e6e6e6;font:16px/1.65 system-ui,sans-serif}a{color:#88c0d0}h1,h2,h3{line-height:1.25}h2{margin-top:2em;border-top:1px solid #2a302e;padding-top:1em}</style>
</head>
<body>
<p><a href="./">Open the interactive Linux-style desktop</a></p>
<main>
${content()}
</main>
<p><a href="./privacy.html">Privacy</a></p>
</body>
</html>
`;

/** What the site stores and which outside services it talks to. Keep it true when either changes. */
export const privacyHtml = () => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Privacy | ${esc(profile.name)}</title>
<style>body{max-width:720px;margin:0 auto;padding:24px 18px 48px;background:#0b0f0e;color:#e6e6e6;font:16px/1.65 system-ui,sans-serif}a{color:#88c0d0}h1,h2{line-height:1.25}h2{margin-top:1.8em}</style>
</head>
<body>
<p><a href="./">Back to the desktop</a></p>
<main>
<h1>Privacy</h1>
<p>This portfolio has no accounts, no analytics and no advertising. The contact form opens your own email app; the page itself sends nothing.</p>
<h2>Saved in your browser</h2>
<p>Your settings (wallpaper, light or dark, volume, brightness), files you create on the desktop, Spotify links you add and a short-lived copy of the GitHub activity graph are kept in your own browser. Clearing this site's data removes them.</p>
<h2>Other services</h2>
<ul>
<li><b>GitHub Pages</b> hosts the site and may log technical details such as your IP address. See <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub's privacy statement</a>.</li>
<li><b>Spotify</b>: opening the Spotify app loads Spotify's player, which may set cookies. See <a href="https://www.spotify.com/legal/privacy-policy/">Spotify's privacy policy</a>.</li>
<li><b>github-contributions-api.jogruber.de</b> may be contacted to refresh the GitHub activity graph, and receives your IP address as any web request does.</li>
</ul>
<h2>Questions</h2>
<p><a href="mailto:${esc(profile.contact.email)}">${esc(profile.contact.email)}</a></p>
</main>
</body>
</html>
`;

export const robots = (site: string) => `User-agent: *\nAllow: /\n${site ? `\nSitemap: ${site}sitemap.xml\n` : ''}`;
export const sitemap = (site: string, date: string) => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', 'about.html'].map((p) => `  <url><loc>${esc(site + p)}</loc><lastmod>${date}</lastmod></url>`).join('\n')}\n</urlset>\n`;
