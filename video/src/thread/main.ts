/** Draws any second of the film on one canvas: the cloth through the lens, then the words being said. */
import * as THREE from 'three';
import { Lens, U } from './gl';
import { build, said, TOTAL } from './scene';
import SCRIPT from './script.json';
import TIMES from './times.json';

/** What is said, as short lines on screen, each up while it is spoken. */
const lines = (most: number) => SCRIPT.flatMap(({ id, say }) => {
  const words = say.replace('अर्थगणित dot com', 'arthaganit.com').replace('अर्थगणित', 'Arthaganit'), t = (TIMES as unknown as Record<string, { s: number; d: number }>)[id]!, bits: string[] = [];
  for (const s of words.split(/(?<=\.)\s+/)) { let now = ''; for (const part of s.length <= most ? [s] : s.split(/(?<=,)\s+/)) { if (now && now.length + part.length + 1 > most) { bits.push(now); now = part; } else now = now ? `${now} ${part}` : part; } const last = bits[bits.length - 1]; if (last && /\.$/.test(last) && last.length + now.length + 1 <= most * 0.62) bits[bits.length - 1] = `${last} ${now}`; else bits.push(now); }
  const all = bits.join(' ').length; let at = 0; return bits.map((b, k) => { const s = t.s + t.d * at / all; at += b.length + 1; return { text: b, s: s - 0.08, e: k === bits.length - 1 ? t.s + t.d + 0.45 : t.s + t.d * at / all - 0.08 }; }); });

declare global { interface Window { ready?: boolean; total?: number; start(w: number, h: number): Promise<void>; draw(t: number): number; said: typeof said } }
window.start = async (w, h) => {
  const V = w > h; await Promise.all([500, 600, 700].map((k) => document.fonts.load(`${k} 40px Anek`, 'Arthaganit ₹ 0123')));
  const gl = document.createElement('canvas'), out = document.querySelector<HTMLCanvasElement>('#film')!; gl.width = out.width = w; gl.height = out.height = h; const c = out.getContext('2d')!;
  const r = new THREE.WebGLRenderer({ canvas: gl, antialias: false, preserveDrawingBuffer: true }); r.setSize(w, h, false); r.outputColorSpace = THREE.LinearSRGBColorSpace;
  const lens = new Lens(r, w, h), world = build(V), cam = new THREE.PerspectiveCamera(26, w / h, 0.4, 260), subs = lines(64), tan = Math.tan(13 * Math.PI / 180);
  await new Promise<void>((f) => { const m = THREE.DefaultLoadingManager; m.onLoad = () => f(); setTimeout(f, 4000); });
  window.draw = (t) => {
    const s = world.frame(t), d = s.h / 2 / tan; cam.position.set(s.x + Math.sin(s.az) * Math.sin(s.tilt) * d, s.y - Math.cos(s.az) * Math.sin(s.tilt) * d, Math.cos(s.tilt) * d); cam.up.set(0, 1, 0); cam.lookAt(s.x, s.y, 0); cam.near = Math.max(0.4, d * 0.12); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); U.uCam.value.copy(cam.position); U.uSpot.value.set(s.x, s.y + s.h * 0.05, s.h * (V ? 0.98 : 0.66) * s.pool); lens.shoot(world.scene, cam, d, s.ap, s.fade); c.drawImage(gl, 0, 0);
    const now = subs.find((x) => t >= x.s && t < x.e); if (now) { const size = Math.round(V ? h * 0.044 : w * 0.058), k = Math.min(1, (t - now.s) / 0.14); c.font = `600 ${size}px Anek`; c.textAlign = 'center'; c.textBaseline = 'middle'; const rows = [now.text], room = w * (V ? 0.8 : 0.82); if (c.measureText(now.text).width > room) { const ws = now.text.split(' '); let best = 1, gap = 1e9; for (let i = 1; i < ws.length; i++) { const d = Math.abs(c.measureText(ws.slice(0, i).join(' ')).width - c.measureText(ws.slice(i).join(' ')).width); if (d < gap) { gap = d; best = i; } } rows.splice(0, 1, ws.slice(0, best).join(' '), ws.slice(best).join(' ')); }
      const lead = size * 1.24, pad = size * 0.62, bh = size * 0.42 + lead * rows.length, tw = Math.max(...rows.map((x) => c.measureText(x).width)), y = V ? h * 0.918 : h * 0.8; c.globalAlpha = k; c.fillStyle = 'rgba(20,15,12,.82)'; c.beginPath(); c.roundRect(w / 2 - tw / 2 - pad, y - bh / 2, tw + pad * 2, bh, size * 0.16); c.fill(); c.fillStyle = '#f7efe0'; rows.forEach((x, i) => c.fillText(x, w / 2, y + (i - (rows.length - 1) / 2) * lead + size * 0.05)); c.globalAlpha = 1; }
    return r.info.render.triangles; };
  window.total = TOTAL; window.said = said; window.ready = true;
};
