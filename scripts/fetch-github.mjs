// Saves a snapshot of a public GitHub contribution calendar to src/content/github.json.
// Usage: npm run fetch:github            (uses githubUser from src/content/profile.json)
//        node scripts/fetch-github.mjs <username>
// Needs network and Node 18+. Run it again before each deploy to refresh the heatmap.
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const profile = JSON.parse(readFileSync(new URL('src/content/profile.json', root), 'utf8'));
const user = process.argv[2] || profile.contact.githubUser;
const res = await fetch(`https://github.com/users/${user}/contributions`, { headers: { 'user-agent': 'workstation-portfolio' } });
if (!res.ok) { console.error(`GitHub answered ${res.status} for ${user}`); process.exit(1); }
const html = await res.text();

// tooltips: <tool-tip for="contribution-day-component-0-0">3 contributions on ...</tool-tip>
const tips = new Map();
for (const m of html.matchAll(/<tool-tip[^>]*\sfor="([^"]+)"[^>]*>\s*([^<]*?)\s*<\/tool-tip>/g)) {
  const n = /^(\d+)\s+contribution/.exec(m[2]); tips.set(m[1], n ? Number(n[1]) : 0);
}
const days = [];
for (const m of html.matchAll(/<td\b[^>]*>/g)) {
  const t = m[0], date = /data-date="(\d{4}-\d{2}-\d{2})"/.exec(t)?.[1];
  if (!date) continue;
  const level = Number(/data-level="(\d)"/.exec(t)?.[1] ?? 0), id = /\sid="([^"]+)"/.exec(t)?.[1];
  days.push({ date, count: id && tips.has(id) ? tips.get(id) : level, level });
}
if (!days.length) { console.error('No contribution cells found. GitHub may have changed its page.'); process.exit(1); }
days.sort((a, b) => a.date.localeCompare(b.date));
const total = days.reduce((s, d) => s + d.count, 0);
writeFileSync(new URL('src/content/github.json', root), JSON.stringify({ user, fetchedAt: new Date().toISOString(), total, days }) + '\n');
console.log(`Saved ${days.length} days, ${total} contributions for ${user}.`);
