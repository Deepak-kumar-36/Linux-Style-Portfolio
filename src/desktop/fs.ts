import { seedFiles } from './portfolio';

/** Virtual filesystem (Phase B). Pure tree + a tiny event bus; persistence is pluggable (IndexedDB in the browser, memory in tests). */
export type NodeKind = 'file' | 'dir';
export interface FsNode { kind: NodeKind; name: string; data?: string; kids?: Map<string, FsNode>; ro?: boolean; mtime: number }
export interface Persist { load(): Promise<Record<string, string> | null>; save(files: Record<string, string>): Promise<void> }
export const USER = 'deepak';
export const HOME = '/home/deepak';
export const LIMITS = { fileBytes: 256 * 1024, totalBytes: 2 * 1024 * 1024, nodes: 500 };

export class FsError extends Error { constructor(public code: string, msg: string) { super(msg); } }
const fail = (code: string, p: string, what: string): never => { throw new FsError(code, `${p}: ${what}`); };

/** Seed content: read-only portfolio files, generated from src/content/*.json (see portfolio.ts). */
export const SEED: Record<string, string> = seedFiles();

export class Fs {
  root: FsNode = { kind: 'dir', name: '', kids: new Map(), mtime: 0 };
  private subs = new Set<(path: string) => void>();
  private timer: ReturnType<typeof setTimeout> | undefined;
  constructor(private persist: Persist | null = null) { this.seed(); }

  /** Normalise against a cwd: handles ~, ., .., and repeated slashes. */
  resolve(p: string, cwd = HOME): string {
    if (p === '~' || p.startsWith('~/')) p = HOME + p.slice(1);
    const parts = (p.startsWith('/') ? p : cwd + '/' + p).split('/'), out: string[] = [];
    for (const s of parts) { if (!s || s === '.') continue; if (s === '..') out.pop(); else out.push(s); }
    return '/' + out.join('/');
  }
  private walk(path: string): FsNode | null {
    let n: FsNode | undefined = this.root;
    for (const s of path.split('/').filter(Boolean)) { if (n.kind !== 'dir') return null; n = n.kids!.get(s); if (!n) return null; }
    return n;
  }
  private parent(path: string): { dir: FsNode; name: string } {
    const i = path.lastIndexOf('/'), dir = this.walk(path.slice(0, i) || '/'), name = path.slice(i + 1);
    if (!dir) return fail('ENOENT', path, 'No such file or directory');
    if (dir!.kind !== 'dir') return fail('ENOTDIR', path, 'Not a directory');
    if (!name) return fail('EINVAL', path, 'Invalid path');
    return { dir: dir!, name };
  }
  private touch(path: string) { if (!this.loading) this.subs.forEach((f) => f(path)); this.schedule(); }   // while restoring saved files, init() emits one '/' event at the end instead

  exists(p: string) { return !!this.walk(p); }
  stat(p: string): FsNode { return this.walk(p) ?? fail('ENOENT', p, 'No such file or directory'); }
  isDir(p: string) { return this.walk(p)?.kind === 'dir'; }
  ls(p: string): FsNode[] {
    const n = this.stat(p); if (n.kind !== 'dir') return fail('ENOTDIR', p, 'Not a directory');
    return [...n.kids!.values()].sort((a, b) => (a.kind === b.kind ? a.name.localeCompare(b.name) : a.kind === 'dir' ? -1 : 1));
  }
  read(p: string): string { const n = this.stat(p); return n.kind === 'dir' ? fail('EISDIR', p, 'Is a directory') : n.data ?? ''; }
  /** True if the path or any ancestor is read-only (seeded). */
  isRo(p: string): boolean { let n: FsNode | undefined = this.root; for (const s of p.split('/').filter(Boolean)) { n = n?.kids?.get(s); if (!n) return false; if (n.ro) return true; } return false; }

  mkdir(p: string, parents = false) {
    if (this.exists(p)) { if (parents && this.isDir(p)) return; return fail('EEXIST', p, 'File exists'); }
    if (parents) { const up = p.slice(0, p.lastIndexOf('/')) || '/'; if (!this.exists(up)) this.mkdir(up, true); }
    const { dir, name } = this.parent(p);
    if (this.isRo(dir === this.root ? '/' : p.slice(0, p.lastIndexOf('/')))) return fail('EROFS', p, 'Read-only file system');
    if (this.count() >= LIMITS.nodes) return fail('ENOSPC', p, 'Too many files');
    dir.kids!.set(name, { kind: 'dir', name, kids: new Map(), mtime: Date.now() }); this.touch(p);
  }
  write(p: string, data: string, append = false) {
    const ex = this.walk(p);
    if (ex?.kind === 'dir') return fail('EISDIR', p, 'Is a directory');
    if (this.isRo(p)) return fail('EROFS', p, 'Read-only file system');
    const { dir, name } = this.parent(p), next = append && ex ? (ex.data ?? '') + data : data;
    if (this.isRo(p.slice(0, p.lastIndexOf('/')) || '/')) return fail('EROFS', p, 'Read-only file system');
    if (new TextEncoder().encode(next).length > LIMITS.fileBytes) return fail('EFBIG', p, 'File too large (256 KB max)');
    if (!ex && this.count() >= LIMITS.nodes) return fail('ENOSPC', p, 'Too many files');
    if (this.bytes() - (ex?.data?.length ?? 0) + next.length > LIMITS.totalBytes) return fail('ENOSPC', p, 'No space left (2 MB max)');
    dir.kids!.set(name, { kind: 'file', name, data: next, mtime: Date.now() }); this.touch(p);
  }
  rm(p: string, recursive = false) {
    const n = this.stat(p); if (p === '/') return fail('EPERM', p, 'Operation not permitted');
    if (this.isRo(p)) return fail('EROFS', p, 'Read-only file system');
    if (n.kind === 'dir' && n.kids!.size && !recursive) return fail('ENOTEMPTY', p, 'Is a directory (use rm -r)');
    this.parent(p).dir.kids!.delete(n.name); this.touch(p);
  }
  mv(a: string, b: string) {
    if (this.isRo(a)) return fail('EROFS', a, 'Read-only file system');
    if (b === a || b.startsWith(a + '/')) return fail('EINVAL', b, 'Cannot move into itself');
    const n = this.stat(a); if (this.isDir(b)) b = b === '/' ? '/' + n.name : b + '/' + n.name;
    if (this.exists(b)) return fail('EEXIST', b, 'File exists');
    const { dir, name } = this.parent(b); if (this.isRo(b.slice(0, b.lastIndexOf('/')) || '/')) return fail('EROFS', b, 'Read-only file system');
    this.parent(a).dir.kids!.delete(n.name); n.name = name; dir.kids!.set(name, n); this.touch(a); this.touch(b);
  }
  cp(a: string, b: string, recursive = false) {
    const n = this.stat(a); if (this.isDir(b)) b = (b === '/' ? '' : b) + '/' + n.name;
    if (n.kind === 'dir') {
      if (!recursive) return fail('EISDIR', a, 'is a directory (use cp -r)');
      if (b === a || b.startsWith(a + '/')) return fail('EINVAL', b, 'Cannot copy into itself');
      this.mkdir(b); for (const k of n.kids!.values()) this.cp((a === '/' ? '' : a) + '/' + k.name, b + '/' + k.name, true);
    } else this.write(b, n.data ?? '');
  }
  /** Depth-first list of all paths under p (for find / tree). */
  all(p = '/'): string[] { const out: string[] = []; const go = (path: string, n: FsNode) => { out.push(path); if (n.kind === 'dir') for (const k of this.ls(path)) go((path === '/' ? '' : path) + '/' + k.name, k); }; go(p, this.stat(p)); return out; }
  count(): number { return this.all().length; }
  bytes(): number { let t = 0; for (const p of this.all()) { const n = this.walk(p)!; if (n.kind === 'file') t += n.data?.length ?? 0; } return t; }

  on(fn: (path: string) => void) { this.subs.add(fn); return () => this.subs.delete(fn); }

  // ---- persistence: only visitor files (not seeded, not read-only) are saved ----
  private seed() {
    for (const [p, d] of Object.entries(SEED)) { this.mkdir(p.slice(0, p.lastIndexOf('/')), true); this.write(p, d); }
    const mark = (n: FsNode) => { n.ro = true; n.kids?.forEach(mark); };
    for (const r of ['/README.md', '/about.txt', '/projects', '/portfolio']) mark(this.walk(HOME + r)!);
    // the home directory itself stays writable so visitors can create files next to the seeded ones
    for (const d of [HOME + '/Documents']) this.mkdir(d, true);
    this.subs.clear();
  }
  userFiles(): Record<string, string> {
    const out: Record<string, string> = {};
    for (const p of this.all()) { const n = this.walk(p)!; if (this.isRo(p) || p === '/') continue; out[p] = n.kind === 'dir' ? '\0dir' : n.data ?? ''; }
    return out;
  }
  async init() {
    this.loading = true;
    const saved = await this.persist?.load().catch(() => null);
    if (saved) for (const k of Object.keys(saved)) if (k === '/home/user' || k.startsWith('/home/user/')) { saved[HOME + k.slice(10)] = saved[k]; delete saved[k]; }   // files saved before the account was renamed
    if (saved) for (const p of Object.keys(saved).sort()) { try { if (this.exists(p)) { if (saved[p] !== '\0dir' && !this.isRo(p) && !this.isDir(p)) this.write(p, saved[p]); continue; } if (saved[p] === '\0dir') this.mkdir(p, true); else { this.mkdir(p.slice(0, p.lastIndexOf('/')) || '/', true); this.write(p, saved[p]); } } catch { /* skip bad entries */ } }
    this.loading = false; this.subs.forEach((f) => f('/'));
  }
  private loading = false;
  private schedule() { if (!this.persist || this.loading) return; clearTimeout(this.timer); this.timer = setTimeout(() => { void this.persist!.save(this.userFiles()).catch(() => undefined); }, 150); }
}

/** IndexedDB persistence with a single record. Falls back silently if IndexedDB is blocked. */
export const idbPersist = (): Persist => {
  const open = () => new Promise<IDBDatabase>((res, rej) => { const r = indexedDB.open('workstation-fs', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  return {
    async load() { const db = await open(); return new Promise((res, rej) => { const q = db.transaction('kv').objectStore('kv').get('files'); q.onsuccess = () => res((q.result as Record<string, string>) ?? null); q.onerror = () => rej(q.error); }); },
    async save(files) { const db = await open(); return new Promise<void>((res, rej) => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(files, 'files'); t.oncomplete = () => res(); t.onerror = () => rej(t.error); }); },
  };
};
