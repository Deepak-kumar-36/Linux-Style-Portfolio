import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { BufferGeometryUtils } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** One mesh per material, so a many-part model costs only a few draw calls. */
function merged(src: THREE.Object3D) {
  const groups = new Map<THREE.Material, THREE.BufferGeometry[]>();
  src.updateMatrixWorld(true);
  src.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh) return;
    const mat = m.material as THREE.MeshStandardMaterial;
    if (mat.map) mat.map.encoding = THREE.LinearEncoding; // same colour handling as the rest of the room
    if (mat.metalness > 0.3) mat.metalness = 0.3; // the room has no environment map, so shiny metal would render almost black
    groups.set(mat, [...(groups.get(mat) ?? []), m.geometry.clone().applyMatrix4(m.matrixWorld)]);
  });
  const out = new THREE.Group();
  groups.forEach((list, mat) => {
    const one = list.length > 1 ? BufferGeometryUtils.mergeBufferGeometries(list) : list[0];
    (one ? [one] : list).forEach((g) => out.add(new THREE.Mesh(g, mat)));
  });
  return out;
}

/** Loads a model and swaps it in for its code-built stand-in, which stays if loading fails. */
export function swapIn(file: string, room: THREE.Group, pick: THREE.Mesh[], standIn: THREE.Object3D[], at: { x: number; y: number; z: number; scale: number; label: string; turn?: number }) {
  new GLTFLoader().load(`./models/${file}`, (gltf) => {
    const model = merged(gltf.scene);
    model.scale.setScalar(at.scale);
    model.rotation.y = at.turn ?? 0;
    const bottom = new THREE.Box3().setFromObject(model).min.y;
    model.position.set(at.x, at.y - bottom, at.z); // rests exactly on the surface
    standIn.forEach((o) => { room.remove(o); const i = pick.indexOf(o as THREE.Mesh); if (i >= 0) pick.splice(i, 1); });
    model.children.forEach((c) => { c.castShadow = c.receiveShadow = true; c.userData.label = at.label; pick.push(c as THREE.Mesh); });
    room.add(model);
  }, undefined, (err) => console.warn(`Could not load ${file}`, err));
}
