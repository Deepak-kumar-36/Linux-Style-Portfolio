import * as THREE from 'three';
import { B, M, cv, part, rbox, rep } from './helpers';
import { buildProps, rgbStrip } from './props';

export const TOP = 7.5; // table-top height

export function buildRoom(scene: THREE.Scene, pick: THREE.Mesh[]) {
  const room = new THREE.Group(); scene.add(room);
  const floorTex = rep(cv(512, 512, (g, w) => { for (let i = 0; i < 8; i++) { const l = 30 + Math.random() * 14; g.fillStyle = `hsl(28,32%,${l}%)`; g.fillRect(0, i * 64, w, 64); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, i * 64, w, 2); for (let k = 0; k < 5; k++) g.fillRect(Math.random() * w, i * 64, 2, 64); } }), 5, 4);
  const woodTex = rep(cv(512, 256, (g, w, h) => { g.fillStyle = '#6a4a33'; g.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '30,18,10' : '150,110,80'},.12)`; g.fillRect(0, Math.random() * h, w, 1 + Math.random() * 2); } }), 1, 1);
  const plane = (w: number, h: number, mat: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); m.receiveShadow = rx !== 0; room.add(m); return m;
  };
  // the walls close in around the desk: corner at x = -7, z = -4.2, window on the left
  plane(32, 26.2, M(0xffffff, 0.7, 0, { map: floorTex }), 9, 0, 8.9, -Math.PI / 2);
  const wall = M(0x8b93a1, 0.95);
  plane(32, 26, wall, 9, 13, -4.2);
  ([[26.2, 9.5, 8.9, 4.75], [26.2, 7.5, 8.9, 22.25], [1.45, 9, -3.475, 14], [17.25, 9, 13.375, 14]] as number[][]).forEach(([w, h, z, y]) => plane(w, h, wall, -7, y, z, 0, Math.PI / 2));
  plane(26.2, 26, wall, 25, 13, 8.9, 0, -Math.PI / 2); plane(32, 26, wall, 9, 13, 22, 0, Math.PI); plane(32, 26.2, M(0x3a3b40, 1), 9, 26, 8.9, Math.PI / 2);
  const trim = M(0xd8d6d0, 0.7);
  part(B(32, 0.8, 0.2), trim, 9, 0.4, -4.1, null, room, pick, false); part(B(0.2, 0.8, 26.2), trim, -6.9, 0.4, 8.9, null, room, pick, false);
  ([[7.4, 0.3, 0, 4.6], [7.4, 0.3, 0, -4.6], [0.3, 9.4, 3.6, 0], [0.3, 9.4, -3.6, 0], [0.15, 9, 0, 0], [7, 0.15, 0, 0]] as number[][]).forEach(([w, h, dz, dy]) => part(B(0.2, h, w), trim, -6.9, 14 + dy, 1 + dz, null, room, pick, false));

  const table = new THREE.Group(); scene.add(table);
  part(rbox(12, 0.3, 7, 0.08, 0.04), M(0xffffff, 0.55, 0, { map: woodTex }), 0, TOP - 0.3, 0.4, 'Table', table, pick);
  ([[-5.5, -2.7], [5.5, -2.7], [-5.5, 3.5], [5.5, 3.5]] as number[][]).forEach(([x, z]) => part(B(0.35, TOP - 0.3, 0.35), M(0x2a2420, 0.7), x, (TOP - 0.3) / 2, z, null, table, pick));
  const cup = M(0xe8e6df, 0.45, 0, { side: THREE.DoubleSide });
  part(new THREE.CylinderGeometry(0.38, 0.34, 0.9, 24, 1, true), cup, -2.6, TOP + 0.45, 1.7, 'Mug of coffee', table, pick);
  part(new THREE.CylinderGeometry(0.34, 0.34, 0.05, 24), cup, -2.6, TOP + 0.03, 1.7, null, table, pick);
  part(new THREE.CylinderGeometry(0.365, 0.365, 0.02, 24), M(0x3b1f0e, 0.25), -2.6, TOP + 0.8, 1.7, 'Coffee', table, pick);
  part(new THREE.TorusGeometry(0.2, 0.05, 8, 16), M(0xe8e6df, 0.45), -2.18, TOP + 0.45, 1.7, null, table, pick);

  const hemi = new THREE.HemisphereLight(0xdfe6ff, 0x2a2824, 0.55); scene.add(hemi);
  const lamp = new THREE.PointLight(0xffd9a0, 0, 60); lamp.position.set(0, 16, 2); scene.add(lamp);
  const sun = new THREE.DirectionalLight(0xfff0dc, 1.05); sun.position.set(-18, 18, -3); sun.target.position.set(0, TOP, 0.4); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 50 }); sun.shadow.bias = -0.0005; scene.add(sun, sun.target);
  buildProps(room, pick); rgbStrip(room, lamp);
  return { room, table, hemi, lamp, sun };
}
