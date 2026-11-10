import * as THREE from 'three';
import { SCREEN_H, SCREEN_W } from './laptop';

export interface Pose { th: number; ph: number; r: number; t: THREE.Vector3 }

/** Orbit camera with eased "goal" pose; presets and the head-on screen pose. */
export class Rig {
  cur: Pose; goal: Pose;
  smooth: number;
  constructor(public cam: THREE.PerspectiveCamera, start: Pose, reduced: boolean) {
    this.cur = { ...start, t: start.t.clone() }; this.goal = { ...start, t: start.t.clone() };
    this.smooth = reduced ? 1 : 0.12;
  }
  aim(p: Pose) { this.goal.th = p.th; this.goal.ph = p.ph; this.goal.r = p.r; this.goal.t.copy(p.t); }
  snap(p: Pose) { this.aim(p); this.cur.th = p.th; this.cur.ph = p.ph; this.cur.r = p.r; this.cur.t.copy(p.t); }
  near() { const c = this.cur, g = this.goal; return Math.abs(c.r - g.r) < 0.06 && Math.abs(c.th - g.th) < 0.01 && Math.abs(c.ph - g.ph) < 0.01 && c.t.distanceTo(g.t) < 0.03; }
  step() {
    const { cur, goal, smooth: s, cam } = this;
    cur.th += (goal.th - cur.th) * s; cur.ph += (goal.ph - cur.ph) * s; cur.r += (goal.r - cur.r) * s; cur.t.lerp(goal.t, s);
    cam.position.set(cur.t.x + cur.r * Math.sin(cur.ph) * Math.sin(cur.th), cur.t.y + cur.r * Math.cos(cur.ph), cur.t.z + cur.r * Math.sin(cur.ph) * Math.cos(cur.th));
    cam.lookAt(cur.t); cam.updateMatrixWorld(true);
  }
  /** Head-on pose that frames the laptop display; f > 1 backs off. */
  screenPose(screen: THREE.Object3D, f = 1): Pose {
    screen.updateWorldMatrix(true, false);
    const c = new THREE.Vector3(); screen.getWorldPosition(c);
    const n = new THREE.Vector3(0, 0, 1).transformDirection(screen.matrixWorld);
    const t = Math.tan(THREE.MathUtils.degToRad(this.cam.fov / 2));
    return { t: c, th: Math.atan2(n.x, n.z), ph: Math.acos(n.y), r: Math.max((SCREEN_H / 2) / t, (SCREEN_W / 2) / (t * this.cam.aspect)) * f };
  }
}
