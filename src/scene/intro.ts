/**
 * First-person "sit down at the desk" intro: a keyframed camera path.
 * Pure maths (no three.js), so it can be unit-tested. main.ts applies the result to the camera.
 * Units: the room is built at 1 unit = 10 cm (table top is 7.5 high, laptop faces +z).
 */
export type V3 = [number, number, number];
export interface Key { t: number; pos: V3; look: V3; fov: number }
export interface Sample { pos: V3; look: V3; fov: number; done: boolean }

const smooth = (x: number) => x * x * (3 - 2 * x);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** Catmull-Rom through p1..p2 (neighbours p0, p3), k in 0..1. Smooth velocity across keyframes. */
function cr(p0: number, p1: number, p2: number, p3: number, k: number) {
  const k2 = k * k, k3 = k2 * k;
  return 0.5 * (2 * p1 + (-p0 + p2) * k + (2 * p0 - 5 * p1 + 4 * p2 - p3) * k2 + (-p0 + 3 * p1 - 3 * p2 + p3) * k3);
}
const cr3 = (a: V3, b: V3, c: V3, d: V3, k: number): V3 => [cr(a[0], b[0], c[0], d[0], k), cr(a[1], b[1], c[1], d[1], k), cr(a[2], b[2], c[2], d[2], k)];

/**
 * Keys for: standing behind the chair, lowering into the seat, glancing at the keyboard,
 * looking up at the screen, then easing out to the normal orbit view (`end`).
 * `laptop` is the laptop's world position; `end` is the orbit camera position + look target + fov to land on.
 */
export function introKeys(laptop: V3, end: { pos: V3; look: V3; fov: number }): Key[] {
  const [lx, ly, lz] = laptop;
  const eyeZ = lz + 10.4;                       // about where a chair would put your head
  return [
    { t: 0.0, pos: [lx, 13.4, eyeZ + 1.6], look: [lx, ly - 0.5, lz + 3.2], fov: 62 },   // standing, looking down at the table
    { t: 1.5, pos: [lx, 12.3, eyeZ + 0.5], look: [lx, ly + 0.2, lz + 2.4], fov: 60 },   // lowering into the seat
    { t: 2.5, pos: [lx, 11.7, eyeZ], look: [lx, ly + 0.1, lz + 1.1], fov: 58 },         // settled, eyes on the keyboard
    { t: 3.9, pos: [lx, 11.8, eyeZ - 0.2], look: [lx, ly + 1.35, lz - 0.9], fov: 50 },  // eyes lift to the display
    { t: 5.0, pos: [lx + 0.3, 11.9, eyeZ - 0.7], look: [lx, ly + 1.3, lz - 0.9], fov: 44 }, // lean in a touch
    { t: 7.4, pos: end.pos, look: end.look, fov: end.fov },                              // ease out to the orbit view
  ];
}

export function introDuration(keys: Key[]) { return keys[keys.length - 1].t; }

/** Camera state at time `t` seconds. A very small breathing bob is added while seated. */
export function sampleIntro(keys: Key[], t: number): Sample {
  const end = keys[keys.length - 1];
  if (t >= end.t) return { pos: end.pos, look: end.look, fov: end.fov, done: true };
  let i = 0; while (i < keys.length - 2 && t >= keys[i + 1].t) i++;
  const a = keys[i], b = keys[i + 1], p0 = keys[Math.max(0, i - 1)], p3 = keys[Math.min(keys.length - 1, i + 2)];
  const k = smooth(Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))));
  const pos = cr3(p0.pos, a.pos, b.pos, p3.pos, k), look = cr3(p0.look, a.look, b.look, p3.look, k);
  const fov = mix(a.fov, b.fov, k);
  // breathing: fades out towards the end so it lands exactly on the orbit pose
  const w = Math.min(1, t / 1.0) * Math.max(0, 1 - Math.max(0, t - 4.8) / 1.6);
  pos[1] += Math.sin(t * 1.9) * 0.035 * w; look[1] += Math.sin(t * 1.9 + 0.8) * 0.02 * w;
  return { pos, look, fov, done: false };
}

/** Orbit pose -> camera position (same formula as Rig.step). */
export function orbitPos(t: V3, r: number, ph: number, th: number): V3 {
  return [t[0] + r * Math.sin(ph) * Math.sin(th), t[1] + r * Math.cos(ph), t[2] + r * Math.sin(ph) * Math.cos(th)];
}
