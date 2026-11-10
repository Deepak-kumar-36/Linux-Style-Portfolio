import * as THREE from 'three';
import { C, ss } from './helpers';

export interface OutsideCtl { phase: number; auto: boolean; rainMode: 0 | 1 | 2 }

/** Sky, stars, sun/moon, tree, rain and the day/night cycle seen through the window. */
export function buildOutside(scene: THREE.Scene, renderer: THREE.WebGLRenderer, sun: THREE.DirectionalLight, hemi: THREE.HemisphereLight, lamp: THREE.PointLight) {
  const DAY = 100, RP = 45, NR = 1400, NS = 900;
  const ctl: OutsideCtl = { phase: 0.12, auto: true, rainMode: 0 };
  const out = new THREE.Group(); scene.add(out);
  out.position.set(13, 0, 4); // follows the window in the corner
  const sky = new THREE.Mesh(new THREE.SphereGeometry(110, 24, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: C(0x3f86d8) }, bot: { value: C(0xbfe0ff) } },
    vertexShader: 'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 top;uniform vec3 bot;varying float h;void main(){gl_FragColor=vec4(mix(bot,top,smoothstep(-.05,.6,h)),1.);}',
  }));
  sky.renderOrder = -2; out.add(sky);

  const sp = new Float32Array(NS * 3), sph = new Float32Array(NS), ssz = new Float32Array(NS);
  for (let i = 0; i < NS; i++) { const u = Math.PI + (Math.random() - 0.5) * 2.4, v = Math.random() * 0.95 + 0.04, r = Math.sqrt(1 - v * v); sp.set([Math.cos(u) * r * 100, v * 100, Math.sin(u) * r * 100], i * 3); sph[i] = Math.random() * 6.28; ssz[i] = 1.6 + Math.pow(Math.random(), 3) * 6; }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('ph', new THREE.BufferAttribute(sph, 1)); sg.setAttribute('sz', new THREE.BufferAttribute(ssz, 1));
  const starMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { time: { value: 0 }, vis: { value: 0 }, px: { value: 1 } },
    vertexShader: 'attribute float ph;attribute float sz;uniform float time;uniform float vis;uniform float px;varying float a;void main(){float tw=.5+.5*sin(time*(1.5+ph*.5)+ph*9.);a=vis*(.35+.65*tw);gl_PointSize=sz*px*(.75+.5*tw);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying float a;void main(){vec2 p=gl_PointCoord-.5;float d=length(p);float core=smoothstep(.5,.0,d);float cr=smoothstep(.06,0.,min(abs(p.x),abs(p.y)))*smoothstep(.5,.1,d);gl_FragColor=vec4(vec3(.85,.9,1.)*(core+cr)*a,1.);}',
  });
  const stars = new THREE.Points(sg, starMat); stars.frustumCulled = false; out.add(stars);

  const sunB = new THREE.Mesh(new THREE.SphereGeometry(3.6, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff1c2, fog: false }));
  const moonB = new THREE.Mesh(new THREE.SphereGeometry(2.6, 16, 12), new THREE.MeshBasicMaterial({ color: 0xe6ecff, fog: false }));
  out.add(sunB, moonB);

  const tinted: [THREE.MeshBasicMaterial, THREE.Color][] = [];
  const tintMat = (c: number, geo: THREE.BufferGeometry, x: number, y: number, z: number, sx = 0, sy = 0, sz = 0, add = true) => {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: c, fog: false })); m.position.set(x, y, z); if (sx) m.scale.set(sx, sy, sz);
    if (add) out.add(m); tinted.push([m.material as THREE.MeshBasicMaterial, C(c)]); return m;
  };
  { const g = tintMat(0x3f7a3c, new THREE.PlaneGeometry(90, 140), -65, 0, -3); g.rotation.x = -Math.PI / 2; }
  tintMat(0x2f5f33, new THREE.SphereGeometry(1, 16, 10), -92, 0, -38, 48, 15, 30); tintMat(0x2a5530, new THREE.SphereGeometry(1, 16, 10), -98, 0, 32, 52, 19, 34);
  const tree = new THREE.Group(); tree.position.set(-42, 0, -3); out.add(tree);
  tree.add(tintMat(0x5a3d28, new THREE.CylinderGeometry(0.8, 1.3, 10, 8), 0, 5, 0, 0, 0, 0, false));
  ([[2.2, -0.7], [-2.2, 0.7]] as number[][]).forEach(([x, rz]) => { const b = tintMat(0x5a3d28, new THREE.CylinderGeometry(0.25, 0.45, 5, 6), x * 0.55, 9.5, 0, 0, 0, 0, false); b.rotation.z = rz; tree.add(b); });
  const leafMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), leaves: THREE.Mesh[] = [];
  const leaf = (r: number, base: THREE.Color) => {
    const g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position, c = new Float32Array(p.count * 3), col = new THREE.Color(), n = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { n.fromBufferAttribute(p as THREE.BufferAttribute, i).normalize(); col.copy(base).multiplyScalar(0.55 + 0.45 * Math.max(0, n.y * 0.7 + n.x * 0.5 + n.z * 0.3)); c.set([col.r, col.g, col.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
  };
  ([[0, 13, 0, 6], [-3.6, 10.6, 1.6, 4.2], [3.6, 11, -1.6, 4.5], [1.6, 16.2, 1, 4.2], [-1.6, 16.6, -1, 3.7], [0, 10, 3.6, 3.8], [0, 10.5, -3.6, 3.6]] as number[][]).forEach(([x, y, z, r]) => {
    const m = new THREE.Mesh(leaf(r, C(0x2f7a3a).lerp(C(0x5aa24c), Math.random())), leafMat); m.position.set(x, y, z); m.userData = { y0: y, ph: Math.random() * 6.28 }; tree.add(m); leaves.push(m);
  });

  const rp = new Float32Array(NR * 6), rv = new Float32Array(NR);
  for (let i = 0; i < NR; i++) { const x = -22 - Math.random() * 63, y = Math.random() * 40, z = -28 + Math.random() * 50; rp.set([x, y, z, x + 0.18, y + 1.2, z], i * 6); rv[i] = 30 + Math.random() * 15; }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  const rainMat = new THREE.LineBasicMaterial({ color: 0xb4cdf0, transparent: true, opacity: 0, fog: false, depthWrite: false });
  const rainL = new THREE.LineSegments(rg, rainMat); rainL.frustumCulled = false; out.add(rainL);

  const NT = C(0x050a1f), NB = C(0x0b1230), DT = C(0x3f86d8), DB = C(0xbfe0ff), DU = C(0xff8a4a), GR = C(0x5a6068), NIGHT = C(0x1a2442), WHITE = C(0xffffff);
  const tmp = new THREE.Color(), tint = new THREE.Color();
  let rain = 0, flash = 0, tt = 0, hour = '';
  const U = (sky.material as THREE.ShaderMaterial).uniforms;

  function update(dt: number) {
    dt = Math.min(dt, 0.05); tt += dt; if (ctl.auto) ctl.phase = (ctl.phase + dt / DAY) % 1;
    const hr = (6 + ctl.phase * 24) % 24; hour = String(hr | 0).padStart(2, '0') + ':' + String(((hr % 1) * 60) | 0).padStart(2, '0');
    const a = ctl.phase * Math.PI * 2, s = Math.sin(a), d = ss(-0.12, 0.3, s), tw = Math.exp(-Math.pow(s / 0.2, 2));
    const target = ctl.rainMode === 1 ? 1 : ctl.rainMode === 2 ? 0 : ss(0.35, 0.75, Math.sin(tt * Math.PI * 2 / RP + 4));
    rain += (target - rain) * Math.min(1, dt * 0.8);
    if (rain > 0.65 && Math.random() < dt * 0.2) flash = 1; flash *= Math.exp(-dt * 7);
    U.top.value.lerpColors(NT, DT, d); U.bot.value.lerpColors(NB, DB, d).lerp(DU, tw * 0.75 * (1 - rain));
    tmp.copy(GR).multiplyScalar(0.15 + 0.85 * d); U.top.value.lerp(tmp, rain * 0.75).lerp(WHITE, flash * 0.6); U.bot.value.lerp(tmp, rain * 0.8).lerp(WHITE, flash * 0.6);
    starMat.uniforms.time.value = tt; starMat.uniforms.vis.value = (1 - d) * (1 - rain * 0.92); starMat.uniforms.px.value = renderer.getPixelRatio();
    sunB.position.set(-80, 6 + 34 * s, -3 + 18 * Math.cos(a)); moonB.position.set(-80, 6 - 34 * s, -3 - 18 * Math.cos(a));
    sunB.visible = s > -0.2 && rain < 0.75; moonB.visible = s < 0.2 && rain < 0.75;
    tint.lerpColors(NIGHT, WHITE, d).multiplyScalar(1 - 0.3 * rain);
    leafMat.color.copy(tint); tinted.forEach(([m, b]) => m.color.copy(b).multiply(tint));
    sun.color.lerpColors(C(0x7a90d8), C(0xfff0dc), d).lerp(DU, tw * 0.4); sun.intensity = (0.22 + 0.85 * d) * (1 - 0.55 * rain) + flash * 0.8;
    hemi.intensity = 0.34 + 0.4 * d + flash * 0.5; lamp.intensity = 0.7 * (1 - d);
    tree.rotation.x = Math.sin(tt * 0.9) * 0.012 * (1 + rain * 3) + Math.sin(tt * 2.3) * 0.012 * rain;
    leaves.forEach((m) => { m.position.y = m.userData.y0 + Math.sin(tt * 1.7 + m.userData.ph) * 0.08 * (1 + rain * 2); });
    rainMat.opacity = rain * 0.6; rainL.visible = rain > 0.02;
    if (rainL.visible) {
      const w = 6 + rain * 6;
      for (let i = 0; i < NR; i++) { let y = rp[i * 6 + 1] - rv[i] * dt, x = rp[i * 6] - w * dt; if (y < 0) { y += 40; x = -22 - Math.random() * 60; } if (x < -85) x += 63; rp[i * 6] = x; rp[i * 6 + 1] = y; rp[i * 6 + 3] = x + 0.18; rp[i * 6 + 4] = y + 1.2; }
      (rg.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }
  }
  return { ctl, update, hour: () => hour };
}
