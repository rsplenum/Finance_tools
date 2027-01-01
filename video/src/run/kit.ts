import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { decal, solid, type V3 } from './engine';

/** Home's seven tiles, and the two woods of the cabinet. Red belongs to the ball alone. */
export const C = { red: '#D9281F', green: '#0E6B4A', ink: '#1B2658', mist: '#BCCBF2', paper: '#F6EEDD', butter: '#FBD77E', indigo: '#2F4DBE', amber: '#F5A623', mint: '#8FE0B4', coral: '#FF7A5C', blush: '#F4B6A6', white: '#FFFDF8', night: '#0D1334', deep: '#131B45', brass: '#E9B04A', wood: '#F3E7D0' };
export const SATIN = 0, GLOSS = 1, BRASS = 2, FLAT = 3;
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a: number, b: number, p: number) => a + (b - a) * p;
export const at = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const smooth = (p: number) => p * p * (3 - 2 * p);
export const go = (t: number, a: number, b: number) => { const p = at(t, a, b); return p * p * p * (p * (p * 6 - 15) + 10); };
export const out = (t: number, a: number, b: number) => 1 - (1 - at(t, a, b)) ** 4;
export const inn = (t: number, a: number, b: number) => at(t, a, b) ** 3;
/** A spring let go at time a: 0 before it, 1 at rest, past 1 on the way. */
export const spring = (t: number, a: number, f = 2.2, d = 8) => { const s = t - a; if (s <= 0) return 0; const w = Math.PI * 2 * f; return 1 - Math.exp(-d * s) * (Math.cos(w * s) + d / w * Math.sin(w * s)); };
/** A knock at time a that rings and dies: 0 at rest. */
export const knock = (t: number, a: number, f = 5, d = 9) => { const s = t - a; return s <= 0 ? 0 : Math.exp(-d * s) * Math.sin(Math.PI * 2 * f * s); };
export const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** Keys through time on a smooth curve (Catmull-Rom by the clock), for a camera that never stops dead. */
export const path = (keys: number[][]) => (t: number): number[] => {
  const n = keys.length; if (t <= keys[0][0]) return keys[0].slice(1); if (t >= keys[n - 1][0]) return keys[n - 1].slice(1);
  let i = 0; while (t > keys[i + 1][0]) i++; const k0 = keys[Math.max(0, i - 1)], k1 = keys[i], k2 = keys[i + 1], k3 = keys[Math.min(n - 1, i + 2)], h = k2[0] - k1[0], u = (t - k1[0]) / h;
  return k1.slice(1).map((_, j) => { const a = j + 1, m1 = i === 0 ? 0 : (k2[a] - k0[a]) / (k2[0] - k0[0]) * h, m2 = i + 2 >= n ? 0 : (k3[a] - k1[a]) / (k3[0] - k1[0]) * h; return (2 * u ** 3 - 3 * u ** 2 + 1) * k1[a] + (u ** 3 - 2 * u ** 2 + u) * m1 + (-2 * u ** 3 + 3 * u ** 2) * k2[a] + (u ** 3 - u ** 2) * m2; });
};

const Q = new THREE.Object3D(), ball = new THREE.SphereGeometry(1, 40, 28);
/** Gathers still geometry into one mesh; each moving part is a kit of its own. */
export class Kit {
  g = new THREE.Group(); private geos: THREE.BufferGeometry[] = [];
  constructor(parent?: THREE.Object3D, p: V3 = [0, 0, 0]) { parent?.add(this.g); this.g.position.set(...p); }
  add(g: THREE.BufferGeometry, col: string, mat = SATIN, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0]) {
    Q.position.set(...p); Q.rotation.set(...r); Q.scale.set(1, 1, 1); Q.updateMatrix(); const q = (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(Q.matrix), n = q.attributes.position.count, c = new THREE.Color(col), t = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { t[i * 3] = c.r; t[i * 3 + 1] = c.g; t[i * 3 + 2] = c.b; }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', q.attributes.position); o.setAttribute('normal', q.attributes.normal); o.setAttribute('uv', q.attributes.uv ?? new THREE.BufferAttribute(new Float32Array(n * 2), 2)); o.setAttribute('tint', new THREE.BufferAttribute(t, 3)); o.setAttribute('mat', new THREE.BufferAttribute(new Float32Array(n).fill(mat), 1)); this.geos.push(o); return this;
  }
  /** A block from corner to corner. */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, col: string, mat = SATIN) { return this.add(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), col, mat, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]); }
  /** A block with soft edges, as turned wood has. */
  soft(w: number, h: number, d: number, col: string, mat = SATIN, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], e = 0.08) { const s = new THREE.Shape(), a = w / 2 - e, b = h / 2 - e; s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * e, bevelEnabled: true, bevelSize: e, bevelThickness: e, bevelSegments: 3 }); g.translate(0, 0, -d / 2 + e); return this.add(g, col, mat, p, r); }
  ball(r: number, col: string, mat = GLOSS, p: V3 = [0, 0, 0]) { return this.add(ball.clone().scale(r, r, r), col, mat, p); }
  cyl(r: number, h: number, col: string, mat = SATIN, p: V3 = [0, 0, 0], r0: V3 = [0, 0, 0], r2 = r, seg = 48) { return this.add(new THREE.CylinderGeometry(r2, r, h, seg), col, mat, p, r0); }
  hoop(r: number, w: number, col: string, mat = BRASS, p: V3 = [0, 0, 0], ry: V3 = [0, 0, 0], arc = Math.PI * 2) { return this.add(new THREE.TorusGeometry(r, w, 14, 72, arc), col, mat, p, ry); }
  /** A flat shape with thickness toward the viewer. */
  cut(s: THREE.Shape | THREE.Shape[], d: number, col: string, mat = SATIN, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], e = 0) { return this.add(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: e > 0, bevelSize: e, bevelThickness: e, bevelSegments: 2, curveSegments: 40 }), col, mat, p, r); }
  /** Standing letters, cut from the face itself. */
  letters(s: string, em: number, d: number, col: string, mat = GLOSS, p: V3 = [0, 0, 0], font = '500 300px Anek', align = 0) { const L = glyphs(s, font, em); this.cut(L.shapes, d, col, mat, [p[0] - L.w * align, p[1], p[2]], [0, 0, 0], em * 0.01); return L.w; }
  build(o: Parameters<typeof solid>[0] = {}) { if (this.geos.length) { const m = new THREE.Mesh(mergeGeometries(this.geos), solid(o)); m.frustumCulled = false; this.g.add(m); this.geos = []; } return this; }
  get mat() { return (this.g.children.find((c) => (c as THREE.Mesh).isMesh) as THREE.Mesh).material as THREE.ShaderMaterial; }
  /** Many of one shape; the caller sets each one's place. */
  many(make: (k: Kit) => void, n: number) {
    const k = new Kit(); make(k); k.build(); const src = k.g.children[0] as THREE.Mesh, m = new THREE.InstancedMesh(src.geometry, src.material, n); m.frustumCulled = false; this.g.add(m);
    return { mesh: m, set(i: number, p: V3, s: V3 | number = 1, r: V3 = [0, 0, 0]) { Q.position.set(...p); Q.rotation.set(...r); if (typeof s === 'number') Q.scale.setScalar(s); else Q.scale.set(...s); Q.updateMatrix(); m.setMatrixAt(i, Q.matrix); m.instanceMatrix.needsUpdate = true; }, tint(i: number, c: THREE.Color) { m.setColorAt(i, c); m.instanceColor!.needsUpdate = true; } };
  }
}

/** The outline of any word in any face the page has, read off a large drawing of it where the ink is half dark. */
function glyphs(s: string, font: string, em: number) {
  const px = Number(font.match(/(\d+)px/)![1]), c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true })!; g.font = font; const w = Math.ceil(g.measureText(s).width) + 40, h = Math.ceil(px * 1.7); c.width = w; c.height = h; g.font = font; g.fillText(s, 20, px * 1.25);
  const d = g.getImageData(0, 0, w, h).data, a = (x: number, y: number) => d[(y * w + x) * 4 + 3] / 255 - 0.5, next = new Map<string, [number, number]>(), k = em / px;
  const cross = (x0: number, y0: number, x1: number, y1: number): [number, number] => { const p = a(x0, y0), q = a(x1, y1), m = p / (p - q); return [x0 + (x1 - x0) * m, y0 + (y1 - y0) * m]; }, key = (p: [number, number]) => `${p[0].toFixed(3)},${p[1].toFixed(3)}`, link = (p: [number, number], q: [number, number]) => next.set(key(p), q);
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) { // walk with the ink on one side, so a hole runs the other way round
    const t = [a(x, y) > 0, a(x + 1, y) > 0, a(x + 1, y + 1) > 0, a(x, y + 1) > 0], n = t.filter(Boolean).length; if (!n || n === 4) continue; const e = [cross(x, y, x + 1, y), cross(x + 1, y, x + 1, y + 1), cross(x + 1, y + 1, x, y + 1), cross(x, y + 1, x, y)];
    for (let i = 0; i < 4; i++) if (!t[i] && t[(i + 1) % 4]) { let j = (i + 1) % 4; while (t[(j + 1) % 4]) j = (j + 1) % 4; link(e[i], e[j]); }
  }
  const path = new THREE.ShapePath(), P = (p: [number, number]) => new THREE.Vector2((p[0] - 20) * k, (px * 1.25 - p[1]) * k);
  while (next.size) { const first = next.keys().next().value!; let q = next.get(first)!; next.delete(first); const pts = [q]; while (next.has(key(q))) { const z = next.get(key(q))!; next.delete(key(q)); q = z; pts.push(q); } if (pts.length < 8) continue; const z = thin(pts, 0.14); path.moveTo(P(z[0]).x, P(z[0]).y); z.slice(1).forEach((p) => path.lineTo(P(p).x, P(p).y)); }
  return { shapes: path.toShapes(), w: (w - 40) * k };
}
/** Drops the points a straight line would pass within `e` of. */
function thin(p: [number, number][], e: number): [number, number][] {
  const keep = new Uint8Array(p.length); const half = Math.floor(p.length / 2); keep[0] = keep[half] = keep[p.length - 1] = 1; const todo = [[0, half], [half, p.length - 1]];
  while (todo.length) { const [a, b] = todo.pop()!; let m = 0, k = -1; const dx = p[b][0] - p[a][0], dy = p[b][1] - p[a][1], l = Math.hypot(dx, dy) || 1; for (let i = a + 1; i < b; i++) { const d = Math.abs((p[i][0] - p[a][0]) * dy - (p[i][1] - p[a][1]) * dx) / l; if (d > m) { m = d; k = i; } } if (m > e && k > 0) { keep[k] = 1; todo.push([a, k], [k, b]); } }
  return p.filter((_, i) => keep[i]);
}

const tex = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.colorSpace = THREE.SRGBColorSpace; return t; };
export interface Ink { align?: 'left' | 'center' | 'right'; weight?: number; emit?: number; rot?: V3; wide?: number }
/** Words painted on a wall: `size` is the height of a capital. A running figure is drawn again only when it changes. */
export class Words {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; private c = document.createElement('canvas'); private now = ''; private t: THREE.CanvasTexture; private w: number; private o: Ink;
  constructor(parent: THREE.Object3D, s: string, size: number, p: V3, col: string, o: Ink = {}) {
    this.o = o; const g = this.c.getContext('2d')!; this.w = Math.max(this.wide(g, s), o.wide ?? 0); this.c.width = Math.ceil(this.w) + 24; this.c.height = 176; this.t = tex(this.c); const k = size / 92; const geo = new THREE.PlaneGeometry(this.c.width * k, 176 * k); geo.translate(o.align === 'center' ? 0 : (o.align === 'right' ? -1 : 1) * (this.c.width / 2 - 12) * k, 176 * k / 2 - 50 * k, 0);
    this.mesh = new THREE.Mesh(geo, decal(this.t, { col, emit: o.emit ?? 0.28 })); this.mesh.position.set(...p); if (o.rot) this.mesh.rotation.set(...o.rot); this.mesh.userData.flat = true; this.mesh.frustumCulled = false; parent.add(this.mesh); this.say(s);
  }
  private wide(g: CanvasRenderingContext2D, s: string) { g.font = `${this.o.weight ?? 600} 126px Inter`; g.letterSpacing = '-3px'; const d = g.measureText('0').width; return [...s].reduce((a, ch) => a + (/\d/.test(ch) ? d : g.measureText(ch).width), 0); }
  say(s: string) { if (s === this.now) return; this.now = s; const g = this.c.getContext('2d')!; g.clearRect(0, 0, this.c.width, 176); const w = this.wide(g, s), d = g.measureText('0').width; g.fillStyle = '#fff'; g.textAlign = 'center'; let x = 12 + (this.o.align === 'center' ? (this.w - w) / 2 : this.o.align === 'right' ? this.w - w : 0);
    if (/\d/.test(s)) for (const ch of s) { const q = /\d/.test(ch) ? d : g.measureText(ch).width; g.fillText(ch, x + q / 2, 126); x += q; } else { g.textAlign = 'left'; g.fillText(s, x, 126); } this.t.needsUpdate = true; }
  ink(a: number) { this.mesh.material.uniforms.uAlpha.value = a; this.mesh.visible = a > 0.01; return this; }
  wipe(a: number) { this.mesh.material.uniforms.uWipe.value = a * 1.01; this.mesh.visible = a > 0.001; return this; }
  col(c: string) { this.mesh.material.uniforms.uTint.value.set(c); return this; }
}
/** A real page of the report on a surface `w` wide. */
export function page(parent: THREE.Object3D, img: HTMLImageElement | HTMLCanvasElement, w: number, p: V3, part = 1, print = false) { const c = document.createElement('canvas'), k = Math.min(1, 1100 / img.width), q = c.getContext('2d')!; c.width = img.width * k; c.height = img.height * k * part; q.imageSmoothingQuality = 'high'; for (let i = 0; i < (print ? 2 : 1); i++) { q.drawImage(img, 0, 0, img.width, img.height * part, i * 0.9, 0, c.width, c.height); q.globalCompositeOperation = 'multiply'; } // the small print is laid on twice, a hair apart, so that it still reads at this size
  const h = w * c.height / c.width, m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), decal(tex(c), { img: true, print, col: '#D2D0CC' })); m.position.set(...p); m.userData.flat = true; m.frustumCulled = false; parent.add(m); return { mesh: m, h }; }
export const rs = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;
