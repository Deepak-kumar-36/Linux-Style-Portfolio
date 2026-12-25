import * as THREE from 'three';
import { B, M, cv, part, rbox } from './helpers';
import { TOP } from './room';
import { swapIn } from './models';
import { drawVsCode } from './vscode-screen';

/** A B.Tech student's things. Built in code so the room stays offline. */
export function buildProps(room: THREE.Group, pick: THREE.Mesh[]) {
  const geos = new Map<string, THREE.BufferGeometry>(), mats = new Map<number, THREE.MeshStandardMaterial>(); // shared, to save memory
  const mat = (c: number) => mats.get(c) ?? mats.set(c, M(c, 0.7)).get(c)!;
  const soft = (w: number, h: number, d: number) => { const k = [w, h, d].join(), old = geos.get(k); if (old) return old; const m = Math.min(w, h, d), g = rbox(w, h, d, Math.min(m * 0.25, 0.2), Math.min(m * 0.18, 0.12)); g.translate(0, -h / 2, 0); geos.set(k, g); return g; };
  const box = (w: number, h: number, d: number, c: number, x: number, y: number, z: number, label: string | null = null) => part(soft(w, h, d), mat(c), x, y, z, label, room, pick);
  const cyl = (rt: number, rb: number, h: number, c: number, x: number, y: number, z: number, label: string | null = null) => part(new THREE.CylinderGeometry(rt, rb, h, 20), M(c, 0.6), x, y, z, label, room, pick);
  const sheet = (w: number, h: number, x: number, y: number, bg: string, fg: string, lines: string[], label: string, z = -4.17) => {
    const map = cv(512, Math.round((512 * h) / w), (g, cw, ch) => {
      g.fillStyle = bg; g.fillRect(0, 0, cw, ch); g.fillStyle = fg; g.font = 'bold 34px monospace';
      lines.forEach((t, i) => g.fillText(t, 24, 52 + i * 46));
    });
    box(w + 0.22, h + 0.22, 0.1, 0x2b211b, x, y, z - 0.07);
    return part(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.8 }), x, y, z, label, room, pick, false);
  };

  // wall
  sheet(5, 3.2, -3.8, 12.6, '#f4f4f0', '#1d4ed8', ['SYSTEM DESIGN', '', '[client] -> [LB]', '   -> [API] x3', '   -> [cache] [db]'], 'Whiteboard');
  sheet(2.6, 3.4, 0.6, 14, '#111827', '#4ade80', ['git log', '* fix bug', '|\\', '| * again', '|/', '* pls work'], 'Git graph poster');
  sheet(2.6, 2, 0.6, 10.9, '#0f172a', '#f8fafc', ['$ sudo make', '  me a', '  sandwich'], 'Terminal poster');
  sheet(3, 3.4, 10, 12.4, '#fef3c7', '#7c2d12', ['TIMETABLE', 'MON  DSA', 'TUE  OS', 'WED  DBMS', 'THU  CN', 'FRI  LAB'], 'Timetable');

  // books
  const colors = [0xb91c1c, 0x1d4ed8, 0x15803d, 0xa16207, 0x6d28d9, 0x0f766e];
  const titles = ['CLRS', 'OS', 'DBMS', 'Networks'];
  [11.6, 14.2].forEach((y, s) => {
    box(5.4, 0.18, 1, 0x5b4030, 5.6, y, -3.7, 'Bookshelf');
    for (let i = 0; i < 11 - s * 3; i++) { const h = 1.3 + ((i * 7) % 5) * 0.14; const t = 0.24 + ((i * 5) % 3) * 0.06, bx = 3.2 + i * 0.4, book = box(t, h, 0.8, colors[(i + s) % 6], bx, y + 0.09 + h / 2, -3.7, 'Books'); const band = box(t + 0.01, 0.1, 0.81, 0xe7d9a8, bx, y + 0.09 + h * 0.75, -3.7); if (i === 10 - s * 3) { book.rotation.z = band.rotation.z = 0.2; } }
  });
  cyl(0.45, 0.3, 0.8, 0xd4a017, 7.6, 14.7, -3.7, 'Hackathon trophy');
  let from = room.children.length;
  titles.forEach((t, i) => { const y = TOP + 0.12 + i * 0.25; box(1.7 - i * 0.08, 0.24, 1.2, colors[i], -3.6, y, 0, t + ' textbook').rotation.y = [0.08, -0.12, 0.05, 0.2][i]; box(1.62 - i * 0.08, 0.16, 1.21, 0xf1ead8, -3.56, y, 0).rotation.y = [0.08, -0.12, 0.05, 0.2][i]; });
  swapIn('stack-of-books.glb', room, pick, room.children.slice(from), { x: -3.6, y: TOP, z: 0, scale: 0.85, label: 'Textbooks' });
  [0, 1, 2, 3, 4].forEach((i) => box(1.5, 0.3, 2, colors[(i + 2) % 6], -5.8, 0.15 + i * 0.31, 2, 'Semester notes'));

  // desk: monitor, keyboard, headphones, duck, pens
  const mon = new THREE.Group(); mon.position.set(3.8, TOP, -1.8); mon.rotation.y = -0.35; room.add(mon);
  part(B(1.4, 0.1, 0.9), M(0x17181b), 0, 0.05, 0, null, mon, pick);
  part(B(0.2, 0.9, 0.15), M(0x17181b), 0, 0.5, -0.1, null, mon, pick);
  part(B(3.9, 2.3, 0.15), M(0x101114), 0, 2.05, 0, 'Second monitor', mon, pick);
  const code = cv(1024, 576, drawVsCode);
  part(new THREE.PlaneGeometry(3.7, 2.1), new THREE.MeshBasicMaterial({ map: code, toneMapped: false }), 0, 2.05, 0.08, 'Second monitor', mon, pick, false);
  from = room.children.length;
  box(2.9, 0.18, 1.1, 0x26272c, 3.3, TOP + 0.09, 1.8, 'Mechanical keyboard');
  const keys = new THREE.InstancedMesh(soft(0.18, 0.1, 0.18), M(0xffffff, 0.6), 48), at = new THREE.Matrix4(); // one draw call for all 48 keys
  for (let i = 0; i < 48; i++) { const c = i % 12, r = Math.floor(i / 12); keys.setMatrixAt(i, at.makeTranslation(2.05 + c * 0.228, TOP + 0.22, 1.43 + r * 0.245)); keys.setColorAt(i, new THREE.Color(c === 0 || c === 11 ? 0xe0533d : 0xd9dbe0)); }
  room.add(keys);
  swapIn('mechanical-keyboard.glb', room, pick, room.children.slice(from), { x: 3.3, y: TOP, z: 1.8, scale: 10, label: 'Mechanical keyboard' });
  cyl(0.45, 0.55, 0.12, 0x222226, -2.6, TOP + 0.06, -2.2);
  cyl(0.07, 0.07, 1.5, 0x222226, -2.6, TOP + 0.8, -2.2);
  from = room.children.length;
  part(new THREE.TorusGeometry(0.6, 0.09, 10, 24, Math.PI), M(0x17181b), -2.6, TOP + 1.2, -2.2, 'Headphones', room, pick);
  [-0.6, 0.6].forEach((x) => part(new THREE.SphereGeometry(1, 20, 16), M(0x222226, 0.5), -2.6 + x, TOP + 1.05, -2.2, 'Headphones', room, pick).scale.set(0.2, 0.38, 0.3));
  // the height puts the inside of the headband on top of the stand
  swapIn('headphones.glb', room, pick, room.children.slice(from), { x: -2.6, y: TOP + 0.25, z: -2.2, scale: 7.5, label: 'Headphones' });
  const ball = (r: number, x: number, y: number, z: number) => part(new THREE.SphereGeometry(r, 16, 12), M(0xfacc15, 0.4), x, y, z, 'Rubber duck', room, pick);
  ball(0.3, 2.3, TOP + 0.25, -1.3); ball(0.19, 2.42, TOP + 0.6, -1.2); box(0.18, 0.07, 0.14, 0xf97316, 2.56, TOP + 0.58, -1.09, 'Rubber duck');
  from = room.children.length;
  cyl(0.28, 0.25, 0.7, 0x2563eb, -5.6, TOP + 0.35, 1, 'Pen holder');
  [-0.1, 0.02, 0.12].forEach((x, i) => cyl(0.035, 0.035, 0.9, colors[i], -5.6 + x, TOP + 0.85, 1));
  // the set is off-centre in its file, hence the offsets from (-5.35, 1)
  swapIn('pen-cups.glb', room, pick, room.children.slice(from), { x: -5.54, y: TOP, z: 0.74, scale: 10, label: 'Pen cups' });

  // chair (pushed aside so it never blocks the screen), bed, bag, bat
  box(2.8, 0.55, 2.7, 0x30343c, -4, 4.6, 6, 'Chair'); box(2.6, 3, 0.45, 0x30343c, -4, 6.6, 7.35, 'Chair').rotation.x = 0.1; box(0.3, 1.8, 0.15, 0x17181b, -4, 5.3, 7.4);
  cyl(0.18, 0.18, 4, 0x8a8d93, -4, 2.45, 6);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; box(1.7, 0.18, 0.28, 0x17181b, -4 + Math.cos(a) * 0.8, 0.45, 6 - Math.sin(a) * 0.8).rotation.y = a; part(new THREE.SphereGeometry(0.22, 12, 10), M(0x0b0b0d, 0.5), -4 + Math.cos(a) * 1.6, 0.22, 6 - Math.sin(a) * 1.6, 'Chair', room, pick); }
  box(8.3, 1.4, 17.3, 0x6b4a33, 14, 0.9, 5, 'Bed'); box(8.3, 3.6, 0.4, 0x5b3d2a, 14, 2.4, -3.7, 'Bed'); box(7.8, 1, 16.8, 0xe8e4da, 14, 2.1, 5, 'Mattress');
  const quilt = new THREE.PlaneGeometry(8.1, 12, 48, 64); quilt.rotateX(-Math.PI / 2);
  const q = quilt.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i); q.setY(i, 0.14 * Math.sin(x * 1.7 + z * 0.6) * Math.cos(z * 1.1 - x * 0.4) + 0.06 * Math.sin(z * 3 + x * 2) - Math.pow(Math.abs(x) / 4.05, 8) * 0.7); }
  quilt.computeVertexNormals();
  part(quilt, M(0x3b5b92, 0.95, 0, { side: THREE.DoubleSide }), 14, 2.85, 7.3, 'Bed (rarely used during exams)', room, pick);
  part(new THREE.SphereGeometry(1, 32, 20), M(0xf2efe8, 0.95), 14, 3, -1.8, 'Pillow', room, pick).scale.set(2.5, 0.45, 1.3);
  box(2.2, 3, 1.3, 0x7f1d1d, 6.6, 1.5, 3.5, 'College backpack'); box(1.6, 1.2, 0.4, 0x991b1b, 6.6, 1.1, 4.3, 'College backpack');
  box(0.75, 4.6, 0.25, 0xd6a96a, -6.6, 2.6, -3.3, 'Cricket bat'); cyl(0.14, 0.14, 1.8, 0x1f2937, -6.6, 5.8, -3.3, 'Cricket bat');

  // study lamp with its own warm light, and a rug
  from = room.children.length;
  cyl(0.45, 0.5, 0.1, 0x1f2937, -5.4, TOP + 0.05, -1.4, 'Study lamp');
  cyl(0.06, 0.06, 2.2, 0x9ca3af, -5.25, TOP + 1.1, -1.4).rotation.z = -0.15; cyl(0.06, 0.06, 1.4, 0x9ca3af, -4.55, TOP + 2.35, -1.4).rotation.z = -1.2;
  cyl(0.18, 0.55, 0.65, 0xb91c1c, -3.85, TOP + 2.4, -1.4, 'Study lamp').rotation.z = 0.35;
  swapIn('desk-lamp.glb', room, pick, room.children.slice(from), { x: -5.2, y: TOP, z: -1.4, scale: 7.5, turn: 2.34, label: 'Study lamp' });
  const beam = new THREE.SpotLight(0xffc98a, 0.8, 14, 0.85, 0.7); beam.position.set(-3.9, TOP + 3, -0.85); beam.target.position.set(-2.9, TOP, 0.3);
  room.add(beam, beam.target);
  const rug = part(new THREE.CircleGeometry(5.5, 48), M(0x8c3b32, 1, 0, {}), 0, 0.03, 4, 'Rug', room, pick, false);
  rug.rotation.x = -Math.PI / 2; rug.receiveShadow = true;

  // server rack with blinking LEDs
  box(2.4, 6.4, 2, 0x111318, 8.6, 3.2, -3, 'Home server');
  for (let i = 0; i < 12; i++) {
    const led = part(new THREE.PlaneGeometry(0.16, 0.12), new THREE.MeshBasicMaterial(), 8 + (i % 3) * 0.3, 2 + Math.floor(i / 3) * 1.1, -1.98, null, room, pick, false);
    led.onBeforeRender = () => (led.material as THREE.MeshBasicMaterial).color.setHex(Math.sin(performance.now() / (180 + i * 47) + i) > 0 ? 0x4ade80 : 0x14532d);
  }
}

/** Light strip behind the desk: dim by day, bright when the room lamp comes on at night. */
export function rgbStrip(room: THREE.Group, lamp: THREE.PointLight) {
  const mat = new THREE.MeshBasicMaterial();
  const strip = new THREE.Mesh(B(12, 0.12, 0.08), mat); strip.position.set(0, TOP - 0.5, -3.14); room.add(strip);
  strip.onBeforeRender = () => {
    mat.color.setHSL((performance.now() / 12000) % 1, 0.9, 0.25 + lamp.intensity * 0.45);
  };
}
