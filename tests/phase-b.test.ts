import { describe, expect, it, beforeEach } from 'vitest';
import { Fs, FsError, HOME, LIMITS, type Persist } from '../src/desktop/fs';
import { Cli, lex } from '../src/desktop/cli';

let fs: Fs, cli: Cli, opened: string[], notes: string[];
beforeEach(() => { fs = new Fs(); opened = []; notes = []; cli = new Cli(fs, { notify: (t, b) => notes.push(t + '|' + b), open: (a, p) => opened.push(a + ':' + (p ?? '')), exit: () => opened.push('exit'), ps: () => [{ pid: 101, app: 'terminal', ws: 1, state: 'tiled' }], kill: (p) => p === 101 }); });
const sh = (l: string) => cli.run(l);

describe('filesystem', () => {
  it('seeds read-only portfolio files and a writable home', () => {
    expect(fs.read(HOME + '/about.txt')).toContain('Deepak Kumar');
    expect(() => fs.write(HOME + '/about.txt', 'x')).toThrow(/Read-only/);
    expect(() => fs.rm(HOME + '/projects', true)).toThrow(/Read-only/);
    expect(() => fs.write(HOME + '/projects/new.txt', 'x')).toThrow(/Read-only/);
    fs.write(HOME + '/mine.txt', 'hi'); expect(fs.read(HOME + '/mine.txt')).toBe('hi');
  });
  it('resolves ~, . and ..', () => {
    expect(fs.resolve('~/a/../b')).toBe(HOME + '/b'); expect(fs.resolve('../x', '/home/deepak')).toBe('/home/x'); expect(fs.resolve('/../..')).toBe('/');
  });
  it('mkdir, mv, cp, rm behave and refuse bad moves', () => {
    fs.mkdir(HOME + '/d'); fs.write(HOME + '/d/a.txt', 'A'); fs.cp(HOME + '/d', HOME + '/e', true); expect(fs.read(HOME + '/e/a.txt')).toBe('A');
    fs.mv(HOME + '/d/a.txt', HOME + '/e/b.txt'); expect(fs.exists(HOME + '/d/a.txt')).toBe(false); expect(fs.read(HOME + '/e/b.txt')).toBe('A');
    expect(() => fs.mv(HOME + '/e', HOME + '/e/x')).toThrow(/itself/);
    expect(() => fs.rm(HOME + '/e')).toThrow(/rm -r/); fs.rm(HOME + '/e', true); expect(fs.exists(HOME + '/e')).toBe(false);
    expect(() => fs.rm('/')).toThrow(FsError);
  });
  it('enforces size limits', () => {
    expect(() => fs.write(HOME + '/big', 'x'.repeat(LIMITS.fileBytes + 1))).toThrow(/too large/);
    for (let i = 0; i < 7; i++) fs.write(HOME + `/f${i}`, 'x'.repeat(LIMITS.fileBytes));
    expect(() => fs.write(HOME + '/over', 'x'.repeat(LIMITS.fileBytes))).toThrow(/No space/);
  });
  it('emits change events', () => { const seen: string[] = []; fs.on((p) => seen.push(p)); fs.write(HOME + '/n.txt', '1'); expect(seen).toContain(HOME + '/n.txt'); });
  it('persists only visitor files and restores them', async () => {
    let store: Record<string, string> | null = null;
    const p: Persist = { load: async () => store, save: async (f) => { store = f; } };
    const a = new Fs(p); await a.init(); a.mkdir(HOME + '/notes'); a.write(HOME + '/notes/t.txt', 'keep'); await new Promise((r) => setTimeout(r, 250));
    expect(Object.keys(store!)).toContain(HOME + '/notes/t.txt'); expect(Object.keys(store!).some((k) => k.endsWith('about.txt'))).toBe(false);
    const b = new Fs(p); await b.init(); expect(b.read(HOME + '/notes/t.txt')).toBe('keep');
  });
});

describe('shell', () => {
  it('lexes quotes, pipes and redirects', () => {
    expect(lex('echo "a b" | cat >> f').map((t) => t.v)).toEqual(['echo', 'a b', '|', 'cat', '>>', 'f']);
    expect(() => lex('echo "x')).toThrow(/unterminated/);
  });
  it('cd / pwd / ls / prompt', () => {
    sh('cd projects'); expect(sh('pwd').out).toBe(HOME + '/projects\n'); expect(cli.prompt()).toContain('~/projects'); expect(sh('ls').out).toContain('README.md');
    expect(sh('cd nope').err).toMatch(/No such file/); expect(sh('cd ~/about.txt').err).toMatch(/Not a directory/); sh('cd'); expect(cli.cwd).toBe(HOME);
  });
  it('writes, appends and reads with redirects; changes are visible in the fs', () => {
    sh('echo hello > a.txt'); sh('echo world >> a.txt'); expect(sh('cat a.txt').out).toBe('hello\nworld\n'); expect(fs.read(HOME + '/a.txt')).toBe('hello\nworld\n');
    expect(sh('echo x > about.txt').err).toMatch(/Read-only/);
  });
  it('pipes grep, head and wc', () => {
    sh('echo "one\\ntwo" > n.txt'); fs.write(HOME + '/m.txt', 'apple\nbanana\napricot\n');
    expect(sh('cat m.txt | grep ap').out).toBe('apple\napricot\n'); expect(sh('cat m.txt | wc').out.trim()).toMatch(/^3 3 /); expect(sh('cat m.txt | head -n 1').out).toBe('apple\n');
  });
  it('expands globs but not quoted ones', () => {
    sh('touch a.log b.log c.txt'); expect(sh('ls *.log').out.trim().split(/\s+/)).toEqual(['a.log', 'b.log']); expect(sh('echo "*.log"').out).toBe('*.log\n');
    sh('rm *.log'); expect(fs.exists(HOME + '/a.log')).toBe(false);
  });
  it('mkdir -p, cp -r, mv, rm -r, tree, find', () => {
    sh('mkdir -p x/y/z'); sh('touch x/y/z/f.txt'); expect(sh('tree x').out).toMatch(/z\//); expect(sh('find x -name "*.txt"').out.trim()).toBe('x/y/z/f.txt');
    sh('cp -r x x2'); expect(fs.exists(HOME + '/x2/y/z/f.txt')).toBe(true); sh('mv x2 x3'); expect(fs.exists(HOME + '/x3')).toBe(true);
    expect(sh('rm x3').err).toMatch(/rm -r/); expect(sh('rm -r x3').err).toBe('');
  });
  it('reports errors instead of throwing, and blocks sudo', () => {
    expect(sh('cat missing').err).toMatch(/No such file/); expect(sh('nope').err).toMatch(/not found/); expect(sh('sudo ls').err).toMatch(/not available/);
    expect(sh('echo > ').err).toMatch(/syntax/);
  });
  it('hooks: notify-send, edit, open, exit, clear', () => {
    sh('notify-send Hi there'); expect(notes).toEqual(['Hi|there']);
    sh('edit a.txt'); sh('open projects'); expect(opened).toEqual([`editor:${HOME}/a.txt`, `files:${HOME}/projects`]); sh('exit'); expect(opened.pop()).toBe('exit'); expect(sh('clear').clear).toBe(true);
  });
  it('tab completion for commands and paths', () => {
    expect(cli.complete('neo').line).toBe('neofetch '); expect(cli.complete('cd proj').line).toBe('cd projects/'); expect(cli.complete('cat ').options.length).toBeGreaterThan(1);
    expect(cli.complete('cat zzz').options).toEqual([]);
  });
  it('terminal and files share one filesystem (AC-08)', () => { sh('mkdir shared'); sh('echo hi > shared/t.txt'); expect(fs.ls(HOME + '/shared').map((n) => n.name)).toEqual(['t.txt']); });
});

