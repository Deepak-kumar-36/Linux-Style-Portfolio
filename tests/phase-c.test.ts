import { beforeEach, describe, expect, it } from 'vitest';
import { Fs, HOME } from '../src/desktop/fs';
import { Cli } from '../src/desktop/cli';
import { BUNDLED, PF_DIR, loadPortfolio, mailtoUrl, safeHref, seedFiles } from '../src/desktop/portfolio';
import { PORTFOLIO_APPS } from '../src/desktop/apps-portfolio';
import { APPS } from '../src/desktop/apps';

let fs: Fs, cli: Cli;
beforeEach(() => { fs = new Fs(); cli = new Cli(fs, { notify: () => undefined, open: () => undefined, exit: () => undefined, ps: () => [], kill: () => false }); });

describe('portfolio content', () => {
  it('has the five projects, in order, with the two unfinished ones marked and unlinked', () => {
    expect(BUNDLED.projects.map((p) => p.name)).toEqual(['VERTA', 'TriNetra', 'Kisan Sahayak', 'RAILMIND', 'Zommy']);
    expect(new Set(BUNDLED.projects.map((p) => p.id)).size).toBe(5);
    const dev = BUNDLED.projects.filter((p) => p.status === 'in-development');
    expect(dev.map((p) => p.name)).toEqual(['Kisan Sahayak', 'Zommy']);
    for (const p of dev) expect(p.links).toHaveLength(0);
    for (const p of BUNDLED.projects) { expect(p.problem.length).toBeGreaterThan(20); expect(p.solution.length).toBeGreaterThan(20); expect(p.stack.length).toBeGreaterThan(0); }
  });
  it('every link is https and passes the safe-link check', () => {
    const urls = [...BUNDLED.projects.flatMap((p) => p.links.map((l) => l.url)), BUNDLED.profile.contact.github, BUNDLED.profile.contact.linkedin];
    expect(urls.length).toBeGreaterThan(5);
    for (const u of urls) { expect(u.startsWith('https://')).toBe(true); expect(safeHref(u)).not.toBeNull(); }
    expect(BUNDLED.projects[0].links.map((l) => l.url)).toEqual(['https://github.com/Deepak-kumar-36/Verta', 'https://verta-backend-ccfb.onrender.com']);
    expect(BUNDLED.projects[3].links[0].url).toBe('https://rail--mind.vercel.app');
  });
  it('keeps "technical exposure" separate from claimed skills', () => {
    const claimed = BUNDLED.skills.groups.flatMap((g) => g.items);
    for (const x of BUNDLED.skills.exposure.items) expect(claimed).not.toContain(x);
    expect(BUNDLED.skills.exposure.note).toMatch(/not claimed as independent proficiencies/);
    expect(claimed).toContain('Python'); expect(claimed).toContain('Linux (Arch Linux)');
  });
  it('carries the profile, education and contact details exactly', () => {
    const p = BUNDLED.profile;
    expect(p.name).toBe('Deepak Kumar'); expect(p.contact.email).toBe('deepakkumarsaha37@gmail.com'); expect(p.contact.githubUser).toBe('Deepak-kumar-36');
    expect(p.education.map((e) => e.details.join(' '))).toEqual(['Current CGPA: 8.81', 'Board: JAC Percentage: 82.6%', 'Board: ICSE Percentage: 91.4%']);
    expect(BUNDLED.achievements).toHaveLength(1); expect(BUNDLED.experience).toHaveLength(3);
  });
});

describe('portfolio in the filesystem', () => {
  it('is seeded read-only and matches the bundled content', () => {
    expect(JSON.parse(fs.read(`${PF_DIR}/projects.json`))).toEqual(BUNDLED.projects);
    expect(() => fs.write(`${PF_DIR}/projects.json`, '[]')).toThrow(/Read-only/);
    expect(() => fs.rm(PF_DIR, true)).toThrow(/Read-only/);
    expect(() => fs.write(`${PF_DIR}/new.txt`, 'x')).toThrow(/Read-only/);
    expect(fs.read(HOME + '/projects/verta.md')).toMatch(/Problem:/);
    expect(fs.read(HOME + '/projects/zommy.md')).toMatch(/not publicly available yet/);
    fs.write(HOME + '/mine.txt', 'still writable'); expect(fs.read(HOME + '/mine.txt')).toBe('still writable');
  });
  it('works from the terminal', () => {
    expect(JSON.parse(cli.run('cat ~/portfolio/profile.json').out).name).toBe('Deepak Kumar');
    expect(cli.run('ls projects').out).toMatch(/verta\.md/); expect(cli.run('grep -r Godot projects').out + cli.run('cat projects/zommy.md').out).toMatch(/Godot Engine 4\.4/);
    expect(cli.run('cat about.txt').out).toMatch(/GitHub:\s+https:\/\/github\.com\/Deepak-kumar-36/);
  });
  it('seed files stay small enough to leave room for visitor files', () => {
    const total = Object.values(seedFiles()).reduce((n, s) => n + s.length, 0); expect(total).toBeLessThan(40_000);
  });
  it('loadPortfolio reads the files and falls back to bundled content on bad data', () => {
    expect(loadPortfolio(fs).projects).toHaveLength(5);
    const broken = { read: (p: string) => (p.endsWith('projects.json') ? '{oops' : p.endsWith('skills.json') ? '[]' : p.endsWith('experience.json') ? '{}' : '') };
    const d = loadPortfolio(broken);
    expect(d.projects).toEqual(BUNDLED.projects); expect(d.skills).toEqual(BUNDLED.skills); expect(d.experience).toEqual(BUNDLED.experience); expect(d.profile).toEqual(BUNDLED.profile);
    expect(loadPortfolio({ read: () => { throw new Error('gone'); } }).achievements).toEqual(BUNDLED.achievements);
  });
});

describe('safe links and the contact form', () => {
  it('only https and mailto become links', () => {
    expect(safeHref('https://github.com/x')).toBe('https://github.com/x'); expect(safeHref('mailto:a@b.co')).toBe('mailto:a@b.co');
    for (const bad of ['javascript:alert(1)', 'JaVaScRiPt:alert(1)', 'data:text/html,<script>', 'http://insecure.example', 'ftp://x', 'not a url', '', '//evil.example']) expect(safeHref(bad)).toBeNull();
  });
  it('mailtoUrl always targets the fixed address and encodes everything', () => {
    const u = mailtoUrl('me@example.com', 'Hi & bye', 'Line1\nLine2 & <b>', 'Ann <ann@x.io>');
    expect(u.startsWith('mailto:me@example.com?subject=')).toBe(true);
    expect(u).toMatch(/subject=Hi%20%26%20bye/); expect(u).toMatch(/Line1%0ALine2%20%26%20%3Cb%3E/); expect(u).toMatch(/From%3A%20Ann/);
    expect(u.slice('mailto:me@example.com?'.length)).not.toMatch(/[<> \n]/);
    expect(mailtoUrl('me@example.com', 'x', 'y'.repeat(5000)).length).toBeLessThan(1700);
    expect(mailtoUrl('me@example.com', 'x'.repeat(500), 'm')).toMatch(/subject=x{150}&/);
    expect(decodeURIComponent(mailtoUrl('me@example.com', 's', '  hello  ').split('body=')[1])).toBe('hello');
  });
});

describe('desktop integration', () => {
  it('registers all seven portfolio apps as single-instance', () => {
    expect(PORTFOLIO_APPS.map(([id]) => id)).toEqual(['about', 'projects', 'skills', 'experience', 'education', 'achievements', 'contact', 'resume']);
    for (const [id] of PORTFOLIO_APPS) { const a = APPS.find((x) => x.id === id); expect(a?.single).toBe(true); expect(a?.category).toBe('Portfolio'); }
  });
  it('head accepts -3, -n 3, -n3 and files', () => {
    fs.write(HOME + '/m.txt', 'a\nb\nc\nd\n');
    expect(cli.run('cat m.txt | head -3').out).toBe('a\nb\nc\n'); expect(cli.run('head -n 2 m.txt').out).toBe('a\nb\n'); expect(cli.run('head -n1 m.txt').out).toBe('a\n');
    expect(cli.run('head m.txt').out).toBe('a\nb\nc\nd\n'); expect(cli.run('cat m.txt | head -0').out).toBe(''); expect(cli.run('head -n x m.txt').err).toMatch(/invalid number/);
    expect(cli.run('head nope.txt').err).toMatch(/No such file/); expect(cli.run('cat ~/portfolio/profile.json | head -3').out.split('\n').filter(Boolean)).toHaveLength(3);
  });
});
