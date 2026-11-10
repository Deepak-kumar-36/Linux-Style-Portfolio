import * as THREE from 'three';
import { B, M, cv, part, rbox } from './helpers';
import { TOP } from './room';

export const SCREEN_W = 3.1, SCREEN_H = 1.74;

export interface KeyObj { mesh: THREE.Mesh; y0: number; p: number; t: number; lab: string; code: string }

/** Procedural ThinkPad T420-style laptop. The screen is two meshes: a texture plane (boot/off) and a transparent "hole"
 *  that reveals the live DOM desktop sitting behind the WebGL canvas. */
export function buildLaptop(scene: THREE.Scene, pick: THREE.Mesh[]) {
  const laptop = new THREE.Group(); laptop.position.set(0, TOP + 0.025, 0.4); scene.add(laptop);
  const grain = cv(128, 128, (g, w, h) => { const d = g.createImageData(w, h); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = 100 + Math.random() * 70; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); });
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.repeat.set(3, 3);
  const plastic = M(0x17181b, 0.78, 0, { bumpMap: grain, bumpScale: 0.03 });
  const P = (geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], x: number, y: number, z: number, label: string | null = null, parent: THREE.Object3D = laptop, shadow = true) => part(geo, mat, x, y, z, label, parent, pick, shadow);

  const W = 3.37, D = 2.33, BH = 0.26, LH = 2.25, LT = 0.1;
  P(rbox(W, BH, D, 0.1, 0.03), plastic, 0, 0, 0, 'Base / palm rest');
  P(rbox(2.3, 0.22, 0.22, 0.05, 0.02), plastic, 0, 0, -D / 2 - 0.05, 'Battery');
  ([[-1.45, -0.95], [1.45, -0.95], [-1.45, 0.95], [1.45, 0.95]] as number[][]).forEach(([x, z]) => P(new THREE.CylinderGeometry(0.07, 0.07, 0.025, 10), M(0x08080a, 1), x, -0.0125, z));
  P(B(2.95, 0.01, 1.15), M(0x07070a, 0.9), 0, BH + 0.004, -0.32, null, laptop, false);

  // keyboard
  const keyGeo = B(1, 1, 1); { const p = keyGeo.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * 0.84); p.setZ(i, p.getZ(i) * 0.84); } }
  const side = M(0x0e0f11, 0.75); const keyMesh: Record<string, KeyObj> = {}; const keyList: KeyObj[] = [];
  type K = [string, string, number?];
  const L = (s: string): K[] => s.split('').map((c) => [c, 'Key' + c]);
  const R: K[][] = [
    [['Esc', 'Escape'], ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n): K => ['F' + n, 'F' + n]), ['Ins', 'Insert'], ['Del', 'Delete']],
    [['`', 'Backquote'], ...'1234567890'.split('').map((c): K => [c, 'Digit' + c]), ['-', 'Minus'], ['=', 'Equal'], ['Bksp', 'Backspace', 2]],
    [['Tab', 'Tab', 1.5], ...L('QWERTYUIOP'), ['[', 'BracketLeft'], [']', 'BracketRight'], ['\\', 'Backslash', 1.5]],
    [['Caps', 'CapsLock', 1.75], ...L('ASDFGHJKL'), [';', 'Semicolon'], ["'", 'Quote'], ['Enter', 'Enter', 2.25]],
    [['Shift', 'ShiftLeft', 2.25], ...L('ZXCVBNM'), [',', 'Comma'], ['.', 'Period'], ['/', 'Slash'], ['Shift', 'ShiftRight', 2.75]],
    [['Ctrl', 'ControlLeft', 1.25], ['Fn', 'Fn', 1.25], ['Win', 'MetaLeft', 1.25], ['Alt', 'AltLeft', 1.25], [' ', 'Space', 5.5], ['Alt', 'AltRight', 1.25], ['Ctrl', 'ControlRight', 1.25], ['◀', 'ArrowLeft', 0.667], ['▲', 'ArrowUp', 0.667], ['▶', 'ArrowRight', 0.667]],
  ];
  R.forEach((row, r) => {
    let cum = 0; const z = r === 0 ? -0.8 : -0.62 + 0.19 * (r - 1), dep = r === 0 ? 0.125 : 0.165;
    row.forEach(([lab, code, w = 1]) => {
      const kw = w * 0.19 - 0.022, x = -1.425 + (cum + w / 2) * 0.19; cum += w;
      const t = cv(Math.round(64 * w), 64, (g, cw, ch) => { g.fillStyle = '#17181b'; g.fillRect(0, 0, cw, ch); g.fillStyle = '#aeb2ba'; g.font = (lab.length > 2 ? 'bold 20px' : 'bold 28px') + ' Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(lab === ' ' ? '' : lab, cw / 2, ch / 2 + 1); });
      const mesh = P(keyGeo, [side, side, new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 }), side, side, side], x, BH + 0.047, z, lab === ' ' ? 'Space' : lab + ' key');
      mesh.scale.set(kw, 0.07, dep); const o: KeyObj = { mesh, y0: BH + 0.047, p: 0, t: 0, lab, code }; keyList.push(o); keyMesh[code] = o; mesh.userData.key = o;
    });
  });
  const kg = keyMesh.KeyG.mesh.position.x, kh = keyMesh.KeyH.mesh.position.x;
  P(new THREE.CylinderGeometry(0.028, 0.034, 0.07, 14), M(0xb41212, 0.65, 0, { emissive: 0x2a0000 }), (kg + kh) / 2, BH + 0.07, -0.145, 'TrackPoint');
  P(rbox(0.88, 0.014, 0.46, 0.03, 0.005), M(0x101114, 0.45), 0, BH, 0.72, 'Touchpad');
  [-0.2, 0.2].forEach((x) => P(rbox(0.38, 0.03, 0.1, 0.02, 0.01), M(0x0d0e10, 0.7), x, BH, 1.0, 'Touchpad button'));
  P(rbox(0.14, 0.012, 0.06, 0.01, 0.004), M(0x08080a, 0.3, 0.4), 1.05, BH, 0.75, 'Fingerprint reader');
  const grill = cv(128, 32, (g, w, h) => { g.fillStyle = '#0b0b0d'; g.fillRect(0, 0, w, h); g.fillStyle = '#34363c'; for (let x = 4; x < w; x += 6) for (let y = 4; y < h; y += 6) { g.beginPath(); g.arc(x, y, 1.5, 0, 7); g.fill(); } });
  [-1, 1].forEach((s) => { const m = P(new THREE.PlaneGeometry(0.75, 0.16), new THREE.MeshStandardMaterial({ map: grill, roughness: 0.9 }), s * 1.05, BH + 0.003, -1.0, 'Speaker', laptop, false); m.rotation.x = -Math.PI / 2; });
  const pwr = P(rbox(0.17, 0.035, 0.09, 0.02, 0.01), M(0x22232a, 0.6), 1.4, BH, -1.02, 'Power button (click)');
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), new THREE.MeshBasicMaterial({ color: 0x103018 })); led.position.set(1.22, BH + 0.01, -1.02); laptop.add(led);

  // sides
  const dark = M(0x08080a, 0.8);
  ([[-0.55, 0.17, 'VGA port'], [-0.15, 0.15, 'DisplayPort'], [0.25, 0.17, 'USB port'], [0.7, 0.17, 'USB port']] as [number, number, string][]).forEach(([z, d, l]) => P(B(0.012, 0.06, d), dark, -W / 2 - 0.002, 0.13, z, l));
  for (let i = 0; i < 7; i++) P(B(0.012, 0.14, 0.02), dark, -W / 2 - 0.002, 0.13, -0.95 + i * 0.05, null, laptop, false);
  P(B(0.02, 0.12, 1.0), M(0x0b0b0d, 0.4, 0.5), W / 2 + 0.002, 0.13, 0.35, 'Optical drive'); P(B(0.03, 0.02, 0.07), M(0x2a2b30, 0.5), W / 2 + 0.012, 0.1, 0.75, 'Eject button');
  P(B(0.012, 0.06, 0.17), dark, W / 2 + 0.002, 0.13, -0.75, 'USB port');

  // lid + screen
  const lid = new THREE.Group(); lid.position.set(0, BH + 0.055, -D / 2 + 0.08); laptop.add(lid);
  { const g = rbox(W, LT, LH, 0.1, 0.03); g.rotateX(-Math.PI / 2); g.translate(0, LH / 2, LT / 2); P(g, plastic, 0, 0, 0, 'Lid', lid); }
  P(new THREE.PlaneGeometry(3.25, 2.17), M(0x040405, 0.25), 0, 1.125, LT / 2 + 0.001, null, lid, false);
  const cvs = document.createElement('canvas'); cvs.width = 1024; cvs.height = 576; const ctx = cvs.getContext('2d')!;
  const tex = new THREE.CanvasTexture(cvs); tex.anisotropy = 4;
  const screenM = P(new THREE.PlaneGeometry(SCREEN_W, SCREEN_H), new THREE.MeshBasicMaterial({ map: tex }), 0, 1.21, LT / 2 + 0.003, 'Display (click to enter)', lid, false);
  // the hole: writes alpha 0 so the DOM desktop behind the canvas shows through, with correct depth occlusion
  const hole = P(new THREE.PlaneGeometry(SCREEN_W, SCREEN_H), new THREE.MeshBasicMaterial({ color: 0x000000, opacity: 0, blending: THREE.NoBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 0, 1.21, LT / 2 + 0.008, 'Display (click to enter)', lid, false);
  hole.renderOrder = 1;      // punched after the rest of the opaque scene, pulled toward the camera, so a grazing view of the lid cannot fill it back in
  hole.visible = false;
  P(new THREE.CircleGeometry(0.03, 14), M(0x0f1a2a, 0.2, 0.5), 0, 2.12, LT / 2 + 0.003, 'Webcam', lid, false);
  { const d = P(new THREE.CircleGeometry(0.016, 10), new THREE.MeshBasicMaterial({ color: 0xd01818 }), -1.3, 0.3, -LT / 2 - 0.002, null, lid, false); d.rotation.y = Math.PI; }
  [-1.25, 1.25].forEach((x) => { const h = P(new THREE.CylinderGeometry(0.075, 0.075, 0.4, 14), M(0x101114, 0.5, 0.3), x, 0, 0, 'Hinge', lid); h.rotation.z = Math.PI / 2; });
  const glow = new THREE.PointLight(0x1793d1, 0, 6); glow.position.set(0, 1.2, 1.0); lid.add(glow);

  let lidA = 112, lidT = 112;
  const setLid = (a: number) => { lidA = a; lid.rotation.x = ((90 - a) * Math.PI) / 180; };
  setLid(112);

  const blob = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 3.8), new THREE.MeshBasicMaterial({ map: cv(128, 128, (g, w, h) => { const r = g.createRadialGradient(64, 64, 6, 64, 64, 62); r.addColorStop(0, 'rgba(0,0,0,.5)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }), transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.set(0, TOP + 0.003, 0.4); scene.add(blob);

  return {
    laptop, lid, screenM, hole, ctx, tex, led, glow, pwr, keyMesh, keyList,
    lid_: { get angle() { return lidA; }, get target() { return lidT; }, set target(v: number) { lidT = v; }, set: setLid },
  };
}
