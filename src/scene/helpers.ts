import * as THREE from 'three';

export const cv = (w: number, h: number, fn: (g: CanvasRenderingContext2D, w: number, h: number) => void) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  fn(c.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
};
export const rep = (t: THREE.Texture, x: number, y: number) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };
export const M = (c: number, r = 0.8, m = 0, x: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...x });
export const B = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
export const C = (h: number) => new THREE.Color(h);
export const ss = (a: number, b: number, x: number) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

/** Rounded box: x ±w/2, y 0..h, z ±d/2. */
export function rbox(w: number, h: number, d: number, r: number, b: number) {
  const iw = w - 2 * b, id = d - 2 * b, x = -iw / 2, y = -id / 2, s = new THREE.Shape();
  s.moveTo(x + r, y); s.lineTo(x + iw - r, y); s.quadraticCurveTo(x + iw, y, x + iw, y + r); s.lineTo(x + iw, y + id - r); s.quadraticCurveTo(x + iw, y + id, x + iw - r, y + id);
  s.lineTo(x + r, y + id); s.quadraticCurveTo(x, y + id, x, y + id - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 8 });
  g.rotateX(-Math.PI / 2); g.translate(0, b, 0); return g;
}

export interface Pickable { pick: THREE.Mesh[] }
/** Add a mesh to a parent; labelled meshes become hoverable/clickable. */
export function part(geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], x: number, y: number, z: number,
  label: string | null, parent: THREE.Object3D, pick: THREE.Mesh[], shadow = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = shadow;
  if (label) { m.userData.label = label; pick.push(m); }
  parent.add(m); return m;
}
