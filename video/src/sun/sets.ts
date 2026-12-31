import * as THREE from 'three';
import { type Cam, type Look, type Point, type Region, type Sun } from './engine';
import { BRASS, C, cam, clamp, io, Kit, land, MARBLE, mix, ogee, outX, paint, path, rect, sheet, ss, STONE, WATER } from './kit';
import { kiran } from '../kiran';

export interface State { scene: THREE.Scene; cam: Cam; sun: Sun; region: Region; look: Look; points?: Point[]; fade?: number }
export type Shot = (t: number, held: number) => State;
type V3 = [number, number, number];
const FLOOR: V3 = [-Math.PI / 2, 0, 0], TAU = Math.PI * 2;
const world = (floor: string) => { const scene = new THREE.Scene(), k = new Kit(scene); k.box(0, -4, 0, 900, 4, 900, floor); return { scene, k }; };
const warm = (k: number): V3 => [3.2 * k, 1.5 * k, 0.45 * k];

/** Birds over the city: small, few, and never in front of a word. */
function birds(scene: THREE.Scene, n: number, at: V3, spread: V3, v: V3) {
  const s = new THREE.Shape(); s.moveTo(0, 0.12); s.lineTo(1.2, 0.5); s.lineTo(0.1, -0.16); s.closePath(); const g = new THREE.ShapeGeometry(s); g.rotateX(-1.2); const k = new Kit(scene), a = k.many(g, n * 2, C.plum);
  return (t: number) => { for (let i = 0; i < n; i++) { const r = (j: number) => ((Math.sin(i * 12.9898 + j * 78.233) * 43758.5453) % 1 + 1) % 1, p: V3 = [at[0] + (r(1) - 0.5) * spread[0] + v[0] * t, at[1] + (r(2) - 0.5) * spread[1] + Math.sin(t * 1.3 + i) * 0.4 + v[1] * t, at[2] + (r(3) - 0.5) * spread[2] + v[2] * t], f = Math.sin(t * (9 + r(4) * 3) + i * 2) * 0.6; a.set(i * 2, p, 0.75, [0, 0, f]); a.set(i * 2 + 1, p, [-0.75, 0.75, 0.75], [0, 0, -f]); } };
}

/* ───────────────────────── 1 and 18: the name ───────────────────────── */
function skyline(k: Kit) {
  const tower = (x: number, z: number, w: number, h: number, c: string, top = c) => { k.box(x, 0, z, w, h, w, c); k.box(x, h, z, w * 1.12, 0.8, w * 1.12, top); k.box(x, h + 0.8, z, w * 0.6, h * 0.16, w * 0.6, c); };
  tower(-37, -52, 9, 21, C.rose, C.ivory); tower(-22, -70, 7, 34, C.wine, C.sand); tower(30, -66, 8, 27, C.coral, C.ivory); tower(44, -50, 10, 15, C.violet, C.sand); tower(-58, -80, 12, 26, C.violet, C.rose); tower(66, -84, 12, 32, C.rose, C.ivory);
  k.wedge(2, 0, -62, 44, 31, 5, C.sand); k.box(26.4, 0, -62, 5, 34, 5, C.sand); const dome = new THREE.SphereGeometry(6, 40, 20, 0, TAU, 0, Math.PI / 2); dome.translate(-48, 13, -66); k.add(dome, C.ivory, MARBLE); k.cyl(-48, 0, -66, 6.6, 13, C.blush);
  for (let i = 0; i < 4; i++) k.box(0, 0, -15 - i * 5, 96 - i * 10, 1.0 * (i + 1), 5, i % 2 ? C.rose : C.coral);
}
/** Letters each of their own stone, so light can take them one by one. */
function row(scene: THREE.Object3D, word: string, width: number, d: number, col: string, mat: number, at: V3) {
  const probe = new Kit(), unit = probe.letters(word, 1, 0.1, col, mat, [0, 0, 0], { bevel: 0 }), size = width / unit; let x = -width / 2; const parts: { m: THREE.ShaderMaterial; x: number }[] = [];
  for (const ch of word) { const k = new Kit(scene), w = k.letters(ch, size, d, col, mat, [at[0] + x, at[1], at[2]], { align: 0 }); k.build({ emit: 0, face: true }); parts.push({ m: (k.group.children[0] as THREE.Mesh).material as THREE.ShaderMaterial, x: at[0] + x + w / 2 }); x += w; }
  return { parts, size };
}
export function name(): { open: Shot; close: Shot } {
  const A = world(C.blush); skyline(A.k); for (let i = -9; i <= 9; i++) A.k.box(i * 5, 0, 12, 0.16, 0.03, 26, C.brass, BRASS); A.k.box(0, 0, 4.4, 96, 0.03, 0.22, C.brass, BRASS); A.k.build(); row(A.scene, 'ArthaGanit', 31, 2.6, C.ivory, MARBLE, [0, 0, -1.3]); const fly = birds(A.scene, 14, [-20, 22, -46], [30, 7, 10], [6, 0.6, 0]);
  const B = world(C.rose); skyline(B.k); B.k.build(); const win = new Kit(B.scene).many(new THREE.ShapeGeometry(new THREE.Shape(ogee(0.8, 1.5).getPoints(6))), 90, C.saffron, STONE, { emit: 1.5 }); { let n = 0; for (const [x, z, w, h] of [[-37, -52, 9, 21], [-22, -70, 7, 34], [30, -66, 8, 27], [44, -50, 10, 15], [-58, -80, 12, 26], [26.4, -62, 5, 34]]) for (let i = 0; i < 15; i++) { const a = Math.floor(((Math.sin(i * 91.7 + x) * 9999) % 1 + 1) % 1 * 3) - 1, b = 6 + i * (h - 8) / 15; win.set(n++, [x + a * w * 0.28, b, z + w / 2 + 0.06], ((i * 7 + Math.round(x)) % 3) ? 1 : 0.001); } } const L = row(B.scene, 'arthaganit.com', 28, 1.6, C.ivory, MARBLE, [0, 1.5, -0.8]), T = row(B.scene, 'Try a free preview', 25, 0.8, C.ivory, MARBLE, [0, 7.0, -31]); const rail = new Kit(B.scene); rail.box(0, 1.24, -1.2, 29.4, 0.24, 0.5, C.brass, BRASS); for (let i = -3; i <= 3; i++) rail.box(i * 4.7, 0, -1.2, 0.22, 1.3, 0.3, C.brass, BRASS); rail.box(0, 6.74, -31.2, 27, 0.2, 0.5, C.brass, BRASS); for (let i = -3; i <= 3; i++) rail.box(i * 4.3, 3, -31.2, 0.2, 3.8, 0.3, C.brass, BRASS); rail.build();
  // the arch of the "h" in the name is the way out of the first shot
  const a = cam([[0, -10.5, 1.3, 16, -5, 3.0, 0, 38], [0.6, -4.5, 1.9, 30, -0.6, 3.6, 0, 38], [1.65, 0, 2.7, 32.5, 0, 3.9, 0, 35], [2.2, -3.6, 1.7, 13, -4.3, 1.75, 0, 35], [2.56, -4.55, 1.15, 0.5, -4.6, 1.3, -12, 36]], 0.03);
  const b = cam([[60.5, 0, 8.6, 34, 0, 5.4, -20, 33], [62.2, 0, 4.4, 31.5, 0, 5.2, 0, 34], [64.94, 0, 3.4, 29.8, 0, 5.4, 0, 34]], 0.03);
  return {
    open: (t) => { fly(t); return { scene: A.scene, cam: a(t), sun: { az: mix(112, 46, ss(-0.1, 1.45, t)), el: mix(-0.6, 12, ss(-0.4, 1.5, t)) }, region: { c: [0, 6, -12], r: 54 }, look: { exposure: mix(1.1, 1.0, ss(0, 1.5, t)), night: 0, haze: 0.0046 } }; },
    close: (t) => {
      const on = (x: number, a0: number, w: number) => { const p = t - a0 - (x + 16) / 32 * w; return p < 0 ? 0 : 1 - Math.exp(-p * 7) + 0.35 * Math.exp(-p * 9); };
      L.parts.forEach((p) => { p.m.uniforms.uEmit.value = 1.15 * on(p.x, 61.75, 0.95); p.m.uniforms.uTint.value.setRGB(1, 0.84, 0.58); }); T.parts.forEach((p) => { p.m.uniforms.uEmit.value = 0.95 * on(p.x, 60.45, 0.5); p.m.uniforms.uTint.value.setRGB(1, 0.80, 0.52); });
      const g = on(0, 61.9, 0.6); return { scene: B.scene, cam: b(t), sun: { az: 215, el: -8 }, region: { c: [0, 6, -14], r: 56 }, look: { exposure: 1.35, night: 1, haze: 0.003 }, fade: 1 - ss(64.5, 64.94, t) * 0.0, points: [{ p: [-10, 2.6, 4.5], c: warm(0.3 * g), r: 5 }, { p: [0, 2.6, 4.5], c: warm(0.34 * g), r: 5 }, { p: [10, 2.6, 4.5], c: warm(0.34 * g), r: 5 }, { p: [0, 6, -26], c: warm(0.3 * on(0, 60.45, 0.4)), r: 8 }] };
    },
  };
}

/* ───────────────────────── 2: the bank's gate ───────────────────────── */
export function gate(): Shot {
  const { scene, k } = world(C.rose), Z = -46; const wall = rect(120, 46); wall.holes.push(ogee(15, 27, 0, 0)); k.slab(wall, 9, C.wine, STONE, [0, 0, Z]); const rim = rect(23, 33); rim.holes.push(ogee(15, 27)); k.slab(rim, 1.6, C.coral, STONE, [0, 0, Z + 5]);
  k.box(0, 46, Z, 122, 1.6, 11, C.rose); for (let i = -14; i <= 14; i++) k.box(i * 4.2, 47.6, Z + 2, 2.2, 2.6, 3, C.rose);
  for (const s of [-1, 1]) { k.box(s * 24, 0, Z + 3, 11, 52, 13, C.coral); k.box(s * 24, 52, Z + 3, 13, 1.4, 15, C.sand); const dome = new THREE.SphereGeometry(5, 32, 16, 0, TAU, 0, Math.PI / 2); dome.translate(s * 24, 53.4, Z + 3); k.add(dome, C.ivory, MARBLE); }
  k.letters('Bank', 6.4, 1.1, C.brass, BRASS, [0, 34.6, Z + 4.6]); for (let i = 0; i < 7; i++) k.box(0, 0, Z + 7 + i, 26 - i * 1.4, 0.35 * (7 - i), 1.05, i % 2 ? C.sand : C.coral);
  k.box(0, 0, Z - 40, 300, 1.2, 60, C.sand); k.box(0, 0, Z - 24, 24, 3, 4, C.coral); k.letters('Loan', 6.4, 1.8, C.wine, STONE, [0, 3, Z - 24]); k.build();
  const leaf = [-1, 1].map((s) => { const p = new Kit(scene), sh = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(7.6, 0), new THREE.Vector2(7.6, 28), new THREE.Vector2(0, 28)]); p.group.position.set(s * 7.6, 0, Z - 1); p.slab(sh, 1.2, C.indigo, STONE, [0, 0, 0], 0); for (let a = 0; a < 3; a++) for (let b = 0; b < 9; b++) { const g = new THREE.SphereGeometry(0.42, 12, 8); g.translate(1.5 + a * 2.3, 2 + b * 3, 0.7); p.add(g, C.brass, BRASS); } p.build(); if (s > 0) p.group.scale.x = -1; return p.group; });
  const names = ['pdf-glance', 'pdf-dscr', 'pdf-projections', 'doc-cma', 'pdf-cashflow', 'pdf-schedule'];
  const tabs = names.map((n, i) => { const s = i % 2 ? 1 : -1, p = new Kit(scene), w = 9.4, h = w * 1.414; p.box(0, 0, 0, w + 0.9, h + 0.9, 1.1, C.ivory, MARBLE); p.build(); sheet(p.group, n, w, [0, h / 2 + 0.45, 0.57]); p.group.position.set(s * 11.6, 0, 9 - (i >> 1) * 16); p.group.rotation.y = -s * 0.34; return { g: p.group, h: h + 1.4, at: 2.72 + i * 0.1 }; });
  const c = cam([[2.5, 0, 1.6, 47, 0, 8.4, 0, 38], [3.2, 0, 4.4, 40, 0, 9.4, 0, 38], [4.4, 0, 8.6, 27, 0, 12, -40, 37], [5.05, 0, 9.4, 8, 0, 12, -46, 37], [5.5, 0, 13, -33, 0, 15.5, -80, 37]], 0.03);
  return (t) => { tabs.forEach((p) => { p.g.position.y = -p.h * (1 - land(p.at, 0.42, t)); }); const o = land(4.56, 0.62, t) * 1.75; leaf[0].rotation.y = o; leaf[1].rotation.y = -o; return { scene, cam: c(t), sun: { az: 183, el: 23 }, region: { c: [0, 10, -20], r: 66 }, look: { exposure: 1.42, night: 0, haze: 0.0034 }, points: [{ p: [0, 9, Z + 12], c: warm(1.0 * clamp(o)), r: 11 }, { p: [0, 12, 34], c: [0.62, 0.5, 0.5], r: 17 }] }; };
}

/* ───────────────────────── 3 and 4: the seven instruments ───────────────────────── */
const SAY = [9.82, 10.56, 11.15, 11.92, 13.19, 14.10, 15.27], LABEL = ['Cash flow', 'Ratios', 'Projections', 'CMA forms', 'Schedules', 'Eligibility', 'Estimates'];
export function seven(): Shot {
  const { scene, k } = world(C.sand), R = 40, ang = (i: number) => (i / 7) * TAU;
  k.cyl(0, 0, 0, 64, 0.5, C.blush, STONE, 64, 90); k.cyl(0, 0.5, 0, 22, 0.35, C.ivory, MARBLE, 22, 80);
  for (const r of [20.4, 23.6, 58]) { const g = new THREE.RingGeometry(r, r + 0.3, 120); g.rotateX(-Math.PI / 2); g.translate(0, r < 21 ? 0.88 : 0.53, 0); k.add(g, C.brass, BRASS); }
  for (let i = 0; i < 84; i++) { const a = i / 84 * TAU, l = i % 12 === 0 ? 3.4 : 1.4; k.box(Math.sin(a) * (24.4 + l / 2), 0.5, -Math.cos(a) * (24.4 + l / 2), 0.22, 0.04, l, C.brass, BRASS, -a); }
  
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + 0.12, h = 7 + ((i * 37) % 11) * 1.5, r = 122 + ((i * 13) % 5) * 9; k.box(Math.sin(a) * r, 0, -Math.cos(a) * r, 12, h, 12, [C.rose, C.coral, C.violet, C.wine][i % 4], STONE, -a); k.box(Math.sin(a) * r, h, -Math.cos(a) * r, 13.4, 1, 13.4, C.ivory, STONE, -a); }
  k.build();
  const word: THREE.Group[] = [], at = LABEL.map((s, i) => { const p = new Kit(scene), a = ang(i); p.group.position.set(Math.sin(a) * R, 0.5, -Math.cos(a) * R); p.group.rotation.y = -a; const l = new Kit(p.group); l.letters(s, 3.7, 1.1, C.ivory, MARBLE, [0, 1.15, 8.6]); l.box(0, 0, 8.1, s.length * 2.3 + 3, 1.15, 1, C.wine); l.build(); word.push(l.group); return p; });
  const seven7 = paint(scene, '7', 22, [0, 0.9, 0], FLOOR, { col: C.brass, metal: true }); const live: ((p: number, t: number) => void)[] = [];
  { // cash flow: water comes down the steps toward the reader
    const p = at[0]; for (let i = 0; i < 6; i++) { const y = 14.4 - i * 2.4; p.box(0, 0, -6 + i * 2.3, 13, y, 2.3, i % 2 ? C.wine : C.indigo); }
    for (const q of [-1, 1]) for (let i = 0; i < 6; i++) p.box(q * 8.6, 0, -6 + i * 2.3, 4.2, 16.4 - i * 2.4, 2.3, i % 2 ? C.coral : C.rose);
    const f = [0, 1, 2, 3, 4, 5].map((i) => { const y = 14.4 - i * 2.4, q = new Kit(p.group); q.group.position.set(0, y, -7.15 + i * 2.3); q.box(0, 0.02, 1.25, 12.6, 0.24, 2.5, C.water, WATER).box(0, -2.3, 2.42, 12.6, 2.5, 0.16, C.sky, WATER); q.build(); return q.group; });
    live.push((e) => f.forEach((g, i) => { const a = clamp(e * 9 - i * 0.7, 0, 1); g.visible = a > 0; g.scale.set(1, 1, Math.max(0.01, a)); }));
  }
  { // ratios: one weight over another, a brass line between
    const p = at[1]; p.box(0, 0, 0, 8.4, 6.6, 6, C.indigo); p.build(); const b = p.part(); b.box(0, 0, 0, 20, 0.7, 7.4, C.brass, BRASS).build(); const u = p.part(); u.box(-4.4, 0, 0, 7.4, 7.2, 6, C.coral).box(4.4, 0, 0, 7.4, 7.2, 6, C.saffron).build(); live.push((e) => { b.group.position.y = mix(18, 6.6, land(0, 0.5, e)); u.group.position.y = mix(30, 7.3, land(0.1, 0.5, e)); });
  }
  { // projections: each year's tower higher than the last
    const p = at[2]; p.box(0, 0, -1, 24, 0.8, 8, C.ivory).build(); const g = [4.2, 6.4, 8.8, 11.6, 15].map((h, i) => { const q = p.part(); q.box(-9 + i * 4.5, 0, -1, 3.6, h, 5.4, [C.violet, C.rose, C.rose, C.coral, C.saffron][i]).box(-9 + i * 4.5, h, -1, 4, 0.5, 5.8, C.ivory).build(); return q.group; }); live.push((e) => g.forEach((q, i) => { q.scale.y = Math.max(0.02, land(i * 0.07, 0.42, e)); }));
  }
  { // CMA forms: a palace front of the same window, sheet over sheet
    const p = at[3]; const rows = [11, 11, 9, 7, 5]; rows.forEach((n, r) => { const w = n * 2.1 + 0.6, s = rect(w, 3.1); for (let i = 0; i < n; i++) s.holes.push(ogee(1.25, 2.3, (i - (n - 1) / 2) * 2.1, 0.4)); p.slab(s, 1.4, r % 2 ? C.blush : C.rose, STONE, [0, r * 3.1, 0]); p.box(0, r * 3.1 + 2.95, 0.2, w + 0.5, 0.3, 2.2, C.ivory); }); p.box(0, 0, -2.6, 23, 15.4, 0.8, C.indigo); p.build(); const pane = p.many(new THREE.PlaneGeometry(1.2, 2.2), 43, C.saffron, STONE, { emit: 1.2 }), spot: V3[] = []; rows.forEach((n, r) => { for (let i = 0; i < n; i++) spot.push([(i - (n - 1) / 2) * 2.1, r * 3.1 + 1.5, -0.62]); }); live.push((e) => spot.forEach((s, i) => pane.set(i, s, clamp(e * 9 - (s[0] + 11) * 0.12 - s[1] * 0.08, 0.001, 1))));
  }
  { // schedules: sixty columns in a ring, each as tall as the balance that month
    const p = at[4], n = 60, r = 0.1025 / 12, g = 1 / (1 - (1 + r) ** -n), col = p.many(new THREE.CylinderGeometry(0.42, 0.42, 1, 14).translate(0, 0.5, 0), n, C.ivory); p.cyl(0, 0, -2, 11, 0.8, C.wine, STONE, 11, 60).build(); live.push((e) => { for (let i = 0; i < n; i++) { const bal = ((1 + r) ** n - (1 + r) ** i) / ((1 + r) ** n - 1), a = Math.PI * 0.86 + i / (n - 1) * TAU * 0.86; col.set(i, [Math.sin(a) * 9.7, 0.8, -2 - Math.cos(a) * 9.7 * -1], [1, Math.max(0.02, 13.5 * bal * clamp(land(i * 0.006, 0.4, e), 0, 1.1)), 1]); col.tint(i, new THREE.Color(1, 1, 1).lerp(new THREE.Color(1, 0.35, 0.3), i / n * 0.9)); } void g; });
  }
  { // eligibility: gate inside gate, each narrower
    const p = at[5], col = [C.wine, C.rose, C.coral, C.saffron]; const f = [0, 1, 2, 3].map((i) => { const w = 23 - i * 4.6, h = 16 - i * 2.7, s = rect(w, h); s.holes.push(ogee(w - 4.6, h - 2.4)); const q = p.part(); q.slab(s, 1.5, col[i], STONE, [0, 0, 2 - i * 3]).build(); return q.group; }); live.push((e) => f.forEach((q, i) => { q.position.y = -18 * (1 - land(i * 0.09, 0.45, e)); }));
  }
  { // estimates: a house, course by course
    const p = at[6], drop: [THREE.Group, number][] = []; const put = (fn: (q: Kit) => void) => { const q = p.part(); fn(q); q.build(); drop.push([q.group, drop.length]); };
    put((q) => q.box(0, 0, 0, 21, 0.9, 11, C.wine)); put((q) => { for (const [x, w] of [[-7.6, 3], [0, 4.4], [7.6, 3]] as const) q.box(x, 0.9, 0, w, 4.8, 8, C.rose); q.box(0, 0.9, -3, 18, 4.8, 1.4, C.violet); }); put((q) => q.box(0, 5.7, 0.4, 21, 0.8, 11, C.coral)); put((q) => { q.box(-3.4, 6.5, -0.6, 10, 4.4, 7, C.blush); q.box(6, 6.5, 3.4, 6.6, 1.1, 0.4, C.ivory); }); put((q) => { q.box(-3.4, 10.9, -0.6, 12.4, 0.8, 9.2, C.saffron); q.box(-6.8, 11.7, -1.6, 2.4, 2.4, 2.4, C.indigo); });
    live.push((e) => drop.forEach(([g, i]) => { const y = land(i * 0.12, 0.34, e); g.position.y = 20 * (1 - y); g.visible = e > i * 0.12 - 0.02; }));
  }
  at.forEach((p) => p.build()); const fly = birds(scene, 18, [-40, 40, -30], [40, 10, 40], [9, 0, 5]);
  const turn = (t: number) => { let a = 0; for (let i = 1; i < 7; i++) a += (TAU / 7) * io(SAY[i] - 0.36, SAY[i] + 0.02, t); return a; };
  const lift = path([[5.45, -8, 5, 66, 0, 18, -40, 40], [6.3, -34, 40, 72, 0, 4, 0, 40], [7.7, -14, 104, 66, 0, 0, 3, 40], [8.85, 0, 92, 62, 0, 1, 3, 40], [9.62, 0, 7.6, 16, 0, 7.4, -R, 36]]);
  return (t) => {
    fly(t); const rise = (i: number) => { const a = 6.0 + i * 0.27; return t < 9.3 ? land(a, 0.6, t) : 1; };
    seven7.ink(1); at.forEach((p, i) => { const up = rise(i); p.group.position.y = 0.5 - 24 * (1 - up); word[i].scale.y = Math.max(0.001, t < 8.9 ? 1 : i === 0 ? 1 - ss(SAY[1] - 0.3, SAY[1] - 0.05, t) : Math.max(1 - ss(8.9, 9.25, t), land(SAY[i] - 0.36, 0.36, t) * (1 - ss((SAY[i + 1] ?? 99) - 0.3, (SAY[i + 1] ?? 99) - 0.05, t)))); const e = t < 9.3 ? 2 : t - SAY[i] + 0.34; live[i](e, t); });
    let c: Cam; if (t < 9.62) { const [x, y, z, a, b, d, f] = lift(t); c = { pos: [x, y, z], at: [a, b, d], fov: f, lens: 0.08 }; }
    else { const i = SAY.filter((s) => t >= s - 0.17).length - 1, a = turn(t) + 0.035 * Math.sin((t - 9.6) * 0.9), b = 16 - 1.6 * ss(SAY[Math.max(i, 0)] - 0.2, (SAY[i + 1] ?? 16.4), t); c = { pos: [-Math.sin(a) * b, 7.6, Math.cos(a) * b], at: [Math.sin(a) * R, 7.4, -Math.cos(a) * R], fov: 36, lens: 0.05 }; }
    return { scene, cam: c, sun: { az: 48 - turn(t) * 360 / TAU, el: mix(26, 40, ss(5.5, 16, t)) }, region: { c: [0, 5, 0], r: 68 }, look: { exposure: 0.98, night: 0, haze: 0.0026 } };
  };
}

/* ───────────────────────── 5: a few minutes, a few questions ───────────────────────── */
export function questions(): Shot {
  const { scene, k } = world(C.coral); k.cyl(0, 0, 0, 17, 0.7, C.ivory, MARBLE, 17, 80); k.cyl(0, 0.7, 0, 1.5, 0.6, C.brass, BRASS); { const g = new THREE.CylinderGeometry(0.12, 0.85, 10, 4); g.rotateY(Math.PI / 4); g.translate(0, 6.2, 0); k.add(g, C.wine, STONE); }
  for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, l = i % 5 ? 1.1 : 2.6; k.box(Math.sin(a) * (16 - l / 2), 0.7, Math.cos(a) * (16 - l / 2), i % 5 ? 0.14 : 0.3, 0.05, l, C.brass, BRASS, a); }
  const ring = new THREE.RingGeometry(16.2, 16.5, 100); ring.rotateX(-Math.PI / 2); ring.translate(0, 0.73, 0); k.add(ring, C.brass, BRASS);
  const ask: [string, string, string][] = [['Your business', 'Manufacturing', C.rose], ['Project cost', rupees(kiran.asked.outlay), C.indigo], ['Term loan', rupees(kiran.asked.loan), C.violet], ['Sales, year 1', rupees(kiran.asked.sales), C.wine]];
  const gates = ask.map(([q, a, col], i) => { const z = -34 - i * 5, k = new Kit(scene), s = rect(52, 32); s.holes.push(ogee(26, 21)); k.slab(s, 3, col, STONE, [0, 0, z]); k.box(0, 32, z, 54, 1.1, 5, C.ivory); const rim = rect(28.4, 22.6); rim.holes.push(ogee(26, 21)); k.slab(rim, 0.8, C.saffron, STONE, [0, 0, z + 1.7]); k.box(0, -44, z, 52, 44, 2.6, col).build(); for (const m of [paint(k.group, q, 2.4, [0, 29.0, z + 1.53], [0, 0, 0], { col: C.sand }), paint(k.group, a, 4.0, [0, 24.7, z + 1.53], [0, 0, 0], { col: C.ivory, emit: 0.2 })]) void m; return k.group; });
  k.letters('A few minutes', 4.4, 0.9, C.ivory, MARBLE, [0, 0, 24.6], { flat: true }); k.build();
  const c = cam([[16.0, -9, 40, 36, 0, 0, 7, 38], [17.3, 0, 34, 44, 0, 0, 7, 38], [17.95, 3, 28, 44, 0, 8, -10, 40], [18.6, 9, 30, 38, 0, 33, -40, 46], [19.4, 4, 44, 37, 0, 46, -44, 48], [20.2, 0, 47, 34, 0, 48, -46, 47], [20.66, 0, 62, -6, 0, 66, -50, 44]], 0.04);
  return (t) => { gates.forEach((g, i) => { const p = land(17.55 + i * 0.36, 0.62, t); g.position.y = mix(-44, i * 14, p); }); return ({ scene, cam: c(t), sun: { az: mix(-70, 34, io(16.0, 18.7, t)), el: 40 }, region: t < 18.45 ? { c: [0, 3, 4], r: 32 } : { c: [0, 24, -40], r: 74 }, look: { exposure: 1.0, night: 0, haze: 0.0024 } }); };
}

/* ───────────────────────── 6 and 7: any tool's schedule; the hard part ───────────────────────── */
export function hard(): Shot {
  const { scene, k } = world(C.bone); const n = 60, blocks = k.many(new THREE.BoxGeometry(3, 3, 3).translate(0, 1.5, 0), n, '#CDB9B0'); for (let i = 0; i < n; i++) { blocks.set(i, [(i - 30) * 3.7, 0, 0]); if (i > 8 && i < 40) { paint(scene, `EMI ${i - 8}`, 0.42, [(i - 30) * 3.7, 2.2, 1.52], [0, 0, 0], { col: C.plum }); paint(scene, rupees(stops[0].emi), 0.37, [(i - 30) * 3.7, 1.3, 1.52], [0, 0, 0], { col: C.plum }); } }
  k.wedge(18, 0, -52, 170, 98, 18, C.rose); k.box(107, 0, -52, 9, 106, 18, C.wine); k.box(107, 106, -52, 12, 2, 21, C.ivory); k.stairs(18, 1.2, -52, 170, 98, 6, 90, C.ivory);
  for (let i = 0; i < 26; i++) k.box(-52 + i * 6, 0, -42.8, 0.5, 6 + i * 0.4, 0.5, C.sand); { const s = rect(156, 9); for (let i = 0; i < 20; i++) s.holes.push(ogee(4.4, 7, -72 + i * 7.6, 0)); k.slab(s, 3, C.wine, STONE, [26, 0, -41]); k.box(26, 9, -41, 157, 0.9, 4.4, C.ivory); }
  for (let i = 0; i < 9; i++) { const x = [-128, -100, -76, 132, 154, -150, 178, -178, 200][i]; k.box(x, 0, -96 - (i % 3) * 22, 20, 24 + (i * 29) % 34, 20, [C.violet, C.coral, C.wine][i % 3]); } k.build();
  const words = paint(scene, ['Projected', 'financials'], 11, [52, 27, -42.9], [0, 0, 0], { col: C.ivory, emit: 0.1 });
  const beam = new Kit(scene); beam.box(0, 0, 0, 250, 2.4, 3, C.brass, BRASS).build(); const L = new Kit(scene); L.letters('Bank benchmarks', 10.5, 2.4, C.ivory, MARBLE, [0, 0, 0]); L.build();
  const c = cam([[20.6, -58, 2.0, 9.5, -52, 1.7, 0, 38], [22.5, -44, 2.1, 9, -40, 1.8, 0, 38], [23.2, -34, 7, 32, -22, 9, -10, 38], [24.2, 6, 17, 132, 12, 38, -52, 40], [25.8, -4, 14, 152, -4, 46, -52, 41], [26.45, -2, 26, 128, -2, 50, -40, 39], [26.92, 14, 51, 4, 16, 52, -30, 34]], 0.05);
  return (t) => { words.wipe(outX(23.55, 24.5, t)); beam.group.position.set(mix(-330, 0, outX(25.05, 26.0, t)), 51, -36); L.group.position.set(-58, 53.4 - 14 * (1 - land(25.85, 0.45, t)), -37); L.group.visible = t > 25.8; return { scene, cam: c(t), sun: { az: mix(20, 42, ss(20.6, 26.9, t)), el: mix(38, 34, ss(22.4, 24.4, t)) }, region: t < 22.9 ? { c: [-46, 0, 0], r: 26 } : { c: [14, 30, -40], r: 130 }, look: { exposure: mix(0.9, 1.0, ss(22.6, 24, t)), night: 0, haze: 0.0018 } }; };
}

/* ───────────────────────── 8 to 12: the wall where the shadow is the figure ─────────────────────────
   A ledge of depth d throws a shadow d·tan(sun's height) down the wall. Each ledge is cut to its figure ÷ its benchmark, so one
   brass line across the wall is every benchmark at once, and at the working hour each shadow's foot is the engine's figure. */
const rupees = (v: number) => `₹${v.toLocaleString('en-IN')}`;
const HB = 5.6, TOP = 17.5, HOUR = 57, TAN = Math.tan(HOUR * Math.PI / 180), STOP = 31, stops = kiran.stops as unknown as { lakhs: number; emi: number; fixed: number; tenure: number; low: string; lows: string[]; cr: string; avg: string; pl: Record<string, number[]>; bs: Record<string, number[]>; cf: Record<string, number[]> }[];
const rule = (id: string) => kiran.rules.find((r) => r.id === id)!;
export function wall(): Shot {
  const { scene, k } = world(C.rose), LONG = 230; k.box(LONG / 2 - 62, 0, -3, LONG, 25, 6, '#F4E4DE'); k.box(LONG / 2 - 62, 25, -3, LONG + 2, 1.3, 7, C.rose); for (let i = 0; i < 52; i++) k.box(-60 + i * 4.4, 26.3, -3, 2.3, 2.2, 3, C.sand); k.box(LONG / 2 - 62, 0, 0.6, LONG, 0.9, 1.2, C.coral);
  const cols = [['Interest cover', 'interestCover', -30], ['Average DSCR', 'dscrAverage', -15], ['Security cover', 'securityCover', 0], ['Current ratio', 'currentRatio', 17], ['Lowest DSCR', 'dscrLowest', 33]] as const;
  const ledge = (x: number, title: string, w = 9.8) => { const g = new Kit(scene); g.box(0, 0, 0.5, w, 2.1, 1, C.wine).build(); g.group.position.set(x, TOP, 0); const l = paint(scene, title, 0.76, [x, TOP + 1.02, 0], [0, 0, 0], { col: C.ivory, emit: 0.12, font: 'Wide' }); return (d: number) => { g.group.scale.z = d; l.mesh.position.z = d + 0.02; }; };
  const figs = (x: number, vals: string[], size = 2.4) => { const m = new Map([...new Set(vals)].map((v) => [v, paint(scene, v, size, [x, 0, 0.26], [0, 0, 0], { col: C.ivory, emit: 1.7 })])); return (v: string, y: number, a: number, z = 1) => m.forEach((p, q) => { p.ink(q === v ? a : 0); p.mesh.position.y = y; p.mesh.scale.set(z, z, 1); }); };
  /** Where a figure stands in its shadow: at the foot of it, or on the line while the line would cut it. */
  const stand = (drop: number, mark: number) => { const foot = TOP - drop + Math.min(1.6, Math.max(drop, 0.1) / 2); return mix(Math.max(foot, TOP - mark + 1.5), foot, ss(2.4, 3.2, drop - mark)); };
  const line = (x: number, w: number) => { const b = new Kit(scene); b.box(0, 0, 0, w, 0.34, 0.24, C.saffron, BRASS).build({ emit: 0 }); b.group.position.set(x, TOP - HB - 0.13, 0.08); return { g: b.group, u: ((b.group.children[0] as THREE.Mesh).material as THREE.ShaderMaterial).uniforms }; };
  for (const x of [-30, 17, 33]) for (let i = 1; i <= 30; i++) k.box(x - 5.05 - (i % 5 ? 0.18 : 0.35), TOP - i * 0.5, 0.02, i % 5 ? 0.36 : 0.7, 0.07, 0.06, C.wine, STONE);
  const C5 = cols.map(([title, id, x]) => { const r = rule(id), need = parseFloat(r.level); return { x, id, need, value: Number(r.value), set: ledge(x, title), fig: figs(x, id === 'currentRatio' ? stops.slice(0, STOP + 1).map((s) => s.cr) : id === 'dscrLowest' ? stops.slice(0, STOP + 1).map((s) => s.low) : [r.value]), line: line(x, 11.4), min: paint(scene, `min ${need.toFixed(2)}`, 0.66, [x + 5.1, TOP - HB + 0.86, 0.03], [0, 0, 0], { col: C.wine, align: 'left' }) }; });
  const between = line(-6, 100); between.g.position.z = 0.02; between.g.scale.set(0.62, 0.5, 1); between.g.position.x = -13;
  // the gap a shadow leaves short of its line
  const red = [17, 33].map((x) => { const g = new Kit(scene); g.add(new THREE.PlaneGeometry(9.8, 1), C.red, STONE).build({ emit: 1.1, alpha: 0.9 }); g.group.children[0].userData.noShadow = true; g.group.position.set(x, 0, 0.04); return { g: g.group, u: ((g.group.children[0] as THREE.Mesh).material as THREE.ShaderMaterial).uniforms }; });
  const why = [paint(scene, ['Query:', 'below 1.10'], 1.2, [17, 9.1, 0.03], [0, 0, 0], { col: C.red }), paint(scene, ['Query:', 'below 1.25'], 1.2, [33, 9.1, 0.03], [0, 0, 0], { col: C.red })];
  // the bench of sliders
  const bench = new Kit(scene), BX = 25; bench.group.position.set(BX, 0, 13.5); { const s = new THREE.Shape(); s.moveTo(-5, 0); s.lineTo(5, 0); s.lineTo(5, 1.4); s.lineTo(-5, 7.6); s.closePath(); bench.slab(s, 37, C.indigo, STONE, [0, 0, 0], -Math.PI / 2); } bench.build(); const face = new THREE.Group(); face.position.set(0, 4.5, 0); const tilt = Math.atan2(6.2, 10); face.rotation.x = tilt - Math.PI / 2; bench.group.add(face);
  const slider = (y: number, word: string, vals: string[]) => { const g = new Kit(face); g.box(1.5, y - 0.16, 0.02, 9.4, 0.32, 0.1, C.night, STONE).build(); const kb = new Kit(face); { const c = new THREE.CylinderGeometry(1.0, 1.25, 1.1, 30); c.rotateX(Math.PI / 2); c.translate(0, 0, 0.55); kb.add(c, C.brass, BRASS); } kb.build(); paint(face, word, 1.05, [-17.4, y, 0.04], [0, 0, 0], { col: C.sand, align: 'left' }); const m = new Map([...new Set(vals)].map((v) => [v, paint(face, v, 1.1, [17.6, y, 0.04], [0, 0, 0], { col: C.ivory, emit: 0.15, align: 'right' })])); m.forEach((p) => { p.mesh.position.y = y; }); return (p: number, v: string) => { kb.group.position.set(mix(-2.6, 5.4, p), y, 0); m.forEach((q, n) => q.ink(n === v ? 1 : 0)); }; };
  const S = stops.slice(0, STOP + 1), money = (v: number) => `₹${v.toFixed(1)} lakh`, rent = (v: number) => `₹${v.toFixed(2)} lakh`, mon = (v: number) => `${v} months`;
  const s1 = slider(3.5, 'Loan', S.map((s) => money(s.lakhs))), s2 = slider(0.1, 'Monthly costs', S.map((s) => rent(s.fixed))), s3 = slider(-3.3, 'Repayment', S.map((s) => mon(s.tenure)));
  const at = (t: number) => { const a = clamp((t - 37.35) / 0.8), b = clamp((t - 38.25) / 0.55), c = clamp((t - 38.95) / 0.95); return a * 10 + b * 6 + c * 15; };
  const own = [1.25, 1.3, 1.35, 1.4, 1.45, 1.5].map((v) => v.toFixed(2)), ownP = own.map((v) => paint(scene, ['Your minimum', v], 1.05, [40.2, 0, 0.05], [0, 0, 0], { col: C.wine, align: 'left' }));
  const grip = new Kit(scene); { const c = new THREE.CylinderGeometry(0.7, 0.85, 0.9, 28); c.rotateX(Math.PI / 2); grip.add(c, C.brass, BRASS); } grip.build();
  // the statements: each year's figure on its own turning stone
  const X0 = 76, rowsT: [string, (s: (typeof stops)[number]) => number[]][] = [['Fixed costs', (s) => s.pl.fixed], ['Interest', (s) => s.pl.interest], ['Profit after tax', (s) => s.pl.pat], ['Net worth', (s) => s.bs.worth], ['Term loan', (s) => s.bs.loan], ['Cash at year end', (s) => s.cf.end]];
  const lakh = (v: number) => (v / 1e5).toFixed(1), tiles: { g: THREE.Group; at: number }[] = []; k.box(X0 + 3.6, 1.6, 0.12, 34.5, 20.6, 0.5, C.violet);
  paint(scene, '₹ lakh', 1.0, [X0 - 12.6, 20.4, 0.4], [0, 0, 0], { col: C.sand, align: 'left' }); [1, 2, 3].forEach((y, c) => paint(scene, `Year ${y}`, 1.0, [X0 + 4 + c * 6.4, 20.4, 0.4], [0, 0, 0], { col: C.sand }));
  rowsT.forEach(([label, f], r) => { const y = 17 - r * 2.85; paint(scene, label, 0.9, [X0 - 12.6, y, 0.4], [0, 0, 0], { col: C.ivory, align: 'left' }); const a = f(stops[0]), b = f(stops[STOP]); [0, 1, 2].forEach((c) => { const q = new Kit(scene); q.box(0, -1.15, 0, 5.8, 2.3, 0.6, C.ivory, MARBLE).build(); q.group.position.set(X0 + 4 + c * 6.4, y, 0.95); paint(q.group, lakh(a[c]), 1.45, [0, 0, 0.32], [0, 0, 0], { col: C.plum }); const back = paint(q.group, lakh(b[c]), 1.45, [0, 0, -0.32], [Math.PI, 0, 0], { col: '#0A7A6C' }); back.mesh.renderOrder = 2; tiles.push({ g: q.group, at: 43.35 + c * 0.16 + r * 0.17 }); }); });
  const cases = ['Base case', 'Costs up', 'Worst case'].map((n, i) => ({ x: X0 + 37 + i * 15.5, set: ledge(X0 + 37 + i * 15.5, ['Base', 'Adverse', 'Severe'][i]), fig: figs(X0 + 37 + i * 15.5, [stops[0].lows[i], stops[STOP].lows[i]], 2.5), i, n })); const cl = line(X0 + 52.5, 47); for (const q of [0, 1]) paint(scene, 'min 1.50', 0.72, [X0 + 44.75 + q * 15.5, TOP - HB + 0.8, 0.03], [0, 0, 0], { col: C.wine });
  k.build();
  const c = cam([[26.9, -34, 11, 8, -32, 10.6, 0, 36], [27.6, -22, 10, 38, -19, 11, 0, 37], [29.3, -17, 9.6, 42, -16, 11, 0, 37], [30.9, -11, 9.8, 41, -11, 11, 0, 37], [31.75, 14, 9.8, 32, 16, 11.4, 0, 36], [33.2, 18, 9.8, 29, 18.6, 11.4, 0, 36], [34.1, 32, 10.4, 30, 33, 12.6, 0, 36], [35.2, 33, 10.6, 29, 33.4, 12.6, 0, 36], [36.5, 25, 19, 50, 25, 9.8, 3, 36], [40.0, 25, 18, 48, 25, 10, 3, 36], [41.0, 36, 12, 35, 38.4, 12.2, 0, 36], [42.7, 37.4, 11.8, 34, 38.9, 12.4, 0, 36], [43.6, X0 - 3, 11.6, 36, X0 + 1.5, 11.8, 0, 37], [45.2, X0 + 5, 11.6, 34, X0 + 4.6, 11.8, 0, 37], [46.0, X0 + 50, 9.8, 42, X0 + 51.6, 11.6, 0, 37], [47.2, X0 + 52.5, 10, 41, X0 + 52.5, 11.6, 0, 37], [47.7, X0 + 55, 7, 24, X0 + 52.5, 11, 0, 37]], 0.05);
  return (t) => {
    const el = t < 31 ? mix(9, HOUR, ss(27.0, 30.3, t)) : HOUR, tan = Math.tan(el * Math.PI / 180), s = at(t), i0 = Math.min(STOP, Math.floor(s)), i1 = Math.min(STOP, i0 + 1), f = s - i0, near = stops[Math.round(s)], lerp = (g: (q: (typeof stops)[number]) => number) => mix(g(stops[i0]), g(stops[i1]), f);
    const bench2 = mix(1.25, 1.5, io(41.1, 42.2, t));
    C5.forEach((q) => { const v = q.id === 'currentRatio' ? lerp((x) => Number(x.cr)) : q.id === 'dscrLowest' ? lerp((x) => Number(x.low)) : q.value, d = v / q.need * HB / TAN, drop = d * tan; q.set(d); const said = q.id === 'currentRatio' ? near.cr : q.id === 'dscrLowest' ? near.low : q.value.toFixed(2); const line2 = q.id === 'dscrLowest' ? HB * bench2 / 1.25 : HB, met = ss(-0.05, 0.25, drop - line2); q.fig(said, stand(Math.max(drop, 2.6), line2), ss(2.6, 3.8, drop)); q.line.g.position.y = TOP - line2 - 0.13; q.line.u.uEmit.value = 0.9 * met; q.min.ink(q.id === 'dscrLowest' ? 1 - ss(40.4, 40.8, t) : 1); });
    bench.group.position.y = -9 * (1 - land(35.45, 0.7, t) * (1 - ss(40.25, 40.95, t))); red.forEach((r, i) => { const q = C5[3 + i], on = ss(i ? 33.7 : 31.7, i ? 34.0 : 32.0, t), v = i ? lerp((x) => Number(x.low)) : lerp((x) => Number(x.cr)), gap = Math.max(0, HB - v / q.need * HB); r.g.scale.y = Math.max(0.001, gap - 0.13); r.g.position.y = TOP - HB + (gap - 0.13) / 2 + 0.13; r.g.visible = on > 0 && gap > 0.14; r.u.uAlpha.value = on * (0.78 + 0.16 * Math.sin((t - 32) * 7)); why[i].ink(on * (1 - ss(35.3, 35.8, t))); });
    s1(clamp(s / 10), money(near.lakhs)); s2(clamp((stops[0].fixed - lerp((q) => q.fixed)) / (stops[0].fixed - stops[STOP].fixed)), rent(near.fixed)); s3(clamp((lerp((q) => q.tenure) - 60) / (stops[STOP].tenure - 60)), mon(near.tenure));
    const yb = TOP - HB * bench2 / 1.25; own.forEach((v, i) => { const pick = Math.round((bench2 - 1.25) / 0.05) === i; ownP[i].ink(pick ? ss(40.5, 40.8, t) : 0); ownP[i].mesh.position.y = yb + 0.2; }); grip.group.position.set(33 + 5.9, yb, 0.5); grip.group.visible = t > 40.2 && t < 44;
    tiles.forEach((q) => { const p = land(q.at, 0.5, t); q.g.rotation.x = Math.PI * p; q.g.position.z = 0.95 + 1.5 * Math.sin(Math.PI * clamp(p)); });
    cases.forEach((q) => { const p = land(46.1 + q.i * 0.12, 0.55, t), a = Number(stops[0].lows[q.i]), b = Number(stops[STOP].lows[q.i]), v = mix(a, b, p), d = v / 1.5 * HB / TAN; q.set(d); q.fig(p > 0.5 ? stops[STOP].lows[q.i] : stops[0].lows[q.i], stand(d * TAN, HB), 1, Math.min(1, d * TAN / 3.2)); }); cl.u.uEmit.value = 0.25;
    const x = c(t).at[0]; return { scene, cam: c(t), sun: { az: 0, el }, region: { c: [x, 11, 4], r: t > 42.6 && t < 46.4 ? 44 : 40 }, look: { exposure: mix(0.7, 0.9, ss(14, 50, el)), night: 0, haze: 0.0008, shade: [0.30, 0.24, 0.62] } };
  };
}

/* ───────────────────────── 13: 387 formulas, 387 lamps ───────────────────────── */
export const NICHES = [19, 20, 21, 22, 23, 24];
export function well(): Shot {
  const scene = new THREE.Scene(), k = new Kit(scene), H = 4.2, half = (r: number) => 15.5 + r * 3.7, cols = ['#5A1C48', C.wine, '#A23257', C.rose, C.coral, C.sand];
  const spots: { p: V3; ry: number; o: number }[] = []; const stair: { p: V3; ry: number }[] = [];
  NICHES.forEach((n, r) => { const a = half(r), y = r * H; k.box(0, y, -a - 60, 400, H, 120, cols[r]); for (const s of [-1, 1]) k.box(s * (a + 60), y, 0, 120, H, 2 * a + 0.02, cols[r]); k.box(0, y + H - 0.3, -a + 0.1, 2 * a, 0.34, 0.5, C.ivory); for (const s of [-1, 1]) k.box(s * (a - 0.1), y + H - 0.3, 0, 0.5, 0.34, 2 * a, C.ivory);
    const pitch = (2 * a - 1.4) / n; for (const [side, ry] of [[0, 0], [1, -Math.PI / 2], [-1, Math.PI / 2]] as const) for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * pitch; spots.push({ p: side === 0 ? [u, y + 2.05, -a + 0.03] : [side * (a - 0.03), y + 2.05, u], ry, o: 0 }); if (i % 3 === 1) stair.push({ p: side === 0 ? [u, y, -a + 0.6] : [side * (a - 0.6), y, u], ry }); } });
  k.box(0, -1, 0, 60, 1, 60, C.indigo); k.build(); const pool = new Kit(scene); pool.box(0, 0, 0, 31, 0.5, 31, C.water, WATER).build();
  const zig = new THREE.Shape(); zig.moveTo(-1.7, 0); for (let i = 0; i < 5; i++) { zig.lineTo(-1.7 + i * 0.34, 0.34 * (i + 1)); zig.lineTo(-1.7 + (i + 1) * 0.34, 0.34 * (i + 1)); } for (let i = 4; i >= 0; i--) { zig.lineTo(1.7 - i * 0.34, 0.34 * (i + 1)); zig.lineTo(1.7 - i * 0.34, 0.34 * i); } zig.closePath(); const z = k.many(new THREE.ExtrudeGeometry(zig, { depth: 1.1, bevelEnabled: false }).translate(0, 0, -0.55), stair.length, C.bone); stair.forEach((s, i) => z.set(i, s.p, 1, [0, s.ry, 0]));
  const nicheShape = new THREE.Shape(ogee(0.95, 1.75).getPoints(8)); const dark = k.many(new THREE.ShapeGeometry(nicheShape), spots.length, C.plum), lamp = k.many(new THREE.ShapeGeometry(nicheShape), spots.length, C.saffron, STONE, { emit: 1.35 }); if (spots.length !== kiran.formulas) throw new Error(`${spots.length} niches for ${kiran.formulas} formulas`); lamp.mesh.userData.noShadow = true; dark.mesh.userData.noShadow = true;
  const order = spots.map((s, i) => [Math.hypot(s.p[0], s.p[1] * 1.6, s.p[2] + 14), i]).sort((a, b) => a[0] - b[0]); order.forEach(([, i], r) => { spots[i].o = r / (spots.length - 1); }); spots.forEach((s, i) => dark.set(i, s.p, 1, [0, s.ry, 0]));
  const isle = new Kit(scene); isle.box(0, 0, 0, 25, 1.4, 6, C.ivory, MARBLE); isle.letters('387', 9.4, 2.4, C.brass, BRASS, [0, 1.4, -1.2]); isle.build(); paint(scene, 'live formulas in Excel', 1.45, [0, 0.55, 7.2], FLOOR, { col: C.ivory, emit: 0.35 });
  const c = cam([[47.6, 0, 9, 24, 0, 8, -14, 40], [48.5, 0, 20, 43, 0, 6.6, -5, 40], [49.6, 0, 31, 46, 0, 5.2, -2, 40], [50.2, 0, 58, 24, 0, 2, -3, 40]], 0.05);
  return (t) => { spots.forEach((s, i) => { const p = clamp((t - 47.75 - s.o * 1.25) / 0.16), q = p === 0 ? 0.001 : 1 + 0.35 * Math.sin(Math.PI * p) * (1 - p); const off = 0.02; lamp.set(i, [s.p[0] - Math.sin(-s.ry) * off, s.p[1], s.p[2] + Math.cos(s.ry) * off], [p < 0.02 ? 0.001 : q, p < 0.02 ? 0.001 : q, 1], [0, s.ry, 0]); });
    const g = ss(47.8, 49.1, t); return { scene, cam: c(t), sun: { az: 172, el: mix(56, 62, ss(47.6, 50.2, t)) }, region: { c: [0, 8, 0], r: 50 }, look: { exposure: 1.05, night: 0, haze: 0.0022 }, points: [{ p: [0, 5, -10], c: warm(0.5 * g), r: 9 }, { p: [-13, 9, 2], c: warm(0.4 * g), r: 8 }, { p: [13, 9, 2], c: warm(0.4 * g), r: 8 }] }; };
}

/* ───────────────────────── 14: noon, and no shadow at all ───────────────────────── */
export function zero(): Shot {
  const { scene, k } = world(C.coral); k.cyl(0, 0, 0, 30, 0.4, '#B8385F', STONE, 30, 100); for (const r of [29.2, 21]) { const g = new THREE.RingGeometry(r, r + 0.25, 120); g.rotateX(-Math.PI / 2); g.translate(0, 0.43, 0); k.add(g, C.brass, BRASS); }
  for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, q = i % 4 === 0; k.box(Math.sin(a) * 25.2, 0.4, Math.cos(a) * 25.2, q ? 1.5 : 0.8, q ? 8 : 4.4, q ? 1.5 : 0.8, q ? C.saffron : C.wine, STONE, a); }
  for (let x = -5; x <= 5; x++) for (let z = -3; z <= 3; z++) if (Math.hypot(x * 11, z * 11) > 34) { k.box(x * 11, 0, z * 11, 4, 9 + ((x * 7 + z * 13) & 3) * 2, 4, [C.violet, C.coral, C.wine, C.indigo][(x + z * 3) & 3]); k.box(x * 11, 9 + ((x * 7 + z * 13) & 3) * 2, z * 11, 5, 0.6, 5, C.ivory); }
  k.letters('Variance', 6.2, 3.2, C.ivory, MARBLE, [0, 0.4, -7.2], { flat: true }); k.build(); const o = new Kit(scene); o.letters('0', 17.5, 5, C.ivory, MARBLE, [0, 0, 0], { flat: true, bevel: 0.1 }); o.build();
  const c = path([[50.15, 7, 78, 20, 0, 0, 1.5, 38], [51.3, 0, 82, 2.5, 0, 0, 1.6, 38], [52.1, 0, 78, 1.2, 0, 0, 1.6, 37]]);
  return (t) => { const [x, y, z, a, b, d, f] = c(t), n = io(50.1, 51.45, t); o.group.position.set(0, 0.4 - 6 * (1 - land(50.95, 0.4, t)), 14.4); return { scene, cam: { pos: [x, y, z], at: [a, b, d], fov: f, lens: 0.05 }, sun: { az: 128, el: mix(27, 89.9, n) }, region: { c: [0, 4, 2], r: 56 }, look: { exposure: mix(0.94, 0.72, n), night: 0, haze: 0.0008 } }; };
}

/* ───────────────────────── 15: the three files ───────────────────────── */
/** The issued workbook's own check, drawn cell for cell from the file the site makes. */
function workbook(): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = 1000; c.height = 1414; const g = c.getContext('2d')!, cell = kiran.sheet as unknown as Record<string, { v: string | number }>, inr = (v: number) => v.toLocaleString('en-IN'); g.fillStyle = '#fff'; g.fillRect(0, 0, 1000, 1414); g.fillStyle = '#167345'; g.fillRect(0, 0, 1000, 92); g.fillStyle = '#fff'; g.font = '44px Wide'; g.fillText('Excel', 30, 62); g.fillStyle = '#F1F3F2'; g.fillRect(0, 92, 1000, 92); g.fillStyle = '#167345'; g.font = '46px Text'; g.fillText('fx', 30, 154); g.fillStyle = '#1b1b2b'; g.font = '40px Text'; g.fillText(kiran.book[0], 108, 153);
  const rows = Object.keys(cell).filter((q) => /^A\d+$/.test(q)).map((q) => Number(q.slice(1))).filter((r) => cell[`A${r}`]).sort((a, b) => a - b).slice(0, 14); let y = 184; const h = 87;
  for (const r of rows) { g.strokeStyle = '#D5DAD7'; g.lineWidth = 3; g.strokeRect(0, y, 90, h); g.strokeRect(90, y, 610, h); g.strokeRect(700, y, 300, h); g.fillStyle = '#7b8580'; g.font = '34px Text'; g.textAlign = 'center'; g.fillText(String(r), 45, y + 57); g.textAlign = 'left'; g.fillStyle = '#1b1b2b'; let s = 40; const label = String(cell[`A${r}`].v); do { g.font = `${s}px Text`; s -= 2; } while (g.measureText(label).width > 580); g.fillText(label, 106, y + 57); const v = cell[`B${r}`]?.v; if (v !== undefined) { g.textAlign = 'right'; g.font = '40px Text'; g.fillText(typeof v === 'number' ? inr(v) : String(v), 984, y + 57); g.textAlign = 'left'; } y += h; }
  return c;
}
export function files(add: (n: string, c: HTMLCanvasElement) => void): Shot {
  add('workbook', workbook()); const { scene, k } = world(C.violet); for (let i = 0; i < 12; i++) { const x = -70 + i * 15; k.box(x, 0, -44 - (i % 3) * 12, 9, 16 + (i * 23) % 22, 9, [C.rose, C.coral, C.wine][i % 3]); k.box(x, 16 + (i * 23) % 22, -44 - (i % 3) * 12, 10, 0.8, 10, C.sand); } k.box(0, 0, 0, 90, 0.5, 26, C.rose); k.build();
  const S = ([['PDF', 'pdf-glance', C.red, 51.95], ['Excel', 'workbook', '#1E8A5A', 53.22], ['Word', 'word-glance', '#2D62C8', 54.55]] as const).map(([w, p, col, at], i) => { const g = new Kit(scene), W = 11.6, H = W * 1.414, B = 6; g.group.position.set((i - 1) * 21, 0, 0); g.group.rotation.y = (1 - i) * 0.16; g.box(0, B, 0, W + 1, H + 1, 1.7, C.ivory, MARBLE); g.box(0, 0.5, 0, W + 3, B - 0.5, 4, C.ivory, MARBLE); g.box(0, B - 0.5, 0, W + 3.6, 0.5, 4.6, C.saffron); g.build(); sheet(g.group, p, W, [0, H / 2 + B + 0.5, 0.87]); const l = new Kit(g.group); l.letters(w, 5, 1.3, col, STONE, [0, 0.5, 3.4]); l.build({ emit: 0.5, face: false }); return { g: g.group, l: l.group, at }; });
  const cap = new Kit(S[2].g); cap.box(0, 0, 0, 13.4, 2.7, 2.2, C.brass, BRASS).build(); const cp = paint(cap.group, 'Your letterhead', 1.12, [0, 1.35, 1.13], [0, 0, 0], { col: C.plum });
  const c = cam([[51.9, -26, 5, 38, -20.6, 10.6, 0, 43], [53.0, -20, 6.4, 34.5, -19.8, 10.8, 0, 43], [53.55, -3, 6, 34.5, -0.4, 10.8, 0, 43], [54.4, 0.6, 6.2, 34, 0.4, 10.8, 0, 43], [54.9, 16, 6.2, 35, 19.8, 11.6, 0, 43], [55.65, 15, 6.6, 37, 19, 11, 0, 41], [56.25, 2, 7, 50, 1, 11, 0, 40], [56.66, 0, 6.4, 52, 0, 11, 0, 40]], 0.05);
  return (t) => { S.forEach((s) => { s.g.position.y = -24 * (1 - land(s.at, 0.5, t)); s.l.position.y = 0; }); const q = land(55.3, 0.4, t); cap.group.position.set(0, mix(38, 20.6, q), 0); cap.group.visible = t > 55.25; cp.ink(1); return { scene, cam: c(t), sun: { az: mix(58, 66, ss(52, 56.6, t)), el: mix(27, 15, ss(52, 56.6, t)) }, region: { c: [0, 8, -4], r: 46 }, look: { exposure: 1.0, night: 0, haze: 0.0032 } }; };
}

/* ───────────────────────── 16 and 17: an open gate, a lamp in a niche ───────────────────────── */
export function open(): Shot {
  const { scene, k } = world(C.coral), s = rect(70, 34); s.holes.push(ogee(19, 22)); k.slab(s, 6, C.indigo, STONE, [0, 0, 0]); const rim = rect(25, 26.5); rim.holes.push(ogee(19, 22)); k.slab(rim, 1.2, C.saffron, STONE, [0, 0, 3.4]); k.box(0, 34, 0, 72, 1.2, 8, C.ivory); paint(scene, 'No sign-up', 4.6, [0, 29.8, 3.04], [0, 0, 0], { col: C.ivory, emit: 0.3 });
  // the wall of niches beyond it
  const Z = -92, w = rect(150, 60), P: V3[] = []; for (let r = 0; r < 4; r++) for (let i = -5; i <= 5; i++) { const x = i * 11, y = 3 + r * 13.4; w.holes.push(ogee(7, 10.4, x, y)); P.push([x, y, Z]); } k.slab(w, 5, C.wine, STONE, [0, 0, Z]); k.box(0, 0, Z - 5, 150, 60, 3, C.plum); for (let i = 0; i < 6; i++) for (const q of [-1, 1]) k.box(q * 21, 0, -16 - i * 13, 4, 13, 4, i % 2 ? C.rose : C.violet); k.build();
  const hx = 0, hy = 3 + 13.4, F = new Kit(scene); F.box(0, 0, 0, 4.6, 6.6, 0.7, C.ivory, MARBLE).build(); sheet(F.group, 'pdf-glance', 4.2, [0, 3.3, 0.37]); F.group.position.set(hx, hy, Z + 0.4); const save = paint(scene, 'Sign in to save your work', 1.1, [0, hy - 1.5, Z + 2.55], [0, 0, 0], { col: C.sand, emit: 0.4 });
  const c = cam([[56.6, -5, 5, 62, 0, 17, 0, 38], [57.3, -1, 6.5, 44, 0, 17.5, 0, 38], [57.85, 0, 9, 14, 0, 16, -50, 39], [58.3, 0, 13, -22, 0, 18.6, Z, 40], [59.2, 0, 18, -60, 0, 18.6, Z, 37], [60.5, 0, 18.8, -65, 0, 18.6, Z, 36]], 0.04);
  return (t) => { const lampOn = ss(58.5, 59.0, t), n = ss(57.9, 59.4, t); F.group.position.z = Z + mix(6, 0.4, outX(58.5, 59.2, t)); F.group.visible = t > 58; save.ink(ss(58.9, 59.3, t)); const fl = 0.94 + 0.06 * Math.sin(t * 17) * Math.sin(t * 7.3); return { scene, cam: c(t), sun: { az: mix(28, 38, n), el: mix(9, -6, n) }, region: t < 57.7 ? { c: [0, 14, 4], r: 44 } : { c: [0, 14, -60], r: 58 }, look: { exposure: mix(1.0, 1.4, n), night: n, haze: 0.0032 }, points: [{ p: [hx, hy + 5, Z + 3.6], c: warm(0.42 * lampOn * fl), r: 5.5 }, { p: [hx, hy + 8.6, Z + 1.2], c: warm(0.45 * lampOn * fl), r: 3 }] }; };
}
