import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import opentype from 'opentype.js';
import { decal, solid } from './engine';

/** The colours of the city, named once: rose plaster, ivory marble, indigo, saffron, brass, water. */
export const C = {
  rose: '#D4576C', blush: '#EE9A93', coral: '#E8694F', wine: '#7E2648', sand: '#F0B27C', ivory: '#F6EADB', bone: '#E6D3C4',
  indigo: '#2A2C78', night: '#171A4D', sky: '#6FA8E0', water: '#1C8FA6', saffron: '#F58A17', brass: '#E2A63A', violet: '#7A4E9E', plum: '#4A2257', red: '#E0322F',
};
export const STONE = 0, MARBLE = 1, BRASS = 2, WATER = 3, FLAT = 4;
type V3 = [number, number, number];

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const ss = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const outX = (a: number, b: number, x: number) => 1 - 2 ** (-9 * clamp((x - a) / (b - a)));
export const inC = (a: number, b: number, x: number) => clamp((x - a) / (b - a)) ** 3;
export const io = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t < 0.5 ? 8 * t ** 4 : 1 - 8 * (1 - t) ** 4; };
/** A heavy thing arriving: quick, a little past, settled. */
export const land = (a: number, d: number, x: number) => { const t = (x - a) / d; return t <= 0 ? 0 : 1 - Math.exp(-5.2 * t) * Math.cos(5.4 * t); };
/** Keys through time on a smooth curve (Catmull-Rom by the clock), for a camera that never stops dead. */
export const path = (keys: [number, ...number[]][]) => (t: number): number[] => {
  const n = keys.length; if (t <= keys[0][0]) return keys[0].slice(1); if (t >= keys[n - 1][0]) return keys[n - 1].slice(1);
  let i = 0; while (t > keys[i + 1][0]) i++;
  const k0 = keys[Math.max(0, i - 1)], k1 = keys[i], k2 = keys[i + 1], k3 = keys[Math.min(n - 1, i + 2)], h = k2[0] - k1[0], u = (t - k1[0]) / h;
  return k1.slice(1).map((_, j) => { const a = j + 1, m1 = i === 0 ? 0 : (k2[a] - k0[a]) / (k2[0] - k0[0]) * h, m2 = i + 2 >= n ? 0 : (k3[a] - k1[a]) / (k3[0] - k1[0]) * h;
    return (2 * u ** 3 - 3 * u ** 2 + 1) * k1[a] + (u ** 3 - 2 * u ** 2 + u) * m1 + (-2 * u ** 3 + 3 * u ** 2) * k2[a] + (u ** 3 - u ** 2) * m2; });
};
export const cam = (keys: [number, ...number[]][], lens = 0) => { const f = path(keys); return (t: number) => { const [x, y, z, a, b, c, fov] = f(t); return { pos: [x, y, z] as V3, at: [a, b, c] as V3, fov, lens }; }; };

let wide: opentype.Font; const tex = new Map<string, THREE.Texture>();
/** Loads the two faces and every page the film shows; nothing is drawn before they are in. */
export async function load(url: (n: string) => string, pages: string[]) {
  const buf = await Promise.all(['fonts/anek-1.ttf', 'fonts/anek-0.ttf'].map(async (n) => (await fetch(url(n))).arrayBuffer()));
  wide = opentype.parse(buf[0]);
  await Promise.all(([['Wide', buf[0]], ['Text', buf[1]]] as const).map(async ([n, b]) => { const f = new FontFace(n, b); await f.load(); (document.fonts as unknown as Set<FontFace>).add(f); }));
  await Promise.all(pages.map(async (n) => { const im = new Image(); im.src = url(`assets/${n}.png`); await im.decode(); const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * im.height / im.width); const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height); tex.set(n, canvasTex(c, true)); }));
}
const canvasTex = (c: HTMLCanvasElement, srgb = false) => { const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
export const page = (n: string) => tex.get(n)!;
export const addPage = (n: string, c: HTMLCanvasElement) => { tex.set(n, canvasTex(c, true)); };

function shapes(s: string, size: number, font: opentype.Font, track = 0): { shapes: THREE.Shape[]; w: number } {
  const out: THREE.Shape[] = []; let x = 0;
  for (const g of font.stringToGlyphs(s)) {
    const p = new THREE.ShapePath();
    for (const c of g.getPath(x, 0, size).commands) { if (c.type === 'M') p.moveTo(c.x, -c.y); else if (c.type === 'L') p.lineTo(c.x, -c.y); else if (c.type === 'Q') p.quadraticCurveTo(c.x1, -c.y1, c.x, -c.y); else if (c.type === 'C') p.bezierCurveTo(c.x1, -c.y1, c.x2, -c.y2, c.x, -c.y); }
    if (p.subPaths.length) out.push(...p.toShapes()); x += (g.advanceWidth ?? 0) / font.unitsPerEm * size + track;
  }
  return { shapes: out, w: x - track };
}

/** Gathers still geometry and hands back one mesh; moving parts are kits of their own. */
export class Kit {
  group = new THREE.Group(); private geos: THREE.BufferGeometry[] = [];
  constructor(parent?: THREE.Object3D) { parent?.add(this.group); }
  add(g: THREE.BufferGeometry, col: string, mat = STONE, m?: THREE.Matrix4) {
    let q = g.index ? g.toNonIndexed() : g; if (m) q = q.clone().applyMatrix4(m); const n = q.attributes.position.count, c = new THREE.Color(col), t = new Float32Array(n * 3), k = new Float32Array(n).fill(mat);
    for (let i = 0; i < n; i++) { t[i * 3] = c.r; t[i * 3 + 1] = c.g; t[i * 3 + 2] = c.b; }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', q.attributes.position); o.setAttribute('normal', q.attributes.normal); o.setAttribute('uv', q.attributes.uv ?? new THREE.BufferAttribute(new Float32Array(n * 2), 2)); o.setAttribute('tint', new THREE.BufferAttribute(t, 3)); o.setAttribute('mat', new THREE.BufferAttribute(k, 1)); this.geos.push(o); return this;
  }
  /** A block by its foot's centre. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, col: string, mat = STONE, ry = 0) { const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0); if (ry) g.rotateY(ry); g.translate(x, y, z); return this.add(g, col, mat); }
  cyl(x: number, y: number, z: number, r: number, h: number, col: string, mat = STONE, r2 = r, seg = 40) { const g = new THREE.CylinderGeometry(r2, r, h, seg); g.translate(x, y + h / 2, z); return this.add(g, col, mat); }
  /** A flat shape pushed along z, its base on y=0. */
  slab(s: THREE.Shape | THREE.Shape[], d: number, col: string, mat = STONE, at: V3 = [0, 0, 0], ry = 0, bevel = 0) { const g = new THREE.ExtrudeGeometry(s, { depth: d - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, bevelOffset: -bevel, curveSegments: 10 }); g.translate(0, 0, -(d - bevel * 2) / 2); if (ry) g.rotateY(ry); g.translate(...at); return this.add(g, col, mat); }
  /** A right wedge: rises from 0 at -x to h at +x. */
  wedge(x: number, y: number, z: number, w: number, h: number, d: number, col: string, mat = STONE, ry = 0) { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.closePath(); return this.slab(s, d, col, mat, [x, y, z], ry); }
  stairs(x: number, y: number, z: number, w: number, h: number, d: number, n: number, col: string, ry = 0) { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); for (let i = 0; i < n; i++) { s.lineTo(-w / 2 + w * i / n, h * (i + 1) / n); s.lineTo(-w / 2 + w * (i + 1) / n, h * (i + 1) / n); } s.lineTo(w / 2, 0); s.closePath(); return this.slab(s, d, col, STONE, [x, y, z], ry); }
  /** Standing letters of stone; returns their width. */
  letters(s: string, size: number, d: number, col: string, mat: number, at: V3, o: { ry?: number; flat?: boolean; align?: number; track?: number; bevel?: number } = {}) {
    const r = shapes(s, size, wide, o.track ?? 0), b = o.bevel ?? size * 0.012; const g = new THREE.ExtrudeGeometry(r.shapes, { depth: d, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 2, bevelOffset: -b, curveSegments: 8 });
    g.translate(-r.w * (o.align ?? 0.5), 0, 0); if (o.flat) g.rotateX(-Math.PI / 2); if (o.ry) g.rotateY(o.ry); g.translate(...at); this.add(g, col, mat); return r.w;
  }
  build(o: Parameters<typeof solid>[0] = {}) { if (this.geos.length) { const m = new THREE.Mesh(mergeGeometries(this.geos), solid(o)); m.frustumCulled = false; this.group.add(m); this.geos = []; } return this; }
  part() { return new Kit(this.group); }
  /** Many of one shape: the caller sets each one's place. */
  many(g: THREE.BufferGeometry, n: number, col: string, mat = STONE, o: Parameters<typeof solid>[0] = {}) {
    const k = new Kit(); k.add(g, col, mat); k.build(o); const src = k.group.children[0] as THREE.Mesh, m = new THREE.InstancedMesh(src.geometry, src.material, n); m.frustumCulled = false; const q = new THREE.Object3D(); q.rotation.order = 'YXZ';
    this.group.add(m); return { mesh: m, set(i: number, p: V3, s: V3 | number = 1, r: V3 = [0, 0, 0]) { q.position.set(...p); q.scale.set(...(typeof s === 'number' ? [s, s, s] as V3 : s)); q.rotation.set(...r); q.updateMatrix(); m.setMatrixAt(i, q.matrix); m.instanceMatrix.needsUpdate = true; }, tint(i: number, c: string | THREE.Color) { m.setColorAt(i, new THREE.Color(c)); m.instanceColor!.needsUpdate = true; } };
  }
}
/** An opening with an ogee head, the arch of every gate in the city. */
export const ogee = (w: number, h: number, x = 0, y = 0): THREE.Path => { const p = new THREE.Path(), a = w / 2, c = Math.min(w * 0.78, h * 0.6), s = h - c; p.moveTo(x - a, y); p.lineTo(x - a, y + s); p.bezierCurveTo(x - a, y + s + c * 0.44, x - a * 0.45, y + s + c * 0.64, x, y + h); p.bezierCurveTo(x + a * 0.45, y + s + c * 0.64, x + a, y + s + c * 0.44, x + a, y + s); p.lineTo(x + a, y); p.closePath(); return p; };
export const rect = (w: number, h: number, x = 0, y = 0) => { const s = new THREE.Shape(); s.moveTo(x - w / 2, y); s.lineTo(x + w / 2, y); s.lineTo(x + w / 2, y + h); s.lineTo(x - w / 2, y + h); s.closePath(); return s; };

export interface Paint { mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; w: number; h: number; ink(a: number): void; wipe(a: number): void; glow(a: number): void }
export interface Ink { font?: 'Wide' | 'Text'; col?: string; metal?: boolean; emit?: number; align?: 'left' | 'center' | 'right'; lead?: number }
/** Words painted or inlaid on a surface: `size` is the letters' height in world units, whatever their number. */
export function paint(parent: THREE.Object3D, lines: string | string[], size: number, at: V3, rot: V3 = [0, 0, 0], o: Ink = {}): Paint {
  const L = Array.isArray(lines) ? lines : [lines], px = 150, f = `${px}px ${o.font ?? 'Wide'}`, c = document.createElement('canvas'), g = c.getContext('2d')!; g.font = f; const lead = (o.lead ?? 1.05) * px, w = Math.ceil(Math.max(...L.map((s) => g.measureText(s).width))) + 24, h = Math.ceil(lead * L.length + px * 0.28);
  c.width = w; c.height = h; g.font = f; g.fillStyle = '#fff'; g.textBaseline = 'alphabetic'; g.textAlign = o.align ?? 'center'; const x = o.align === 'left' ? 12 : o.align === 'right' ? w - 12 : w / 2; L.forEach((s, i) => g.fillText(s, x, px * 0.86 + i * lead));
  const k = size / (px * 0.66), W = w * k, H = h * k, geo = new THREE.PlaneGeometry(W, H); if (o.align === 'left') geo.translate(W / 2, 0, 0); if (o.align === 'right') geo.translate(-W / 2, 0, 0);
  const m = new THREE.Mesh(geo, decal(canvasTex(c), { tint: new THREE.Color(o.col ?? C.ivory), metal: o.metal, emit: o.emit })); m.position.set(...at); m.rotation.set(...rot); m.userData.noShadow = true; m.renderOrder = 2; m.frustumCulled = false; parent.add(m); const U = m.material.uniforms;
  return { mesh: m, w: W, h: H, ink: (a) => { U.uAlpha.value = a; m.visible = a > 0.004; }, wipe: (a) => { U.uWipe.value = a * 1.05; m.visible = a > 0.002; }, glow: (a) => { U.uEmit.value = a; } };
}
/** A real page of the report, laid on stone. */
export function sheet(parent: THREE.Object3D, name: string, w: number, at: V3, rot: V3 = [0, 0, 0], crop?: [number, number, number, number]) {
  const t = page(name), im = t.image as HTMLCanvasElement, [u0, v0, u1, v1] = crop ?? [0, 0, 1, 1], h = w * im.height * (v1 - v0) / (im.width * (u1 - u0)), geo = new THREE.PlaneGeometry(w, h), uv = geo.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, mix(u0, u1, uv.getX(i)), 1 - mix(v0, v1, 1 - uv.getY(i)));
  const m = new THREE.Mesh(geo, decal(t, { img: true, tint: new THREE.Color(1.02, 1, 0.97) })); m.position.set(...at); m.rotation.set(...rot); m.userData.noShadow = true; m.renderOrder = 1; m.frustumCulled = false; parent.add(m); return { mesh: m, h };
}
