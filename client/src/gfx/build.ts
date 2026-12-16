// Transforme les formes décrites en données en un seul maillage « toon » (couleurs par sommet) + contour noir.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Prim } from '../../../shared/prims.ts';

const ramp = new THREE.DataTexture(new Uint8Array([120, 178, 225, 255]), 4, 1, THREE.RedFormat);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
export const gradientMap = ramp;

export const toon = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap });
/** Contour : même forme, gonflée le long de normales lissées, faces intérieures seulement. */
export function outlineMat(color: string | number, width: number) {
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 sn;').replace('#include <begin_vertex>', `vec3 transformed = position + sn * ${width.toFixed(4)};`); };
  m.customProgramCacheKey = () => 'outline' + width;
  return m;
}
export const ink = outlineMat('#2a2140', 0.035);
export const inkWorld = outlineMat('#4a3350', 0.05);
export const glow = outlineMat('#fff27a', 0.1);

function shape(p: Prim, detail: number): THREE.BufferGeometry {
  let g: THREE.BufferGeometry;
  const seg = Math.max(p.w, p.h, p.d) > 2.5 ? 20 : Math.max(p.w, p.h, p.d) > 0.6 ? 16 : Math.max(p.w, p.h, p.d) > 0.25 ? 11 : 7;
  if (p.k === 'box') {
    const r = Math.min(p.r ?? 0.06, p.w / 2 - 0.001, p.h / 2 - 0.001, p.d / 2 - 0.001);
    g = r > 0.012 ? new RoundedBoxGeometry(p.w, p.h, p.d, r > 0.28 ? 3 : detail, r) : new THREE.BoxGeometry(p.w, p.h, p.d);
  } else if (p.k === 'cyl') { g = new THREE.CylinderGeometry((p.t ?? 1) * 0.5, 0.5, 1, seg); g.scale(p.w, p.h, p.d); }
  else if (p.k === 'cone') { g = new THREE.ConeGeometry(0.5, 1, seg); g.scale(p.w, p.h, p.d); }
  else if (p.k === 'sph') { g = new THREE.SphereGeometry(0.5, seg, Math.ceil(seg * 0.65)); g.scale(p.w, p.h, p.d); }
  else { g = new THREE.TorusGeometry(p.w / 2 - p.h / 2, p.h / 2, 8, seg); }
  const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(p.rx ?? 0, p.ry ?? 0, p.rz ?? 0));
  m.setPosition(p.x, p.y + (p.k === 'torus' ? p.w : p.h) / 2, p.z);
  g.applyMatrix4(m);
  if (g.index) g = g.toNonIndexed();
  g.deleteAttribute('uv');
  const c = new THREE.Color(p.c), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  smoothNormals(g);
  return g;
}
function smoothNormals(g: THREE.BufferGeometry) {
  const P = g.attributes.position, N = g.attributes.normal, acc = new Map<string, THREE.Vector3>(), keys: string[] = [];
  for (let i = 0; i < P.count; i++) {
    const k = `${P.getX(i).toFixed(3)},${P.getY(i).toFixed(3)},${P.getZ(i).toFixed(3)}`; keys.push(k);
    const v = acc.get(k) ?? new THREE.Vector3(); v.x += N.getX(i); v.y += N.getY(i); v.z += N.getZ(i); acc.set(k, v);
  }
  acc.forEach(v => v.normalize());
  const a = new Float32Array(P.count * 3);
  keys.forEach((k, i) => { const v = acc.get(k)!; a.set([v.x, v.y, v.z], i * 3); });
  g.setAttribute('sn', new THREE.BufferAttribute(a, 3));
}
export function buildGeometry(parts: Prim[], detail = 1): THREE.BufferGeometry {
  return mergeVertices(mergeGeometries(parts.map(p => shape(p, detail)))!, 1e-4);
}
/** Maillage complet : forme + contour. */
export function toonMesh(geo: THREE.BufferGeometry, outline: THREE.Material = ink): THREE.Group {
  const g = new THREE.Group(), m = new THREE.Mesh(geo, toon);
  m.castShadow = m.receiveShadow = true;
  g.add(m, new THREE.Mesh(geo, outline));
  return g;
}
