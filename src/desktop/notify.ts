/** Notification daemon: apps (including the terminal) push notifications; the shell shows toasts and keeps a history. No DOM. */
export type Urgency = 'low' | 'normal' | 'critical';
export interface Notification { id: number; app: string; title: string; body: string; urgency: Urgency; time: number; toast: boolean; read: boolean }
export interface NotifyInput { app?: string; title: string; body?: string; urgency?: Urgency; ttl?: number }

export class Notifier {
  items: Notification[] = [];                 // history, newest last
  private next = 1; private subs = new Set<() => void>(); private timers = new Map<number, ReturnType<typeof setTimeout>>();
  constructor(private max = 100, private now: () => number = Date.now) {}
  subscribe(fn: () => void) { this.subs.add(fn); return () => this.subs.delete(fn); }
  private emit() { this.subs.forEach((f) => f()); }

  get toasts() { return this.items.filter((n) => n.toast); }
  get unread() { return this.items.filter((n) => !n.read).length; }

  push(i: NotifyInput): number {
    const n: Notification = { id: this.next++, app: i.app ?? 'system', title: i.title, body: i.body ?? '', urgency: i.urgency ?? 'normal', time: this.now(), toast: true, read: false };
    this.items.push(n); if (this.items.length > this.max) this.items.shift();
    const ttl = i.ttl ?? (n.urgency === 'critical' ? 0 : n.urgency === 'low' ? 3000 : 5000);      // 0 = stays until dismissed
    if (ttl > 0) this.timers.set(n.id, setTimeout(() => this.dismissToast(n.id), ttl));
    this.emit(); return n.id;
  }
  /** Hide the toast but keep it in the history. */
  dismissToast(id: number) { const n = this.items.find((x) => x.id === id); if (!n || !n.toast) return; n.toast = false; clearTimeout(this.timers.get(id)); this.timers.delete(id); this.emit(); }
  markAllRead() { if (!this.unread) return; this.items.forEach((n) => (n.read = true)); this.emit(); }
  clear() { this.timers.forEach((t) => clearTimeout(t)); this.timers.clear(); this.items = []; this.emit(); }
}
