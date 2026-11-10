import { BUNDLED, photoUrl } from '../desktop/portfolio';
import * as THREE from 'three';
import { buildRoom } from './room';
import { buildOutside } from './outside';
import { buildLaptop } from './laptop';
import { Rig, type Pose } from './rig';
import { ScreenBridge } from './bridge';
import { LockCanvas } from './lockcanvas';
import { introKeys, sampleIntro, orbitPos, type Key } from './intro';
import { Compositor } from '../desktop/compositor';
import { Shell } from '../desktop/shell';
import { System } from '../desktop/system';
import { installKeybinds } from '../desktop/keybinds';
import { DESK_FILL, fullSize, roomSize } from '../desktop/sizing';

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector(s) as T;
type Mode = 'boot' | 'free' | 'entering' | 'desktop' | 'leaving';

/** Build the 3D room around the desktop. Returns null on success, or why WebGL could not start. */
export function startRoom(shell: Shell, comp: Compositor, sys: System): string | null {
  let err = '';
  for (const o of [{ antialias: true }, { antialias: false }]) {
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ canvas: $('#gl') as HTMLCanvasElement, alpha: true, ...o }); }
    catch (e) { err = String((e as Error)?.message ?? e); continue; }
    start(renderer, shell, comp, sys); return null;
  }
  return err;
}

function start(renderer: THREE.WebGLRenderer, shell: Shell, comp: Compositor, sys: System) {
  let mode: Mode = 'boot';
  const setMode = (m: Mode) => { mode = m; document.body.dataset.mode = m; };
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let room = roomSize(innerWidth, innerHeight, DESK_FILL);
  let lockedOnce = false;   // the lock screen comes up when the display wakes
  const place = (f: { w: number; h: number; scale: number }) => { shell.root.style.left = Math.round((innerWidth - f.w * f.scale) / 2) + 'px'; shell.root.style.top = Math.round((innerHeight - f.h * f.scale) / 2) + 'px'; };
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25)); renderer.setSize(innerWidth, innerHeight, false);
  renderer.setClearColor(0x0f1013, 1);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;   // shadows are redrawn only now and then
  THREE.DefaultLoadingManager.onLoad = () => { renderer.shadowMap.needsUpdate = true; };   // models arrive after the first frame
  let quality = 0;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, 0.1, 240);
  const pick: THREE.Mesh[] = [];

  const { hemi, lamp, sun } = buildRoom(scene, pick);
  const outside = buildOutside(scene, renderer, sun, hemi, lamp);
  const L = buildLaptop(scene, pick);
  const LP = L.laptop.position;
  const FREE: Pose = { th: 0.4, ph: 1.2, r: 9.6 * Math.max(1, 1.6 / cam.aspect), t: new THREE.Vector3(0, LP.y + 1, LP.z - 0.3) };
  const rig = new Rig(cam, FREE, REDUCED); rig.snap(FREE);
  /* ---- first-person intro: you sit down at the desk, then the camera eases out to the normal view ---- */
  let intro: { keys: Key[]; t: number } | null = null;
  if (!REDUCED && !new URLSearchParams(location.search).has('nointro')) {
    const endPos = orbitPos([FREE.t.x, FREE.t.y, FREE.t.z], FREE.r, FREE.ph, FREE.th);
    intro = { keys: introKeys([LP.x, LP.y, LP.z], { pos: endPos, look: [FREE.t.x, FREE.t.y, FREE.t.z], fov: cam.fov }), t: 0 };
  }
  const endFov = cam.fov;
  function endIntro() { if (!intro) return; intro = null; cam.fov = endFov; cam.updateProjectionMatrix(); rig.snap(FREE); }
  const bridge = new ScreenBridge(shell.root, L.screenM, cam); bridge.setLogical(room.w, room.h);

  /* ---- screen states ---- */
  let screenOn = false, desktopUp = false, skipped = false, saved: Pose | null = null; const logs: string[] = [];
  const g = L.ctx;
  const drawBlack = () => { g.fillStyle = '#050506'; g.fillRect(0, 0, 1024, 576); L.tex.needsUpdate = true; };
  const drawBoot = () => {
    g.fillStyle = '#07080a'; g.fillRect(0, 0, 1024, 576); g.font = 'bold 27px ui-monospace,Menlo,Consolas,monospace'; g.textBaseline = 'top';
    logs.slice(-13).forEach((t, i) => { const y = 20 + i * 40;
      if (t.startsWith('[  OK  ]')) { g.fillStyle = '#7ee787'; g.fillText('[  OK  ]', 20, y); g.fillStyle = '#c9d1d9'; g.fillText(t.slice(8), 20 + g.measureText('[  OK  ]').width, y); }
      else { g.fillStyle = t[0] === '-' ? '#8a8e9b' : '#c9d1d9'; g.fillText(t, 20, y); } });
    g.fillStyle = '#c9d1d9'; g.fillRect(20, 20 + Math.min(logs.length, 13) * 40 + 6, 16, 4); L.tex.needsUpdate = true;
  };
  /* The lock screen in the room is painted on the display's texture (a CSS-tilted page cannot draw its text reliably); the DOM desktop shows through the hole only when unlocked.
     Full-window (desktop mode) the page itself is shown, lock screen included. */
  const lockArt = new LockCanvas(g, L.tex, { name: BUNDLED.profile.name, photo: photoUrl(BUNDLED.profile) }, shell.lockScreen.root);
  let lockClock = 0;
  function syncScreen() {
    if (!desktopUp) return;
    const paint = shell.lockScreen.locked && mode !== 'desktop';
    L.screenM.visible = paint; L.hole.visible = !paint;
    shell.root.classList.toggle('on', !paint);
    clearInterval(lockClock);
    if (paint) { lockArt.draw(shell.lockScreen.wallpaperCss()); lockClock = window.setInterval(() => lockArt.draw(shell.lockScreen.wallpaperCss()), 20000); }
  }
  shell.lockScreen.onChange = syncScreen;
  function showDesktop() { desktopUp = true; if (!lockedOnce) { lockedOnce = true; shell.lockScreen.lock(); } syncScreen(); }
  function hideDesktop() { desktopUp = false; clearInterval(lockClock); shell.lockScreen.dismiss(); lockedOnce = false; L.hole.visible = false; L.screenM.visible = true; shell.root.classList.remove('on'); drawBlack(); }
  function power(on: boolean) { screenOn = on; (L.led.material as THREE.MeshBasicMaterial).color.set(on ? 0x38e06a : 0x103018); L.glow.intensity = on ? 0.45 : 0; on ? showDesktop() : hideDesktop(); }
  drawBlack(); L.hole.visible = false;

  /* ---- boot (authored, browser-side simulation) ---- */
  const LOG: [string, number][] = [['-- starting workstation --', 350], ['Loading bootloader entry ...', 300], ['[  OK  ] Initialized WebGL renderer', 280], ['[  OK  ] Built procedural room and workstation', 320], ['[  OK  ] Mounted virtual desktop session', 300], ['[  OK  ] Started window compositor', 380], ['[  OK  ] Reached target graphical session', 450]];
  const sleep = (ms: number) => (skipped ? Promise.resolve() : new Promise<void>((r) => setTimeout(r, ms * (REDUCED ? 0.15 : 1))));
  (async () => {
    await sleep(900); screenOn = true; (L.led.material as THREE.MeshBasicMaterial).color.set(0x38e06a); L.glow.intensity = 0.45; drawBoot();
    await sleep(700);
    for (const [t, d] of LOG) { if (skipped) break; logs.push(t); drawBoot(); await sleep(d); }
    showDesktop(); setMode('free');
  })();
  $('#skip').onclick = () => { skipped = true; endIntro(); };

  /* ---- enter / leave ---- */
  const canMove = () => !intro && (mode === 'free' || mode === 'boot');
  function enter() {
    if (mode !== 'free' || intro) return;
    if (!screenOn) power(true);
    L.lid_.target = 112;
    saved = { th: rig.goal.th, ph: rig.goal.ph, r: rig.goal.r, t: rig.goal.t.clone() };
    setMode('entering'); tip.style.display = 'none'; cvEl.style.cursor = ''; rig.aim(rig.screenPose(L.screenM, 1 / DESK_FILL));
  }
  function expand() {   // camera has landed: the desktop becomes the page and fills the viewport
    const f = fullSize(innerWidth, innerHeight, DESK_FILL); shell.scale = f.scale; bridge.fullScale = f.scale; bridge.full = true; shell.root.style.width = f.w + 'px'; shell.root.style.height = f.h + 'px'; place(f); comp.setSize(f.w, f.h);
    bridge.update(); shell.root.classList.add('live'); setMode('desktop'); syncScreen();
  }
  function leave() {
    if (mode !== 'desktop') return;
    shell.root.classList.remove('live'); shell.closeMenus(); bridge.full = false; shell.root.style.left = '0px'; shell.root.style.top = '0px'; shell.scale = 1; bridge.fullScale = 1; room = roomSize(innerWidth, innerHeight, DESK_FILL); bridge.setLogical(room.w, room.h); comp.setSize(room.w, room.h);
    setMode('leaving'); syncScreen(); rig.aim(saved ?? FREE);
  }
  shell.onReturn = leave; $('#enterBtn').onclick = enter;
  comp.hooks.room = leave;
  installKeybinds(sys, { active: () => (mode === 'desktop' || mode === 'free') && desktopUp });

  /* ---- scene controls ---- */

  /* ---- pointer / keyboard in the room ---- */
  const cvEl = $('#gl') as HTMLCanvasElement, tip = $('#tip'); let drag: { x: number; y: number } | null = null, moved = 0;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const hit = (e: PointerEvent | MouseEvent) => { ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, cam); const vis = pick.filter((m) => m.visible); return ray.intersectObjects(vis, false)[0]?.object; };
  function click(e: PointerEvent) {
    const o = hit(e); if (!o) return; const k = o.userData.key;
    if (o.userData.label?.startsWith('Display')) enter();
    else if (k) { k.t = 1; setTimeout(() => (k.t = 0), 130); }
    else if (o === L.pwr) power(!screenOn);
  }
  cvEl.addEventListener('pointerdown', (e) => { if (!canMove()) return; drag = { x: e.clientX, y: e.clientY }; moved = 0; cvEl.setPointerCapture(e.pointerId); cvEl.style.cursor = 'grabbing'; });
  cvEl.addEventListener('pointerup', (e) => { cvEl.style.cursor = ''; if (drag && moved < 5 && mode === 'free') click(e); drag = null; });
  cvEl.addEventListener('wheel', (e) => { e.preventDefault(); if (!canMove()) return; rig.goal.r = Math.min(16, Math.max(2.4, rig.goal.r * Math.exp(e.deltaY * 0.001))); }, { passive: false });
  cvEl.addEventListener('pointermove', (e) => {
    if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; moved += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY; rig.goal.th -= dx * 0.006; rig.goal.ph = Math.min(1.5, Math.max(0.12, rig.goal.ph - dy * 0.006)); tip.style.display = 'none'; return; }
    const o = canMove() ? hit(e) : null;
    if (o?.userData.label) { tip.textContent = o.userData.label; tip.style.display = 'block'; tip.style.left = e.clientX + 14 + 'px'; tip.style.top = e.clientY + 14 + 'px'; } else tip.style.display = 'none';
  });
  cvEl.addEventListener('dblclick', (e) => { const o = hit(e); if (o && canMove() && o.userData.label === 'Lid') { L.lid_.target = L.lid_.target > 20 ? 0 : 112; } });
  const skipIntro = () => endIntro(), glEl = $('#gl');
  glEl.addEventListener('pointerdown', skipIntro, true); addEventListener('keydown', skipIntro, true); glEl.addEventListener('wheel', skipIntro, { passive: true });
  addEventListener('keydown', (e) => { if (mode !== 'free') return; const o = L.keyMesh[e.code]; if (o) o.t = 1; });
  addEventListener('keyup', (e) => { const o = L.keyMesh[e.code]; if (o) o.t = 0; });
  addEventListener('resize', () => {
    cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight, false);
    if (mode === 'desktop') { const f = fullSize(innerWidth, innerHeight, DESK_FILL); shell.scale = f.scale; bridge.fullScale = f.scale; shell.root.style.width = f.w + 'px'; shell.root.style.height = f.h + 'px'; place(f); comp.setSize(f.w, f.h); rig.snap(rig.screenPose(L.screenM, 1 / DESK_FILL)); }
    else { room = roomSize(innerWidth, innerHeight, DESK_FILL); bridge.setLogical(room.w, room.h); comp.setSize(room.w, room.h); }
  });

  /* ---- loop + adaptive quality ---- */
  let ema = 16, last = performance.now(), acc = 0;
  function frame(now: number) {
    requestAnimationFrame(frame);
    if (now - last < 15) return;   // cap near 60 fps on high-refresh screens
    const dt = now - last; last = now;
    if (mode === 'desktop') return;       // the 3D scene is idle (and hidden) while the desktop fills the page
    if (dt < 200) ema += (dt - ema) * 0.05; acc += dt;
    if (acc > 2500) { acc = 0; if (ema > 24 && quality < 3) { quality++; ema = 16; renderer.setPixelRatio([1.25, 1, 0.85, 0.7][quality]); renderer.setSize(innerWidth, innerHeight, false); } }   // step down until it runs smoothly
    if (intro) {
      intro.t += Math.min(dt, 50) / 1000;
      const s = sampleIntro(intro.keys, intro.t);
      cam.position.set(...s.pos); cam.lookAt(s.look[0], s.look[1], s.look[2]);
      if (Math.abs(cam.fov - s.fov) > 0.01) { cam.fov = s.fov; cam.updateProjectionMatrix(); }
      cam.updateMatrixWorld(true);
      if (s.done) endIntro();
    } else rig.step();
    if (Math.abs(L.lid_.target - L.lid_.angle) > 0.1) L.lid_.set(L.lid_.angle + (L.lid_.target - L.lid_.angle) * Math.min(1, rig.smooth * 1.2));
    L.keyList.forEach((o) => { if (Math.abs(o.t - o.p) > 0.01) { o.p += (o.t - o.p) * 0.5; o.mesh.position.y = o.y0 - o.p * 0.022; } });
    outside.update(dt / 1000);
    if (mode === 'entering' && Math.abs(rig.cur.r - rig.goal.r) < 1.2 && !desktopUp) showDesktop();
    if (mode === 'entering' && rig.near()) expand();
    else if (mode === 'leaving' && rig.near()) setMode('free');
    bridge.update();
    if (Math.abs(L.lid_.target - L.lid_.angle) > 0.1) renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, cam);
  }
  requestAnimationFrame(frame);
  // ?debug shows what the screen pinning sees (for tracking down a screen that goes blank at some camera angle)
  if (new URLSearchParams(location.search).has('debug')) {
    const gl = renderer.getContext(), dbg = document.createElement('pre');
    dbg.style.cssText = 'position:fixed;z-index:20;left:8px;bottom:8px;margin:0;padding:6px 8px;background:rgba(0,0,0,.75);color:#7ee787;font:11px/1.4 ui-monospace,monospace;pointer-events:none';
    document.body.append(dbg);
    setInterval(() => { const i = bridge.info, c = rig.cur; dbg.textContent = `mode ${mode}  th ${c.th.toFixed(2)} ph ${c.ph.toFixed(2)} r ${c.r.toFixed(1)}\nfacing ${i.facing}  ok ${i.ok}  hidden ${i.hidden}\ndepth bits ${gl.getParameter(gl.DEPTH_BITS)}  dpr ${devicePixelRatio}  desk ${shell.root.style.visibility || 'visible'}`; }, 200);
  }
  // test hook (read-only helpers for automated checks)
  (window as unknown as Record<string, unknown>).__ws = { comp, sys, get mode() { return mode; }, enter, leave };
}
