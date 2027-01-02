/** The cover of "One thread", sewn from the film's own cloth: a stitch for each of the first year's 12 EMIs, the ones the year has no money for torn open. */
import * as THREE from 'three';
import FIG from './figures.json';
import { blob, cloth, cord, Lens, type Stitch, thread, U } from './gl';
import { ring } from './props';
import { INK, words } from './sew';

const DUE = 12;
declare global { interface Window { ready?: boolean; total?: number; start(w: number, h: number): Promise<void>; draw(t: number): number } }
window.start = async (w, h) => {
  const V = w > h, pick = <T,>(wide: T, tall: T): T => V ? wide : tall, paid = FIG.before.emis;
  await Promise.all([600, 700].map((k) => document.fonts.load(`${k} 40px Anek`, 'Money 0123')));
  const gl = document.createElement('canvas'), out = document.querySelector<HTMLCanvasElement>('#film')!; gl.width = out.width = w; gl.height = out.height = h;
  const r = new THREE.WebGLRenderer({ canvas: gl, antialias: false, preserveDrawingBuffer: true }); r.setSize(w, h, false); r.outputColorSpace = THREE.LinearSRGBColorSpace;
  const lens = new Lens(r, w, h), cam = new THREE.PerspectiveCamera(26, w / h, 0.4, 260), scene = new THREE.Scene(); scene.background = new THREE.Color('#17120e');
  const step = pick(1.27, 0.655), x0 = -step * (DUE - 1) / 2 - pick(0.25, 0.1), at = (i: number) => x0 + i * step, tear = at((paid + DUE - 1) / 2), wide = step * 1.55, amp = pick(2.3, 1.9), reach = pick(0.52, 0.42), thick = pick(0.23, 0.16);
  U.uT.value = 100; U.uGap.value.set(0, tear, wide, amp);
  const table = cloth(60, 60, 'canvas', { puff: 0, hem: 0, segs: 1.4 }); scene.add(table);
  const board = (cw: number, ch: number, weave: 'navy' | 'khaki', y: number, side: number) => { const g = new THREE.Group(), face = cloth(cw, ch, weave, { side, puff: 0.07 }), shade = blob(); (shade.material.uniforms.uS!.value as THREE.Vector2).set(cw, ch); shade.material.uniforms.uK!.value = 0.5; shade.position.set(0.14, -0.16, -0.085); g.position.set(0, y, 0.1); g.add(shade, face); scene.add(g); return g; };
  const W = pick(22, 13), H = pick(8, 13), low = pick(6, 9), top = board(W, H, 'navy', H / 2, 1); board(W, low, 'khaki', -low / 2, -1);
  /* what the cloth says */
  const size = pick(1.95, 1.8), lead = pick(2.02, 1.82), rows = pick([`Money for ${paid} EMIs`, `${DUE} EMIs are due`], ['Money for', `${paid} EMIs`, `${DUE} EMIs`, 'are due']), first = pick(2.08, 1.95), left = pick(-7.45, -3.78), half: [number, number] = [W / 2, H / 2];
  const sewn: Stitch[] = rows.flatMap((text, i) => words(text, left, first + (rows.length - 1 - i) * lead + (i < rows.length / 2 ? pick(0, 0.25) : 0) - H / 2, { size, c: i < rows.length / 2 ? INK.cream : '#ff8674', at: 0, weight: 700 }));
  /* each stitch has its number, so that it is read as one EMI */
  for (let i = 0; i < DUE; i++) sewn.push(...words(String(i + 1), at(i) + (i < paid ? 0 : pick(0.1, 0.08) * (i === paid ? -1 : 1)), pick(0.86, 0.68) + (i < paid ? 0 : pick(0.34, 0.24)) - H / 2, { size: pick(0.62, 0.42), c: i < paid ? INK.cream : '#ff8674', at: 0, weight: 700, align: 'center' }));
  top.add(thread(sewn, half, { puff: 0.07 }));
  /* a stitch for each EMI of the year: the ones with money behind them hold, the others have snapped */
  const g = (x: number) => amp * Math.exp(-(((x - tear) / wide) ** 2)), up = (x: number) => g(x) * 0.25 * 0.86, dn = (x: number) => g(x) * 0.8 * 0.86, list: Stitch[] = [];
  for (let i = 0; i < DUE; i++) { const x = at(i), y1 = reach + up(x), y2 = -reach - dn(x); if (i < paid) { list.push({ ax: x - 0.03, ay: y1, bx: x + 0.03, by: y2, w: thick, c: INK.red, at: 0, up: 0.8 }); continue; }
    const s = i === paid ? -1 : 1, k = reach / 0.3; list.push({ ax: x, ay: y1, bx: x + s * 0.09 * k, by: y1 - 0.26 * k, w: thick * 0.95, c: INK.red, at: 0 }, { ax: x + s * 0.09 * k, ay: y1 - 0.25 * k, bx: x + s * 0.22 * k, by: y1 - 0.2 * k, w: thick * 0.6, c: INK.red, at: 0 }, { ax: x, ay: y2, bx: x - s * 0.08 * k, by: y2 + 0.24 * k, w: thick * 0.95, c: INK.red, at: 0 }, { ax: x - s * 0.08 * k, ay: y2 + 0.23 * k, bx: x - s * 0.22 * k, by: y2 + 0.24 * k, w: thick * 0.6, c: INK.red, at: 0 }); }
  const seam = thread(list, [1e3, 1e3], { puff: 0, lift: 0.2 }); scene.add(seam);
  /* the loan pulls on the lower cloth */
  if (!V) for (const x of [-2.9, 2.6]) { const q = ring(0.34), rope = cord('#e9dfc8', 0.24, 30); q.position.set(x, -4.3, 0.3); rope.put([new THREE.Vector3(x + 0.1, -4.5, 0.42), new THREE.Vector3(x, -7, 0.6), new THREE.Vector3(x * 1.1, -11, 1.4)]); scene.add(q, rope); }
  await new Promise((f) => setTimeout(f, 50));
  window.draw = () => {
    const eye = pick({ y: 1.62, h: 9.3, tilt: 0.2 }, { y: 2.1, h: 16.6, tilt: 0.16 }), d = eye.h / 2 / Math.tan(13 * Math.PI / 180); cam.position.set(0, eye.y - Math.sin(eye.tilt) * d, Math.cos(eye.tilt) * d); cam.lookAt(0, eye.y, 0); cam.near = d * 0.12; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    U.uCam.value.copy(cam.position); U.uSpot.value.set(0, eye.y, eye.h * pick(1.25, 0.9)); lens.shoot(scene, cam, d, 0.6, 1); out.getContext('2d')!.drawImage(gl, 0, 0); return r.info.render.triangles; };
  window.total = 1; window.ready = true;
};
