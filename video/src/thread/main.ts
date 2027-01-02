/** Draws any second of the film on one canvas: the cloth through the lens, then the words being said in a strip of their own. */
import * as THREE from 'three';
import { Lens, U } from './gl';
import { atChar, build, said, STRIP, TOTAL, written } from './scene';
import SCRIPT from './script.json';

/** What is said, as short lines, each up while it is heard: split at the sentences and the commas, and timed by the letters of the line itself. */
const lines = (most: number) => SCRIPT.flatMap(({ id, say }) => {
  const parts: [number, number][] = [], cut = (from: number, to: number, re: RegExp): [number, number][] => { const out: [number, number][] = []; let a = from; for (const m of say.slice(from, to).matchAll(re)) { const e = from + m.index! + 1; out.push([a, e]); a = from + m.index! + m[0].length; } if (a < to) out.push([a, to]); return out; };
  for (const [a, b] of cut(0, say.length, /\.(\s+|$)/g)) { if (b - a <= most) { const p = parts[parts.length - 1]; if (p && b - p[0] <= most * 0.56 && p[1] - p[0] < 22 && b - a < 22) p[1] = b; else parts.push([a, b]); continue; }
    let now: [number, number] | undefined; for (const c of cut(a, b, /,\s+/g)) { if (now && c[1] - now[0] <= most) now[1] = c[1]; else { if (now) parts.push(now); now = c; } } if (now) parts.push(now); }
  return parts.map(([a, b], k) => ({ text: say.slice(a, b).replace('अर्थगणित dot com', 'arthaganit.com').replace('अर्थगणित', 'Arthaganit'), s: atChar(id, a) - 0.1, e: k === parts.length - 1 ? atChar(id, b, true) + 0.4 : Math.min(atChar(id, b, true) + 0.4, atChar(id, parts[k + 1]![0]) - 0.1) })); });

interface Seen { text: string; x0: number; x1: number; y0: number; y1: number; at: number; end: number; under?: string; /** a figure on a bar, or its year: its row on its piece, where the seams on its two sides run, and how flat it lies to the eye (1, and 0 edge-on, as the cloth turns over) */ bar?: [piece: number, left: number, right: number, flat: number] }
declare global { interface Window { ready?: boolean; total?: number; start(w: number, h: number): Promise<void>; draw(t: number): number; audit(t: number): Seen[]; subs(): { text: string; s: number; e: number }[]; said: typeof said } }
window.start = async (w, h) => {
  const V = w > h; await Promise.all([500, 600, 700].map((k) => document.fonts.load(`${k} 40px Anek`, 'Arthaganit ₹ 0123')));
  const gl = document.createElement('canvas'), out = document.querySelector<HTMLCanvasElement>('#film')!; gl.width = out.width = w; gl.height = out.height = h; const c = out.getContext('2d')!;
  const r = new THREE.WebGLRenderer({ canvas: gl, antialias: false, preserveDrawingBuffer: true }); r.setSize(w, h, false); r.outputColorSpace = THREE.LinearSRGBColorSpace;
  const lens = new Lens(r, w, h), world = build(V), cam = new THREE.PerspectiveCamera(26, w / h, 0.4, 260), strip = V ? STRIP.wide : STRIP.tall, subs = lines(64), tan = Math.tan(13 * Math.PI / 180);
  await new Promise<void>((f) => { const m = THREE.DefaultLoadingManager; m.onLoad = () => f(); setTimeout(f, 4000); });
  /* the eye looks at the middle of what stands above the strip, so a shot is framed without the strip in mind */
  cam.setViewOffset(w, h, 0, strip / 2 * h, w, h);
  const place = (t: number) => { const s = world.frame(t), d = s.h / (1 - strip) / 2 / tan; cam.position.set(s.x + Math.sin(s.az) * Math.sin(s.tilt) * d, s.y - Math.cos(s.az) * Math.sin(s.tilt) * d, Math.cos(s.tilt) * d); cam.up.set(0, 1, 0); cam.lookAt(s.x, s.y, 0); cam.near = Math.max(0.4, d * 0.12); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return { s, d }; };
  const dark = c.createLinearGradient(0, h * (1 - strip * 1.12), 0, h); dark.addColorStop(0, 'rgba(17,12,9,0)'); dark.addColorStop(0.06, 'rgba(17,12,9,.7)'); dark.addColorStop(0.107, 'rgba(17,12,9,.99)'); dark.addColorStop(1, 'rgba(17,12,9,.995)');
  window.draw = (t) => {
    const { s, d } = place(t); U.uCam.value.copy(cam.position); U.uSpot.value.set(s.x, s.y, s.h * (V ? 1.1 : 0.76) * s.pool); lens.shoot(world.scene, cam, d, s.ap, s.fade); c.drawImage(gl, 0, 0);
    c.fillStyle = dark; c.fillRect(0, h * (1 - strip * 1.5), w, h * strip * 1.5);
    const now = subs.find((x) => t >= x.s && t < x.e); if (now) { const size = Math.round(V ? h * 0.046 : w * 0.06); c.font = `600 ${size}px Anek`; c.textAlign = 'center'; c.textBaseline = 'middle'; const rows = [now.text], room = w * 0.9; if (c.measureText(now.text).width > room) { const ws = now.text.split(' '); let best = 1, gap = 1e9; for (let i = 1; i < ws.length; i++) { const d = Math.abs(c.measureText(ws.slice(0, i).join(' ')).width - c.measureText(ws.slice(i).join(' ')).width); if (d < gap) { gap = d; best = i; } } rows.splice(0, 1, ws.slice(0, best).join(' '), ws.slice(best).join(' ')); }
      const lead = size * 1.2, y = h * (1 - strip * (V ? 0.47 : 0.52)); c.globalAlpha = Math.min(1, (t - now.s) / 0.12, (now.e - t) / 0.1); c.fillStyle = '#f7efe0'; rows.forEach((x, i) => c.fillText(x, w / 2, y + (i - (rows.length - 1) / 2) * lead + size * 0.05)); c.globalAlpha = 1; }
    return r.info.render.triangles; };
  /* every line written on the cloth at a second, as the box it takes of the picture (0 to 1, from the top left) */
  const p = new THREE.Vector3(), ray = new THREE.Raycaster(), eye = new THREE.Vector2(); window.audit = (t) => { place(t); world.scene.updateMatrixWorld(true); const list: Seen[] = [], things = world.scene.children.filter((o) => o.visible && o.userData.thing);
    /* a thing that lies over a line is met before the cloth is, at one of 27 points of the line */
    const over = (q: (typeof written)[number]): string | undefined => { for (let i = 0; i <= 8; i++) for (const k of [0.2, 0.5, 0.8]) { p.set(q.x0 + (q.x1 - q.x0) * i / 8, q.y0 + (q.y1 - q.y0) * k, 0.05).applyMatrix4(q.g.matrixWorld).project(cam); if (Math.abs(p.x) > 1 || Math.abs(p.y) > 1) continue; ray.setFromCamera(eye.set(p.x, p.y), cam); for (const o of things) if (ray.intersectObject(o, true).some((x) => x.object.visible && x.object.name !== 'shadow')) return String(o.userData.thing); } return undefined; }; for (const q of written) { if (t < q.at || (q.out !== undefined && t > q.out) || q.gone?.()) continue; let g: THREE.Object3D | null = q.g, on = true; while (g) { on &&= g.visible; g = g.parent; } if (!on) continue; const xs: number[] = [], ys: number[] = []; for (const [x, y] of [[q.x0, q.y0], [q.x1, q.y0], [q.x0, q.y1], [q.x1, q.y1]] as const) { p.set(x, y, 0.05).applyMatrix4(q.g.matrixWorld).project(cam); xs.push(p.x / 2 + 0.5); ys.push(0.5 - p.y / 2); } const side = (x: number) => p.set(x, q.y0, 0.05).applyMatrix4(q.g.matrixWorld).project(cam).x / 2 + 0.5; if (xs[1]! > xs[0]!) /* the far face of a turned cloth is not seen */ list.push({ text: q.text, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys), at: q.at, end: q.end, under: things.length ? over(q) : undefined, ...(q.bar ? { bar: [q.g.id + q.bar[2] / 2, side(q.bar[0]), side(q.bar[1]), (xs[1]! - xs[0]!) * w / (q.x1 - q.x0) / ((Math.max(...ys) - Math.min(...ys)) * h / (q.y1 - q.y0))] } : {}) }); } return list; };
  window.total = TOTAL; window.said = said; window.subs = () => subs; window.ready = true;
};
