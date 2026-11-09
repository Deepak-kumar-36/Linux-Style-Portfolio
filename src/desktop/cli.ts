import { Fs, FsError, HOME, USER } from './fs';
import { loadPortfolio } from './portfolio';

/** Shell engine (Phase B): allow-listed commands over the virtual Fs. No host access, no sudo. Pure and testable. */
export interface CliHost {
  notify(title: string, body: string): void;
  open(app: string, arg?: string): void;
  exit(): void;
  ps(): { pid: number; app: string; ws: number; state: string }[];
  kill(pid: number): boolean;
}
export interface Result { out: string; err: string; clear?: boolean }
interface Tok { v: string; op?: boolean; quoted?: boolean }

export function lex(line: string): Tok[] {
  const t: Tok[] = []; let cur = '', has = false, quoted = false, q = '';
  const push = () => { if (has) t.push({ v: cur, quoted }); cur = ''; has = false; quoted = false; };
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) { if (c === q) q = ''; else cur += c; continue; }
    if (c === '"' || c === "'") { q = c; has = true; quoted = true; continue; }
    if (c === '\\' && i + 1 < line.length) { cur += line[++i]; has = true; continue; }
    if (/\s/.test(c)) { push(); continue; }
    if (c === '|') { push(); t.push({ v: '|', op: true }); continue; }
    if (c === '>') { push(); if (line[i + 1] === '>') { t.push({ v: '>>', op: true }); i++; } else t.push({ v: '>', op: true }); continue; }
    cur += c; has = true;
  }
  if (q) throw new Error('unterminated quote');
  push(); return t;
}

const COMMANDS = ['help', 'clear', 'echo', 'pwd', 'cd', 'ls', 'cat', 'mkdir', 'touch', 'rm', 'cp', 'mv', 'tree', 'find', 'grep', 'head', 'wc', 'whoami', 'date', 'neofetch', 'notify-send', 'edit', 'open', 'history', 'ps', 'kill', 'exit'];
/** Arch logo, padded to one width so the details line up beside it. */
export const ARCH = [
  "                   -`",
  "                  .o+`",
  "                 `ooo/",
  "                `+oooo:",
  "               `+oooooo:",
  "               -+oooooo+:",
  "             `/:-:++oooo+:",
  "            `/++++/+++++++:",
  "           `/++++++++++++++:",
  "          `/+++ooooooooooooo/`",
  "         ./ooosssso++osssssso+`",
  "        .oossssso-````/ossssss+`",
  "       -osssssso.      :ssssssso.",
  "      :osssssss/        osssso+++.",
  "     /ossssssss/        +ssssooo/-",
  "   `/ossssso+/:-        -:/+osssso+-",
  "  `+sso+:-`                 `.-/+oso:",
  " `++:.                           `-/+/",
  " .`                                 `/",
].map((l) => l.padEnd(41));

function neofetch(files: number): string {
  const up = Math.max(1, Math.floor(performance.now() / 60000)), title = `${USER}@workstation`;
  const info = [title, '-'.repeat(title.length), 'OS: Arch Linux x86_64', 'Host: ThinkPad T420', 'Kernel: 6.12.4-arch1-1', `Uptime: ${up} min${up > 1 ? 's' : ''}`, `Files: ${files}`, 'Shell: bash', 'WM: workstation', 'Terminal: workstation-term', 'CPU: Intel i5-2520M (4) @ 2.50GHz', 'GPU: Intel HD Graphics 3000', 'Memory: 1842MiB / 7866MiB'];
  return ARCH.map((l, i) => (l + (info[i - 2] ?? '')).trimEnd()).join('\n');
}

type Node_ = [string, Node_[]?];
/** `tree` with no path: the portfolio itself, drawn as a tree. */
function aboutTree(fs: Fs): string {
  const d = loadPortfolio(fs), leaf = (a: string[]): Node_[] => a.filter(Boolean).map((x) => [x]), c = d.profile.contact;
  const groups = [...d.skills.groups, d.skills.learning, d.skills.exposure];
  const top: Node_[] = [
    ['About', [[d.profile.role], ['Interests', leaf(d.profile.interests)]]],
    ['Education', d.profile.education.map((e): Node_ => [e.degree, leaf([e.school, e.period, ...e.details])])],
    ['Skills', groups.map((g): Node_ => [g.title, leaf(g.items)])],
    ['Projects', d.projects.map((p): Node_ => [p.name + (p.status ? ' (in development)' : ''), leaf([p.tagline, 'Stack: ' + p.stack.join(', ')])])],
    ['Experience', d.experience.map((e): Node_ => [e.title, leaf([e.org, e.period])])],
    ['Achievements', leaf(d.achievements.map((a) => a.title))],
    ['Contact', leaf([`Email: ${c.email}`, `GitHub: ${c.github}`, `LinkedIn: ${c.linkedin}`])],
  ];
  const out = [d.profile.name];
  const go = (nodes: Node_[], pre: string) => nodes.forEach(([name, kids], i) => { const last = i === nodes.length - 1; out.push(pre + (last ? '└── ' : '├── ') + name); if (kids) go(kids, pre + (last ? '    ' : '│   ')); });
  go(top, ''); return out.join('\n');
}

const globRe = (g: string) => new RegExp('^' + g.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$');

export class Cli {
  cwd = HOME; history: string[] = [];
  constructor(public fs: Fs, private host: CliHost) {}

  prompt() { const d = this.cwd === HOME ? '~' : this.cwd.startsWith(HOME + '/') ? '~' + this.cwd.slice(HOME.length) : this.cwd; return `${USER}@workstation ${d} $`; }
  private abs(p: string) { return this.fs.resolve(p, this.cwd); }

  run(line: string): Result {
    const res: Result = { out: '', err: '' }; line = line.trim(); if (!line) return res;
    this.history.push(line);
    let toks: Tok[]; try { toks = lex(line); } catch (e) { return { out: '', err: (e as Error).message + '\n' }; }
    const stages: Tok[][] = [[]]; for (const t of toks) { if (t.op && t.v === '|') stages.push([]); else stages[stages.length - 1].push(t); }
    let input: string | undefined;
    for (let i = 0; i < stages.length; i++) {
      let st = stages[i], redir: { path: string; append: boolean } | null = null;
      const r = st.findIndex((t) => t.op);
      if (r >= 0) { const target = st[r + 1]; if (!target || target.op) return { out: '', err: 'syntax error: missing file after redirect\n' }; redir = { path: target.v, append: st[r].v === '>>' }; st = [...st.slice(0, r), ...st.slice(r + 2)]; }
      if (!st.length) return { out: '', err: 'syntax error: empty command\n' };
      const args = this.expand(st), r2 = this.exec(args[0], args.slice(1), input);
      res.err += r2.err; if (r2.clear) res.clear = true;
      if (redir) { try { this.fs.write(this.abs(redir.path), r2.out, redir.append); } catch (e) { res.err += `${msg(e)}\n`; } input = ''; }
      else input = r2.out;
      if (r2.err && i < stages.length - 1) break;
    }
    res.out = input ?? ''; return res;
  }

  private expand(st: Tok[]): string[] {
    const out: string[] = [];
    for (const t of st) {
      if (!t.quoted && /[*?]/.test(t.v)) {
        const i = t.v.lastIndexOf('/'), dir = i >= 0 ? t.v.slice(0, i + 1) : '', re = globRe(t.v.slice(i + 1));
        let hits: string[] = []; try { hits = this.fs.ls(this.abs(dir || '.')).map((n) => n.name).filter((n) => re.test(n) && (n[0] !== '.' || t.v.slice(i + 1)[0] === '.')).map((n) => dir + n); } catch { /* fall through */ }
        out.push(...(hits.length ? hits : [t.v]));
      } else out.push(t.v);
    }
    return out;
  }

  private exec(cmd: string, a: string[], stdin?: string): Result {
    const o: Result = { out: '', err: '' }, say = (s = '') => { o.out += s + '\n'; }, bad = (s: string) => { o.err += s + '\n'; };
    const flags = a.filter((x) => /^-[a-zA-Z]+$/.test(x)).join(''), rest = a.filter((x) => !/^-[a-zA-Z]+$/.test(x));
    const each = (paths: string[], f: (p: string, raw: string) => void) => { for (const raw of paths) { try { f(this.abs(raw), raw); } catch (e) { bad(`${cmd}: ${msg(e)}`); } } };
    const text = (): string | null => { if (rest.length) { let s = ''; each(rest, (p) => { s += this.fs.read(p); }); return s; } return stdin ?? null; };
    switch (cmd) {
      case 'help': say('files: ls [-la] cd pwd cat mkdir [-p] touch rm [-r] cp [-r] mv tree find grep head wc\ntext:  echo, pipes (|), redirects (> >>), globs (* ?)\nsystem: ps, kill <pid>, notify-send, edit, open, neofetch, whoami, date, history, clear, exit\ntree: my details as a tree · tree <folder>: list files · Tab completes.'); break;
      case 'clear': o.clear = true; break;
      case 'echo': say(a.join(' ')); break;
      case 'pwd': say(this.cwd); break;
      case 'whoami': say(USER); break;
      case 'date': say(new Date().toString()); break;
      case 'history': this.history.forEach((h, i) => say(`${String(i + 1).padStart(4)}  ${h}`)); break;
      case 'ps': { say('  PID  APP         WS  STATE'); for (const p of this.host.ps()) say(`${String(p.pid).padStart(5)}  ${p.app.padEnd(10)}  ${String(p.ws).padStart(2)}  ${p.state}`); break; }
      case 'kill': { const pid = Number(rest[0]); if (!Number.isInteger(pid)) bad('usage: kill <pid>'); else if (!this.host.kill(pid)) bad(`kill: (${pid}) - No such process`); break; }
      case 'exit': this.host.exit(); break;
      case 'cd': try { const p = this.abs(rest[0] ?? '~'); if (!this.fs.isDir(p)) bad(`cd: ${rest[0]}: ${this.fs.exists(p) ? 'Not a directory' : 'No such file or directory'}`); else this.cwd = p; } catch (e) { bad(`cd: ${msg(e)}`); } break;
      case 'ls': {
        const long = flags.includes('l'), all = flags.includes('a'), targets = rest.length ? rest : ['.'];
        each(targets, (p, raw) => {
          const n = this.fs.stat(p); if (targets.length > 1 && n.kind === 'dir') say(raw + ':');
          const list = n.kind === 'dir' ? this.fs.ls(p).filter((k) => all || k.name[0] !== '.') : [n];
          if (!long) { say(list.map((k) => k.name + (k.kind === 'dir' ? '/' : '')).join('  ')); return; }
          for (const k of list) say(`${k.kind === 'dir' ? 'd' : '-'}${this.fs.isRo(k === n ? p : (p === '/' ? '' : p) + '/' + k.name) ? 'r-x' : 'rwx'} ${String(k.kind === 'file' ? k.data?.length ?? 0 : 0).padStart(7)} ${k.name}${k.kind === 'dir' ? '/' : ''}`);
        }); break;
      }
      case 'cat': { if (!rest.length && stdin !== undefined) { o.out = stdin; break; } if (!rest.length) { bad('cat: missing file'); break; } each(rest, (p) => { o.out += this.fs.read(p); }); break; }
      case 'mkdir': if (!rest.length) bad('mkdir: missing operand'); each(rest, (p) => this.fs.mkdir(p, flags.includes('p'))); break;
      case 'touch': if (!rest.length) bad('touch: missing operand'); each(rest, (p) => { if (!this.fs.exists(p)) this.fs.write(p, ''); }); break;
      case 'rm': if (!rest.length) bad('rm: missing operand'); each(rest, (p) => this.fs.rm(p, flags.includes('r') || flags.includes('R'))); break;
      case 'cp': case 'mv': { if (rest.length < 2) { bad(`${cmd}: need source and destination`); break; } const dst = this.abs(rest[rest.length - 1]); if (rest.length > 2 && !this.fs.isDir(dst)) { bad(`${cmd}: target is not a directory`); break; } each(rest.slice(0, -1), (p) => (cmd === 'cp' ? this.fs.cp(p, dst, flags.includes('r') || flags.includes('R')) : this.fs.mv(p, dst))); break; }
      case 'tree': {
        if (!rest.length) { say(aboutTree(this.fs)); break; }
        try {
          const root = this.abs(rest[0] ?? '.'); say(rest[0] ?? '.'); let d = 0, f = 0;
          const go = (p: string, pre: string) => { const kids = this.fs.ls(p); kids.forEach((k, i) => { const last = i === kids.length - 1; say(pre + (last ? '└── ' : '├── ') + k.name + (k.kind === 'dir' ? '/' : '')); if (k.kind === 'dir') { d++; go((p === '/' ? '' : p) + '/' + k.name, pre + (last ? '    ' : '│   ')); } else f++; }); };
          go(root, ''); say(`\n${d} directories, ${f} files`);
        } catch (e) { bad(`tree: ${msg(e)}`); } break;
      }
      case 'find': {
        try { const start = this.abs(rest[0] ?? '.'), nameIdx = a.indexOf('-name'), re = nameIdx >= 0 && a[nameIdx + 1] ? globRe(a[nameIdx + 1]) : null; const base = rest[0] && rest[0] !== a[nameIdx + 1] ? rest[0] : '.'; for (const p of this.fs.all(start)) { if (re && !re.test(p.slice(p.lastIndexOf('/') + 1))) continue; say(p === start ? base : base.replace(/\/$/, '') + p.slice(start === '/' ? 0 : start.length)); } } catch (e) { bad(`find: ${msg(e)}`); } break;
      }
      case 'grep': {
        const pat = rest[0]; if (!pat) { bad('grep: missing pattern'); break; }
        let re: RegExp; try { re = new RegExp(pat, flags.includes('i') ? 'i' : ''); } catch { bad('grep: invalid pattern'); break; }
        const files = rest.slice(1), many = files.length > 1;
        const scan = (s: string, label: string) => s.split('\n').forEach((l) => { if (l && re.test(l)) say((many ? label + ':' : '') + l); });
        if (files.length) each(files, (p, raw) => scan(this.fs.read(p), raw)); else if (stdin !== undefined) scan(stdin, ''); else bad('grep: missing input'); break;
      }
      case 'head': {
        let n = 10; const files: string[] = [];
        for (let i = 0; i < a.length; i++) { const x = a[i]; if (x === '-n') n = Number(a[++i]); else if (/^-n\d+$/.test(x)) n = Number(x.slice(2)); else if (/^-\d+$/.test(x)) n = Number(x.slice(1)); else files.push(x); }
        if (!Number.isInteger(n) || n < 0) { bad('head: invalid number of lines'); break; }
        let s: string | undefined = stdin; if (files.length) { s = ''; each(files, (p) => { s += this.fs.read(p); }); }
        if (s === undefined) { bad('head: missing input'); break; }
        o.out = s === '' || n === 0 ? '' : s.replace(/\n$/, '').split('\n').slice(0, n).join('\n') + '\n'; break;
      }
      case 'wc': { const s = text(); if (s == null) { bad('wc: missing input'); break; } say(`${s.split('\n').length - (s.endsWith('\n') ? 1 : 0)} ${s.split(/\s+/).filter(Boolean).length} ${s.length}`); break; }
      case 'neofetch': say(neofetch(this.fs.count())); break;
      case 'notify-send': if (!rest[0]) bad('usage: notify-send <title> [body]'); else this.host.notify(rest[0], rest.slice(1).join(' ')); break;
      case 'edit': case 'open': { const p = rest[0] ? this.abs(rest[0]) : undefined; try { if (p && this.fs.isDir(p)) this.host.open('files', p); else this.host.open(cmd === 'open' && p && !/\.(txt|md|conf|json)$/.test(p) ? 'files' : 'editor', p); } catch (e) { bad(`${cmd}: ${msg(e)}`); } break; }
      case 'sudo': bad('sudo: not available here. Permission denied.'); break;
      default: bad(`${cmd}: command not found`);
    }
    return o;
  }

  /** Tab completion for the last word: command names first, then paths. Returns the new full line, or candidates to show. */
  complete(line: string): { line: string; options: string[] } {
    const m = line.match(/^(.*?)(\S*)$/)!, head = m[1], word = m[2], first = !head.trim();
    let cands: string[];
    if (first) cands = COMMANDS.filter((c) => c.startsWith(word));
    else {
      const i = word.lastIndexOf('/'), dir = i >= 0 ? word.slice(0, i + 1) : '', part = word.slice(i + 1);
      try { cands = this.fs.ls(this.abs(dir || '.')).filter((n) => n.name.startsWith(part)).map((n) => dir + n.name + (n.kind === 'dir' ? '/' : '')); } catch { cands = []; }
    }
    if (!cands.length) return { line, options: [] };
    let pre = cands[0]; for (const c of cands) while (!c.startsWith(pre)) pre = pre.slice(0, -1);
    return cands.length === 1 ? { line: head + cands[0] + (first || !cands[0].endsWith('/') ? ' ' : ''), options: [] } : { line: head + pre, options: cands };
  }
}
const msg = (e: unknown) => (e instanceof FsError || e instanceof Error ? e.message : String(e));
