import * as THREE from 'three';
import { SCREEN_H, SCREEN_W } from './laptop';
import { solveHomography, toMatrix3d, type Pt } from './homography';

/** Pins a live DOM element onto the laptop display. The element sits *behind* the WebGL canvas, which is punched
 *  transparent over the screen, so the real DOM desktop is visible through the 3D display with correct occlusion. */
export class ScreenBridge {
  /** When true the element is simply a full-viewport page (desktop mode); no 3D transform is applied. */
  full = false;
  /** Scale applied to the page when it fills the viewport (desktop mode). */
  fullScale = 1;
  /** What the last update() saw; shown by the ?debug overlay. */
  info = { facing: true, ok: true, hidden: false };
  private lw = 1024; private lh = 576;
  private corners = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, y]) => new THREE.Vector3((x * SCREEN_W) / 2, (y * SCREEN_H) / 2, 0));
  private v = new THREE.Vector3(); private n = new THREE.Vector3(); private c = new THREE.Vector3();
  constructor(private el: HTMLElement, private screen: THREE.Object3D, private cam: THREE.PerspectiveCamera) {}

  setLogical(w: number, h: number) { this.lw = w; this.lh = h; this.el.style.width = w + 'px'; this.el.style.height = h + 'px'; }

  /** Call once per frame after the camera has moved. Returns false when the display is not visible from here. */
  update(): boolean {
    if (this.full) { this.el.style.transform = this.fullScale === 1 ? 'none' : `scale(${this.fullScale})`; this.el.style.visibility = 'visible'; return true; }
    this.screen.updateWorldMatrix(true, false);
    this.c.setFromMatrixPosition(this.screen.matrixWorld);
    this.n.set(0, 0, 1).transformDirection(this.screen.matrixWorld);
    const facing = this.n.dot(this.v.subVectors(this.cam.position, this.c)) > 0;
    const dst: Pt[] = []; let ok = facing;
    for (const k of this.corners) {
      this.v.copy(k).applyMatrix4(this.screen.matrixWorld).project(this.cam);
      if (this.v.z >= 1) ok = false;
      dst.push([(this.v.x * 0.5 + 0.5) * innerWidth, (-this.v.y * 0.5 + 0.5) * innerHeight]);
    }
    const src: Pt[] = [[0, 0], [this.lw, 0], [this.lw, this.lh], [0, this.lh]];
    const h = ok ? solveHomography(src, dst) : null;
    this.info = { facing, ok, hidden: !h };
    if (!h) { this.el.style.visibility = 'hidden'; return false; }
    this.el.style.visibility = 'visible'; this.el.style.transform = toMatrix3d(h); return true;
  }
}
