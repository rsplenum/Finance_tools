/**
 * The cover engine's motifs (REV43b, D-UX-437): what each trade makes, drawn in code. Each motif is a small parametric
 * vector drawing in a 100-unit box centred on the pen's origin (−50 to 50), its parts named by role (deep, tone, soft,
 * accent, and the ground behind it for holes), never by colour: the kit paints them in the trade's colours, in one ink,
 * in ink lines or in the plain navy (cover-pen.ts). Flat, geometric shapes of one weight, so a field of them reads as a
 * printed repeat and one of them, large, as a poster: never clip-art, never a figure.
 */
import type { Ink, Kit, Motif, Palette, Role } from './cover-pen';

// ---- Shared pieces ----

/** A box in isometric, its front bottom corner at (x, y), each side `s`; its edges cut in the ground. */
function iso(k: Kit, x: number, y: number, s: number, top: Role = 'soft', left: Role = 'tone', right: Role = 'deep') {
  const p = k.p, c = 0.866 * s, h = 0.5 * s;
  const F: [number, number] = [x, y], R: [number, number] = [x + c, y - h], Lb: [number, number] = [x - c, y - h];
  const Ft: [number, number] = [x, y - s], Rt: [number, number] = [x + c, y - h - s], Lt: [number, number] = [x - c, y - h - s], Bt: [number, number] = [x, y - 2 * s];
  p.poly([F, Lb, Lt, Ft]); k.f(left);
  p.poly([F, R, Rt, Ft]); k.f(right);
  p.poly([Ft, Rt, Bt, Lt]); k.f(top);
  p.M(...F).L(...Ft).M(...Lt).L(...Ft).L(...Rt); k.cut('ground', s * 0.035);
  return { Ft, Rt, Lt, Bt };
}

/** A grain of rice or wheat: an ellipse along `rot`, its crease cut. */
function grain(k: Kit, x: number, y: number, len: number, rot: number, role: Role = 'tone') {
  const p = k.p;
  p.save().at(x, y, rot);
  p.ellipse(0, 0, len / 2, len * 0.21); k.f(role);
  if (k.mode !== 'plain') { p.M(-len * 0.28, 0).C(-len * 0.1, len * 0.05, len * 0.1, len * 0.05, len * 0.28, 0); k.cut('soft', len * 0.06); }
  p.restore();
}

// ---- Food and grain ----

const wheat: Motif = (k) => {
  const p = k.p;
  p.M(0, 48).C(2, 24, -2, 4, 0, -18); k.s('deep', 2.6);
  for (let i = 0; i < 6; i++) {
    const y = 16 - i * 11, gl = 17 - i * 1.3;
    for (const side of [-1, 1]) {
      const a = -Math.PI / 2 + side * 0.6;
      grain(k, side * 1.6 + Math.cos(a) * gl * 0.48, y + Math.sin(a) * gl * 0.48, gl, a, 'tone');
      if (k.mode !== 'mono') { const tx = side * 1.6 + Math.cos(a) * gl, ty = y + Math.sin(a) * gl; p.M(tx, ty).L(tx + Math.cos(a - side * 0.25) * 12, ty + Math.sin(a - side * 0.25) * 12); k.s('deep', 0.9); }
    }
  }
  grain(k, 0, -46, 14, -Math.PI / 2, 'tone');
};

const chilli: Motif = (k) => {
  const p = k.p;
  p.save().at(-40, -12, 0.42);
  const len = 92, w = 12;
  p.M(0, -w).C(len * 0.4, -w * 1.35, len * 0.82, -w * 0.2, len, len * 0.26).C(len * 0.8, len * 0.1, len * 0.42, w * 1.45, 0, w).Z(); k.f('accent');
  p.M(len * 0.14, -w * 0.45).C(len * 0.4, -w * 0.78, len * 0.62, -w * 0.4, len * 0.8, 0); k.cut('soft', 2.2);
  p.M(w * 0.5, -w * 1.1).C(w * 0.1, -w * 0.5, w * 0.1, w * 0.5, w * 0.5, w * 1.1).L(-w * 0.35, w * 0.9).C(-w * 0.6, w * 0.3, -w * 0.6, -w * 0.3, -w * 0.35, -w * 0.9).Z(); k.f('deep');
  p.M(-w * 0.4, 0).C(-w * 1.1, -w * 0.1, -w * 1.5, -w * 1, -w * 1.1, -w * 1.9); k.s('deep', 4);
  p.restore();
};

const bowl: Motif = (k) => {
  const p = k.p;
  p.M(-36, 0).C(-32, -30, 32, -30, 36, 0).Z(); k.f('soft');
  for (const [x, y, r] of [[-20, -8, 0.5], [-6, -14, -0.3], [8, -13, 0.4], [22, -6, -0.6], [-12, -3, 0.1], [4, -4, -0.5], [-2, -22, 0.2], [14, -20, -0.2]] as const) grain(k, x, y, 10, r, 'tone');
  p.M(-44, 2).C(-44, 42, 44, 42, 44, 2).Z(); k.f('deep');
  p.M(-38, 10).C(-30, 26, -14, 31, 2, 32); k.cut('tone', 2.4);
  p.rect(-14, 34, 28, 7); k.f('deep');
  p.ellipse(0, 2, 44, 5); k.f('accent');
};

const sack: Motif = (k) => {
  const p = k.p;
  p.M(-24, -24).C(-40, -10, -40, 32, -30, 46).L(30, 46).C(40, 32, 40, -10, 24, -24).Z(); k.f('soft');
  p.M(-12, -32).C(-20, -48, -4, -48, 0, -38).C(4, -48, 20, -48, 12, -32).Z(); k.f('soft');
  p.rrect(-15, -31, 30, 8, 3); k.f('deep');
  p.M(-34, 4).C(-12, 10, 12, 10, 34, 4).L(34, 16).C(12, 22, -12, 22, -34, 16).Z(); k.f('accent');
  p.M(-20, 30).L(20, 30); k.cut('tone', 1.6);
};

// ---- Bakery and sweets ----

const loaf: Motif = (k) => {
  const p = k.p;
  p.M(-46, 30).L(-46, 2).C(-46, -32, 46, -32, 46, 2).L(46, 30).C(46, 34, 42, 36, 38, 36).L(-38, 36).C(-42, 36, -46, 34, -46, 30).Z(); k.f('tone');
  p.M(-46, 20).L(46, 20); k.cut('deep', 2);
  for (const x of [-24, -2, 20]) { p.M(x - 9, 2).C(x - 4, -10, x + 4, -14, x + 11, -10); k.cut('soft', 4.5); }
};

const cupcake: Motif = (k) => {
  const p = k.p;
  p.poly([[-28, 6], [28, 6], [20, 46], [-20, 46]]); k.f('soft');
  for (let i = -2; i <= 2; i++) { p.M(i * 10, 8).L(i * 7, 44); k.cut('tone', 1.8); }
  p.M(-34, 8).C(-42, -6, -26, -16, -18, -14).C(-18, -32, 18, -32, 18, -14).C(26, -16, 42, -6, 34, 8).Z(); k.f('tone');
  p.M(-24, -2).C(-12, -8, 12, -8, 24, -2); k.cut('soft', 2);
  p.circle(0, -34, 8); k.f('accent');
  p.M(0, -42).C(2, -48, 6, -50, 10, -50); k.s('deep', 2);
};

const rollingPin: Motif = (k) => {
  const p = k.p;
  p.save().at(0, 0, -0.62);
  p.rrect(-31, -12, 62, 24, 7); k.f('soft');
  for (const x of [-16, 0, 16]) { p.M(x, -9).L(x, 9); k.cut('tone', 1.4); }
  p.rect(-37, -3, 6, 6); k.f('deep'); p.rect(31, -3, 6, 6); k.f('deep');
  p.rrect(-52, -6.5, 16, 13, 6.5); k.f('deep');
  p.rrect(36, -6.5, 16, 13, 6.5); k.f('deep');
  p.restore();
};

const biscuit: Motif = (k) => {
  const p = k.p, n = 14, da = (2 * Math.PI) / n;
  p.M(40, 0);
  for (let i = 0; i < n; i++) {
    const a0 = i * da, a1 = a0 + da;
    p.C(Math.cos(a0 + da * 0.2) * 47, Math.sin(a0 + da * 0.2) * 47, Math.cos(a1 - da * 0.2) * 47, Math.sin(a1 - da * 0.2) * 47, Math.cos(a1) * 40, Math.sin(a1) * 40);
  }
  p.Z(); k.f('soft');
  p.circle(0, 0, 32); k.cut('tone', 1.6);
  for (const [x, y] of [[-14, -14], [0, -18], [14, -14], [-18, 0], [0, 0], [18, 0], [-14, 14], [0, 18], [14, 14]]) { p.circle(x, y, 2.6); k.dot('deep'); }
};

// ---- Dairy ----

const churn: Motif = (k) => {
  const p = k.p;
  p.M(-26, -26).C(-34, -32, -40, -14, -28, -10); k.s('deep', 3.2);
  p.M(26, -26).C(34, -32, 40, -14, 28, -10); k.s('deep', 3.2);
  p.M(-28, 46).L(-28, -6).C(-28, -16, -14, -18, -12, -26).L(12, -26).C(14, -18, 28, -16, 28, -6).L(28, 46).Z(); k.f('tone');
  p.rect(-12, -36, 24, 10); k.f('tone');
  p.rrect(-17, -44, 34, 9, 3); k.f('deep');
  p.rrect(-5, -50, 10, 7, 2); k.f('deep');
  p.rect(-28, 10, 56, 9); k.f('deep');
  p.M(-20, 0).L(-20, 40); k.cut('soft', 2.4);
};

const bottle: Motif = (k) => {
  const p = k.p;
  p.M(-12, -32).L(-12, -38).L(12, -38).L(12, -32).C(24, -24, 24, -14, 24, -6).L(24, 40).C(24, 45, 20, 48, 15, 48).L(-15, 48)
    .C(-20, 48, -24, 45, -24, 40).L(-24, -6).C(-24, -14, -24, -24, -12, -32).Z(); k.f('soft');
  p.rrect(-15, -48, 30, 11, 2); k.f('accent');
  p.rect(-24, 6, 48, 22); k.f('deep');
  p.M(0, 9).C(4, 14, 8, 17, 8, 21).C(8, 24, 4, 26, 0, 26).C(-4, 26, -8, 24, -8, 21).C(-8, 17, -4, 14, 0, 9).Z(); k.dot('soft');
  p.M(-17, -10).L(-17, 0); k.cut('tone', 2.4);
};

const drop: Motif = (k) => {
  const p = k.p;
  p.M(0, -46).C(10, -28, 34, -8, 34, 14).C(34, 34, 18, 46, 0, 46).C(-18, 46, -34, 34, -34, 14).C(-34, -8, -10, -28, 0, -46).Z(); k.f('tone');
  p.M(-20, 12).C(-20, 24, -12, 32, -2, 34); k.cut('soft', 4.5);
};

const cubes: Motif = (k) => {
  iso(k, -16, 48, 30, 'soft', 'tone', 'deep');
  iso(k, 16, 48, 30, 'soft', 'tone', 'deep');
  iso(k, 0, 20, 30, 'soft', 'tone', 'deep');
};

// ---- Boxes and packaging ----

const carton: Motif = (k) => {
  const p = k.p, s = 46, x = 0, y = 48, c = 0.866 * s, h = 0.5 * s;
  const { Ft, Rt, Lt, Bt } = iso(k, x, y, s, 'soft', 'tone', 'deep');
  const a: [number, number] = [(Ft[0] + Rt[0]) / 2, (Ft[1] + Rt[1]) / 2], b: [number, number] = [(Lt[0] + Bt[0]) / 2, (Lt[1] + Bt[1]) / 2], t = 3.4;
  p.poly([[a[0] - t * 0.87, a[1] - t * 0.5], [b[0] - t * 0.87, b[1] - t * 0.5], [b[0] + t * 0.87, b[1] + t * 0.5], [a[0] + t * 0.87, a[1] + t * 0.5]]); k.dot('accent');
  p.poly([[a[0] - t * 0.87, a[1] - t * 0.5], [a[0] + t * 0.87, a[1] + t * 0.5], [a[0] + t * 0.87, a[1] + t * 0.5 + 14], [a[0] - t * 0.87, a[1] - t * 0.5 + 14]]); k.dot('accent');
  void c; void h;
};

const openBox: Motif = (k) => {
  const p = k.p, s = 40, x = 0, y = 46, c = 0.866 * s, h = 0.5 * s;
  const F: [number, number] = [x, y], R: [number, number] = [x + c, y - h], Lb: [number, number] = [x - c, y - h];
  const Ft: [number, number] = [x, y - s], Rt: [number, number] = [x + c, y - h - s], Lt: [number, number] = [x - c, y - h - s], Bt: [number, number] = [x, y - 2 * s];
  p.poly([Ft, Rt, Bt, Lt]); k.f('deep');
  p.poly([Lt, Bt, [Bt[0] - c * 0.35, Bt[1] - s * 0.55], [Lt[0] - c * 0.35, Lt[1] - s * 0.55]]); k.f('soft');
  p.poly([Bt, Rt, [Rt[0] + c * 0.35, Rt[1] - s * 0.55], [Bt[0] + c * 0.35, Bt[1] - s * 0.55]]); k.f('soft');
  p.poly([F, Lb, Lt, Ft]); k.f('tone');
  p.poly([F, R, Rt, Ft]); k.f('tone');
  p.poly([Lt, Ft, [Ft[0] - c * 0.3, Ft[1] + s * 0.5], [Lt[0] - c * 0.3, Lt[1] + s * 0.5]]); k.f('soft');
  p.poly([Ft, Rt, [Rt[0] + c * 0.3, Rt[1] + s * 0.5], [Ft[0] + c * 0.3, Ft[1] + s * 0.5]]); k.f('soft');
  p.M(...F).L(...Ft); k.cut('ground', 1.4);
};

const flute: Motif = (k) => {
  const p = k.p;
  for (const [y, dx] of [[-26, -6], [8, 6]] as const) {
    const x = -44 + dx, w = 88, h = 22, n = 5, hp = w / (2 * n);
    p.rect(x, y, w, h); k.f('soft');
    p.M(x, y + h);
    for (let j = 0; j < 2 * n; j++) { const x0 = x + j * hp, [y0, y1] = j % 2 ? [y, y + h] : [y + h, y]; p.C(x0 + hp * 0.38, y0, x0 + hp * 0.62, y1, x0 + hp, y1); }
    k.cut('deep', 2.2);
    p.rect(x, y - 2.5, w, 4); k.f('deep');
    p.rect(x, y + h - 1.5, w, 4); k.f('deep');
  }
};

const upArrows: Motif = (k) => {
  const p = k.p;
  for (const dx of [-18, 18]) { p.poly([[dx - 6, 18], [dx - 6, -12], [dx - 16, -12], [dx, -38], [dx + 16, -12], [dx + 6, -12], [dx + 6, 18]]); k.f('deep'); }
  p.rect(-38, 28, 76, 8); k.f('accent');
};

// ---- Printing and paper ----

const register: Motif = (k) => {
  const p = k.p;
  p.circle(0, 0, 30); k.s('deep', 3.4);
  p.M(-46, 0).L(46, 0).M(0, -46).L(0, 46); k.s('deep', 3.4);
  p.circle(0, 0, 15); k.f('deep');
  p.M(0, -15).L(0, 15).M(-15, 0).L(15, 0); k.cut('ground', 3.4);
};

const inks: Motif = (k) => {
  const p = k.p;
  for (const [x, y, role] of [[-14, -14, 'tone'], [14, -14, 'soft'], [-14, 14, 'accent'], [14, 14, 'deep']] as const) { p.circle(x, y, 22); k.f(role); }
  for (const [x, y] of [[-14, -14], [14, -14], [-14, 14]]) { p.circle(x, y, 22); k.cut('ground', 1.8); }
};

const brayer: Motif = (k) => {
  const p = k.p;
  p.M(-34, -18).L(-34, -26).L(0, -26).L(0, 14); k.s('deep', 4);
  p.rrect(-44, -40, 70, 26, 13); k.f('tone');
  p.M(-34, -33).L(16, -33); k.cut('soft', 2.6);
  p.rrect(-7, 12, 14, 36, 7); k.f('deep');
};

const sheets: Motif = (k) => {
  const p = k.p;
  p.rect(-22, -44, 60, 76); k.f('deep');
  p.rect(-30, -36, 60, 76); k.f('tone');
  p.rect(-38, -28, 60, 76); k.f('soft');
  for (let i = 0; i < 6; i++) { p.M(-30, -16 + i * 9).L(i === 5 ? -4 : 14, -16 + i * 9); k.cut('tone', 2.4); }
  for (const [x, y, sx, sy] of [[-38, -28, -1, -1], [22, 48, 1, 1]] as const) { p.M(x + sx * 3, y).L(x + sx * 11, y).M(x, y + sy * 3).L(x, y + sy * 11); k.s('deep', 1.4); }
};

// ---- Cloth and garments ----

const spool: Motif = (k) => {
  const p = k.p;
  p.ellipse(0, 36, 34, 9); k.f('deep');
  p.rect(-24, -32, 48, 66); k.f('tone');
  for (let y = -26; y < 32; y += 5) { p.M(-24, y).C(-8, y + 2, 8, y + 2, 24, y); k.cut('soft', 1.3); }
  p.ellipse(0, -34, 34, 9); k.f('deep');
  p.ellipse(0, -34, 6, 2.2); k.f('ground');
  p.M(24, 4).C(36, 8, 40, 26, 48, 30); k.s('tone', 2);
};

const needle: Motif = (k) => {
  const p = k.p;
  p.M(-30, 26).C(-44, 10, -26, -10, -6, 4).C(10, 16, 26, 2, 20, -10); k.s('accent', 2.6);
  p.save().at(0, 0, -0.8);
  p.M(-46, -3).C(-20, -3.4, 20, -2, 46, 0).C(20, 2, -20, 3.4, -46, 3).C(-50, 3, -50, -3, -46, -3).Z(); k.f('deep');
  p.ellipse(-40, 0, 5, 1.2); k.f('ground');
  p.restore();
};

const swatch: Motif = (k) => {
  const p = k.p, band = 12, gap = 4, n = 5, step = band + gap, x = -(n * step - gap) / 2, y = x;
  for (let i = 0; i < n; i++) { p.rect(x + i * step, y - 4, band, n * step + 4); k.f('tone'); }
  for (let j = 0; j < n; j++) { p.rect(x - 4, y + j * step, n * step + 4, band); k.f('soft'); p.rect(x - 4, y + j * step, n * step + 4, band); k.cut('ground', 1.2); }
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    if ((i + j) % 2) continue;
    p.rect(x + i * step, y + j * step - gap, band, band + 2 * gap); k.f('tone');
    p.rect(x + i * step, y + j * step - gap, band, band + 2 * gap); k.cut('ground', 1.2);
  }
};

const scissors: Motif = (k) => {
  const p = k.p;
  p.save().at(0, 0, 0.35);
  p.poly([[-4, 12], [-17, -48], [-10, -48], [6, 6]]); k.f('soft');
  p.poly([[4, 12], [17, -48], [10, -48], [-6, 6]]); k.f('tone');
  for (const sx of [-1, 1]) { p.circle(sx * 17, 30, 13); k.f('deep'); p.circle(sx * 17, 30, 7.5); k.f('ground'); p.M(sx * 4, 10).L(sx * 11, 19); k.s('deep', 6); }
  p.circle(0, 6, 3); k.dot('accent');
  p.restore();
};

// ---- Metal and engineering ----

const gear: Motif = (k) => {
  const p = k.p, n = 10, r = 48, rr = r * 0.82, pitch = (2 * Math.PI) / n, pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = 0.12 + i * pitch;
    for (const [rad, da] of [[rr, -0.3], [r, -0.16], [r, 0.16], [rr, 0.3]] as const) pts.push([Math.cos(a + da * pitch) * rad, Math.sin(a + da * pitch) * rad]);
  }
  p.poly(pts); k.f('tone');
  p.circle(0, 0, r * 0.6); k.cut('soft', 2);
  for (let i = 0; i < 5; i++) { const a = 0.4 + (i * 2 * Math.PI) / 5; p.circle(Math.cos(a) * r * 0.4, Math.sin(a) * r * 0.4, r * 0.09); k.f('ground'); }
  p.circle(0, 0, r * 0.18); k.f('ground');
};

const nut: Motif = (k) => {
  const p = k.p;
  p.poly(Array.from({ length: 6 }, (_, i) => [Math.cos(0.26 + (i * Math.PI) / 3) * 46, Math.sin(0.26 + (i * Math.PI) / 3) * 46] as [number, number])); k.f('tone');
  p.circle(0, 0, 37); k.cut('soft', 2.2);
  p.circle(0, 0, 20); k.f('ground');
  p.arc(0, 0, 24, -2.4, -0.6); k.cut('deep', 2);
};

const bolt: Motif = (k) => {
  const p = k.p;
  p.save().at(0, 0, 0.62);
  p.rect(-10, -24, 20, 72); k.f('soft');
  for (let y = -16; y < 46; y += 6) { p.M(-10, y).L(10, y + 4); k.cut('deep', 1.6); }
  p.rrect(-22, -46, 44, 22, 2); k.f('tone');
  p.M(-8, -46).L(-8, -24).M(8, -46).L(8, -24); k.cut('soft', 1.6);
  p.restore();
};

const beam: Motif = (k) => {
  const p = k.p;
  p.poly([[-38, -42], [38, -42], [38, -29], [8, -29], [8, 29], [38, 29], [38, 42], [-38, 42], [-38, 29], [-8, 29], [-8, -29], [-38, -29]]); k.f('deep');
  p.M(-38, -35).L(38, -35); k.cut('soft', 1.4);
};

// ---- Plastics and moulding ----

const pellets: Motif = (k) => {
  const p = k.p;
  for (const [x, y, r, role] of [[-24, -22, 13, 'tone'], [6, -30, 11, 'accent'], [28, -12, 14, 'tone'], [-6, -4, 15, 'tone'], [-30, 12, 12, 'soft'],
    [18, 18, 13, 'tone'], [-8, 28, 12, 'accent'], [36, 36, 8, 'soft'], [-38, -42, 6, 'soft']] as const) {
    p.ellipse(x, y, r, r * 0.82); k.f(role);
    p.arc(x, y, r * 0.6, 3.6, 4.6); k.cut('ground', 1.8);
  }
};

const pet: Motif = (k) => {
  const p = k.p;
  p.rrect(-10, -50, 20, 9, 1.5); k.f('accent');
  p.rect(-13, -41, 26, 3); k.f('deep');
  p.M(-9, -38).L(9, -38).C(10, -28, 22, -24, 22, -10).L(22, 36).C(22, 44, 18, 48, 10, 48).L(-10, 48).C(-18, 48, -22, 44, -22, 36).L(-22, -10).C(-22, -24, -10, -28, -9, -38).Z(); k.f('tone');
  for (const y of [2, 26]) { p.M(-22, y).C(-8, y + 3, 8, y + 3, 22, y); k.cut('soft', 2.4); }
  p.M(-15, -14).L(-15, -4); k.cut('soft', 3);
};

const crate: Motif = (k) => {
  const p = k.p;
  p.rrect(-46, -36, 92, 72, 5); k.f('deep');
  p.rrect(-18, -30, 36, 9, 4.5); k.f('ground');
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { p.rrect(-38 + i * 20, -12 + j * 22, 14, 16, 2); k.f('ground'); }
};

// ---- Furniture and wood ----

const log: Motif = (k) => {
  const p = k.p;
  p.circle(0, 0, 46); k.f('deep');
  p.circle(1, -1, 40); k.f('soft');
  for (const r of [8, 15, 22, 29, 35]) { p.M(2 + r, -2); for (let i = 1; i <= 12; i++) { const a = (i * Math.PI) / 6, rr = r + Math.sin(i * 2.3) * 0.9; p.L(2 + Math.cos(a) * rr, -2 + Math.sin(a) * rr); } p.Z(); k.cut('tone', 1.4); }
  p.M(2, -2).L(30, -22); k.cut('deep', 2);
};

const dovetail: Motif = (k) => {
  const p = k.p;
  p.rect(-46, -44, 92, 40); k.f('tone');
  for (let y = -36; y < -6; y += 8) { p.M(-46, y).C(-20, y - 2, 20, y + 2, 46, y); k.cut('soft', 1.2); }
  p.M(-46, 44).L(-46, -4).L(-38, -4).L(-42, -22).L(-20, -22).L(-24, -4).L(-6, -4).L(-10, -22).L(12, -22).L(8, -4).L(26, -4).L(22, -22).L(44, -22).L(40, -4).L(46, -4).L(46, 44).Z(); k.f('soft');
  p.M(-46, 44).L(-46, -4).L(-38, -4).L(-42, -22).L(-20, -22).L(-24, -4).L(-6, -4).L(-10, -22).L(12, -22).L(8, -4).L(26, -4).L(22, -22).L(44, -22).L(40, -4).L(46, -4); k.cut('ground', 1.6);
  for (let x = -36; x < 44; x += 14) { p.M(x, 6).C(x + 2, 20, x - 2, 30, x, 42); k.cut('tone', 1.2); }
};

const saw: Motif = (k) => {
  const p = k.p;
  p.save().at(0, 0, -0.38);
  const teeth: [number, number][] = [];
  for (let x = -46; x <= 18; x += 6) teeth.push([x, 14], [x + 3, 19]);
  p.poly([[-48, 6], [20, -12], [20, 14], ...teeth.reverse()]); k.f('soft');
  p.circle(-36, 8, 2); k.dot('tone');
  p.M(18, -20).L(44, -20).C(50, -20, 52, -14, 52, -8).L(52, 22).C(52, 28, 46, 30, 42, 26).L(18, 22).Z(); k.f('deep');
  p.rrect(28, -10, 16, 24, 6); k.f('ground');
  p.restore();
};

const planks: Motif = (k) => {
  const p = k.p;
  for (const [y, dx, role] of [[-30, 6, 'deep'], [-6, -6, 'tone'], [18, 4, 'soft']] as const) {
    p.rrect(-44 + dx, y, 84, 20, 2); k.f(role);
    p.M(-38 + dx, y + 7).C(-10 + dx, y + 4, 10 + dx, y + 12, 34 + dx, y + 8); k.cut('ground', 1.2);
    p.M(-30 + dx, y + 14).C(-6 + dx, y + 12, 18 + dx, y + 16, 30 + dx, y + 14); k.cut('ground', 1);
  }
};

// ---- Pharma and chemicals ----

const flask: Motif = (k) => {
  const p = k.p;
  p.M(-9, -42).L(9, -42).L(9, -14).L(36, 38).C(38, 44, 34, 46, 30, 46).L(-30, 46).C(-34, 46, -38, 44, -36, 38).L(-9, -14).Z(); k.f('soft');
  p.M(-23.5, 12).L(23.5, 12).L(36, 38).C(38, 44, 34, 46, 30, 46).L(-30, 46).C(-34, 46, -38, 44, -36, 38).Z(); k.f('tone');
  p.rrect(-13, -48, 26, 7, 2); k.f('deep');
  for (const [x, y, r] of [[-8, 28, 4], [8, 22, 3], [2, 36, 2.6], [12, 4, 2.4], [-2, -4, 2]] as const) { p.circle(x, y, r); k.dot('soft'); }
};

const capsule: Motif = (k) => {
  const p = k.p;
  p.save().at(0, 0, -0.75);
  p.M(0, -16).L(-30, -16).C(-40, -16, -46, -8, -46, 0).C(-46, 8, -40, 16, -30, 16).L(0, 16).Z(); k.f('accent');
  p.M(0, -16).L(30, -16).C(40, -16, 46, -8, 46, 0).C(46, 8, 40, 16, 30, 16).L(0, 16).Z(); k.f('tone');
  p.M(0, -16).L(0, 16); k.cut('ground', 1.6);
  p.M(-34, -8).L(-14, -8); k.cut('soft', 2.6);
  p.restore();
};

const molecule: Motif = (k) => {
  const p = k.p, hex = Array.from({ length: 6 }, (_, i) => [Math.cos(-Math.PI / 2 + (i * Math.PI) / 3) * 22, Math.sin(-Math.PI / 2 + (i * Math.PI) / 3) * 22] as [number, number]);
  for (const i of [0, 2, 4]) { const [x, y] = hex[i]; p.M(x, y).L(x * 1.9, y * 1.9); k.s('deep', 3.4); }
  p.poly(hex); k.s('deep', 3.4);
  for (const i of [1, 3, 5]) { const [a, b] = [hex[i], hex[(i + 1) % 6]]; p.M(a[0] * 0.74, a[1] * 0.74).L(b[0] * 0.74, b[1] * 0.74); k.s('deep', 2.4); }
  for (const [i, role] of [[0, 'accent'], [2, 'tone'], [4, 'tone']] as const) { const [x, y] = hex[i]; p.circle(x * 1.9, y * 1.9, 8); k.f(role); }
};

const tablets: Motif = (k) => {
  const p = k.p;
  p.circle(14, -12, 26); k.f('tone');
  p.M(-6, 4).L(34, -28); k.cut('soft', 2.4);
  p.circle(-16, 18, 26); k.f('soft');
  p.circle(-16, 18, 26); k.cut('ground', 2.4);
  p.M(-42, 18).L(10, 18); k.cut('tone', 2.4);
};

// ---- Auto parts and garage ----

const tyre: Motif = (k) => {
  const p = k.p;
  p.circle(0, 0, 47); k.f('deep');
  for (let i = 0; i < 24; i++) { const a = (i * Math.PI) / 12; p.M(Math.cos(a) * 40, Math.sin(a) * 40).L(Math.cos(a) * 47, Math.sin(a) * 47); k.cut('tone', 2.6); }
  p.circle(0, 0, 29); k.f('soft');
  for (let i = 0; i < 5; i++) {
    const a = (i * 2 * Math.PI) / 5 - Math.PI / 2, b = a + (2 * Math.PI) / 5;
    p.M(Math.cos(a + 0.22) * 12, Math.sin(a + 0.22) * 12).L(Math.cos(a + 0.16) * 24, Math.sin(a + 0.16) * 24).arc(0, 0, 24, a + 0.16, b - 0.16, false).L(Math.cos(b - 0.22) * 12, Math.sin(b - 0.22) * 12).Z(); k.f('ground');
  }
  p.circle(0, 0, 8); k.f('tone');
};

const spanner: Motif = (k) => {
  const p = k.p;
  p.save().at(0, 0, -0.75);
  p.rrect(-34, -6.5, 68, 13, 6); k.f('tone');
  p.circle(36, 0, 16); k.f('tone');
  p.poly([[36, -7], [56, -13], [56, 13], [36, 7]]); k.f('ground');
  p.circle(-36, 0, 14); k.f('tone');
  p.poly(Array.from({ length: 6 }, (_, i) => [-36 + Math.cos((i * Math.PI) / 3) * 7.5, Math.sin((i * Math.PI) / 3) * 7.5] as [number, number])); k.f('ground');
  p.M(-18, 0).L(18, 0); k.cut('soft', 2);
  p.restore();
};

const piston: Motif = (k) => {
  const p = k.p;
  p.poly([[-9, -6], [9, -6], [7, 30], [-7, 30]]); k.f('tone');
  p.circle(0, 34, 15); k.f('tone');
  p.circle(0, 34, 7.5); k.f('ground');
  p.rrect(-28, -48, 56, 40, 4); k.f('soft');
  for (const y of [-40, -34, -28]) { p.M(-28, y).L(28, y); k.cut('deep', 2); }
  p.circle(0, -16, 5.5); k.f('ground');
  p.rect(-28, -50, 56, 4); k.f('accent');
};

// ---- Electrical and electronics ----

const bulb: Motif = (k) => {
  const p = k.p;
  p.M(-12, 12).C(-12, 2, -30, -8, -30, -22).C(-30, -40, -16, -50, 0, -50).C(16, -50, 30, -40, 30, -22).C(30, -8, 12, 2, 12, 12).Z(); k.f('accent');
  p.M(-6, 10).L(-6, -14).L(-2, -22).L(2, -14).L(6, -22).L(6, 10); k.cut('deep', 1.8);
  p.M(-18, -36).C(-14, -42, -8, -44, -4, -44); k.cut('soft', 3);
  for (const [y, role] of [[14, 'deep'], [21, 'tone'], [28, 'deep'], [35, 'tone']] as const) { p.rect(-12, y, 24, 7); k.f(role); }
  p.poly([[-7, 42], [7, 42], [3, 48], [-3, 48]]); k.f('deep');
};

const plug: Motif = (k) => {
  const p = k.p;
  p.M(0, 30).C(0, 42, 16, 48, 36, 46); k.s('deep', 6);
  p.rrect(-5, -48, 10, 30, 2); k.f('soft');
  p.rrect(-22, -38, 8, 22, 2); k.f('soft');
  p.rrect(14, -38, 8, 22, 2); k.f('soft');
  p.M(-30, -18).L(30, -18).L(30, 6).C(30, 20, 18, 32, 0, 32).C(-18, 32, -30, 20, -30, 6).Z(); k.f('tone');
  p.M(-22, -8).L(22, -8); k.cut('deep', 2);
};

const trace: Motif = (k) => {
  const p = k.p;
  const runs: [number, number][][] = [
    [[-48, -34], [-22, -34], [-6, -18], [30, -18]], [[-48, 0], [12, 0], [26, 14], [48, 14]], [[-28, 48], [-28, 28], [-12, 12], [8, 12]],
    [[34, -48], [34, -34], [44, -24]], [[10, 48], [10, 34], [20, 26], [38, 26]],
  ];
  for (const r of runs) { p.poly(r, false); k.s('tone', 3.4); }
  for (const [x, y] of [[30, -18], [8, 12], [44, -24], [38, 26], [-22, -34]]) { p.circle(x, y, 5.5); k.f('accent'); p.circle(x, y, 2.2); k.f('ground'); }
};

const chip: Motif = (k) => {
  const p = k.p;
  for (let i = 0; i < 4; i++) {
    const o = -21 + i * 14;
    p.rect(o - 3, -42, 6, 14); k.f('soft'); p.rect(o - 3, 28, 6, 14); k.f('soft');
    p.rect(-42, o - 3, 14, 6); k.f('soft'); p.rect(28, o - 3, 14, 6); k.f('soft');
  }
  p.rrect(-30, -30, 60, 60, 4); k.f('deep');
  p.rrect(-18, -18, 36, 36, 2); k.cut('tone', 2);
  p.circle(-21, -21, 3.4); k.dot('accent');
};

// ---- Building materials ----

const bricks: Motif = (k) => {
  const p = k.p;
  p.rect(-46, -46, 92, 92).clip(() => {
    for (let j = 0; j < 6; j++) for (let i = -1; i < 4; i++) {
      const x = -46 + i * 32 + (j % 2 ? 16 : 0), y = -46 + j * 16;
      p.rect(x + 1.5, y + 1.5, 29, 13); k.f((i + j * 2) % 3 ? 'tone' : 'deep');
    }
  });
};

const trowel: Motif = (k) => {
  const p = k.p;
  p.save().at(0, 0, -0.75);
  p.poly([[-12, 0], [18, -24], [52, 0], [18, 24]]); k.f('soft');
  p.M(-12, 0).L(52, 0); k.cut('tone', 1.6);
  p.M(-12, 0).L(-22, -8).L(-24, -8); k.s('deep', 3.2);
  p.rrect(-52, -14, 30, 12, 6); k.f('deep');
  p.restore();
};

const hollowBlock: Motif = (k) => {
  const p = k.p;
  p.poly([[-44, -14], [-26, -30], [48, -30], [30, -14]]); k.f('soft');
  p.poly([[30, -14], [48, -30], [48, 22], [30, 38]]); k.f('deep');
  p.rect(-44, -14, 74, 52); k.f('tone');
  for (const x of [-36, -4]) { p.rrect(x, -4, 26, 32, 3); k.f('ground'); }
  for (const x of [-22, 12]) { p.poly([[x, -20], [x + 6, -26], [x + 26, -26], [x + 20, -20]]); k.f('ground'); }
};

const tile: Motif = (k) => {
  const p = k.p;
  p.rect(-44, -44, 88, 88); k.f('tone');
  p.rect(-44, -44, 88, 88).clip(() => {
    for (const [x, y] of [[-44, -44], [44, -44], [-44, 44], [44, 44]]) { p.circle(x, y, 26); k.f('soft'); }
    p.poly([[0, -22], [22, 0], [0, 22], [-22, 0]]); k.f('accent');
  });
  p.M(-44, 0).L(44, 0).M(0, -44).L(0, 44); k.cut('ground', 1.4);
};

// ---- Farm and agriculture ----

const sprout: Motif = (k) => {
  const p = k.p;
  p.M(-46, 46).C(-30, 28, 30, 28, 46, 46).Z(); k.f('deep');
  p.M(0, 36).C(0, 16, -2, 2, 0, -8); k.s('tone', 4);
  p.M(0, -4).C(-10, -20, -30, -26, -42, -16).C(-32, -4, -12, -2, 0, -4).Z(); k.f('tone');
  p.M(0, -8).C(8, -32, 30, -44, 46, -38).C(40, -14, 18, -6, 0, -8).Z(); k.f('tone');
  p.M(-4, -6).C(-16, -14, -28, -16, -36, -15); k.cut('soft', 1.6);
  p.M(3, -10).C(14, -24, 28, -32, 40, -35); k.cut('soft', 1.6);
};

const leaf: Motif = (k) => {
  const p = k.p;
  p.M(-40, 42).C(-46, 0, -12, -40, 42, -44).C(46, 2, 0, 42, -40, 42).Z(); k.f('tone');
  p.M(-36, 38).C(-10, 12, 12, -12, 36, -38); k.cut('soft', 2.6);
  for (const t of [-20, -4, 12]) { p.M(t, -t * 0.95 + 2).L(t - 10, -t * 0.95 - 16); k.cut('soft', 1.5); p.M(t, -t * 0.95 + 2).L(t + 16, -t * 0.95 + 10); k.cut('soft', 1.5); }
};

const field: Motif = (k) => {
  const p = k.p;
  p.arc(0, -10, 24, Math.PI, 2 * Math.PI).Z(); k.f('accent');
  for (let i = 0; i < 8; i++) { const a = Math.PI + (i + 0.5) * (Math.PI / 8); p.M(Math.cos(a) * 30, -10 + Math.sin(a) * 30).L(Math.cos(a) * 38, -10 + Math.sin(a) * 38); k.s('accent', 2.6); }
  p.rect(-46, -4, 92, 50); k.f('tone');
  for (let i = -4; i <= 4; i++) { p.M(i * 4, -4).L(i * 18, 46); k.cut('soft', 1.6); }
};

// ---- Transport and logistics ----

const truck: Motif = (k) => {
  const p = k.p;
  p.rect(-48, -26, 60, 44); k.f('tone');
  for (let x = -40; x < 12; x += 8) { p.M(x, -22).L(x, 14); k.cut('soft', 1.4); }
  p.M(14, 18).L(14, -14).L(32, -14).L(44, 2).L(48, 6).L(48, 18).Z(); k.f('deep');
  p.poly([[19, -9], [30, -9], [38, 2], [19, 2]]); k.f('soft');
  p.rect(-48, 18, 96, 6); k.f('deep');
  for (const x of [-34, -18, 32]) { p.circle(x, 28, 9); k.f('deep'); p.circle(x, 28, 3.4); k.f('soft'); }
};

const container: Motif = (k) => {
  const p = k.p;
  p.poly([[-46, -24], [-28, -38], [46, -38], [28, -24]]); k.f('soft');
  p.poly([[28, -24], [46, -38], [46, 24], [28, 38]]); k.f('deep');
  p.rect(-46, -24, 74, 62); k.f('tone');
  for (let x = -40; x < 28; x += 6.5) { p.M(x, -20).L(x, 34); k.cut('soft', 1.3); }
  p.M(32, -26).L(32, 30).M(38, -31).L(38, 25).M(43, -35).L(43, 21); k.cut('soft', 1.3);
  p.rect(-46, -24, 74, 6); k.f('deep');
};

const pin: Motif = (k) => {
  const p = k.p;
  p.ellipse(0, 44, 18, 4); k.f('soft');
  p.M(0, 42).C(-6, 26, -30, 6, -30, -16).C(-30, -34, -16, -48, 0, -48).C(16, -48, 30, -34, 30, -16).C(30, 6, 6, 26, 0, 42).Z(); k.f('accent');
  p.circle(0, -16, 11); k.f('ground');
};

// ---- Shop and trade ----

const shopfront: Motif = (k) => {
  const p = k.p;
  p.rect(-40, -8, 80, 54); k.f('soft');
  p.rect(-10, 14, 20, 32); k.f('deep');
  p.rect(-34, 6, 18, 20); k.f('tone');
  p.rect(16, 6, 18, 20); k.f('tone');
  p.rect(-36, -46, 72, 12); k.f('deep');
  const n = 6, w = 92 / n;
  for (let i = 0; i < n; i++) {
    const x = -46 + i * w;
    p.M(x, -32).L(x + w, -32).L(x + w, -16).arc(x + w / 2, -16, w / 2, 0, Math.PI, false).Z(); k.f(i % 2 ? 'soft' : 'tone');
  }
  p.M(-46, -32).L(46, -32); k.cut('ground', 1.2);
};

const bag: Motif = (k) => {
  const p = k.p;
  p.M(-16, -14).C(-16, -42, 16, -42, 16, -14); k.s('deep', 4.4);
  p.poly([[-32, -16], [32, -16], [38, 46], [-38, 46]]); k.f('tone');
  p.M(-32, -8).L(32, -8); k.cut('soft', 1.6);
  p.circle(-16, -6, 2.6); k.dot('deep'); p.circle(16, -6, 2.6); k.dot('deep');
  p.poly([[-12, 14], [12, 14], [0, 30]]); k.dot('accent');
};

const tag: Motif = (k) => {
  const p = k.p;
  p.M(20, -4).C(34, -22, 40, -36, 30, -46); k.s('deep', 1.8);
  p.save().at(0, 6, -0.6);
  p.M(-42, -18).L(16, -18).L(40, 0).L(16, 18).L(-42, 18).C(-46, 18, -48, 16, -48, 12).L(-48, -12).C(-48, -16, -46, -18, -42, -18).Z(); k.f('accent');
  p.circle(22, 0, 5); k.f('ground');
  p.M(-38, -6).L(0, -6).M(-38, 6).L(-12, 6); k.cut('deep', 2.4);
  p.restore();
};

const balance: Motif = (k) => {
  const p = k.p;
  p.M(-36, -34).L(-46, 4).M(-36, -34).L(-26, 4).M(36, -34).L(26, 4).M(36, -34).L(46, 4); k.s('deep', 1.4);
  p.rect(-3.5, -36, 7, 76); k.f('deep');
  p.rrect(-24, 38, 48, 8, 3); k.f('deep');
  p.rect(-40, -38, 80, 5); k.f('deep');
  p.circle(0, -42, 5.5); k.f('accent');
  for (const x of [-36, 36]) { p.M(x - 14, 4).L(x + 14, 4).C(x + 12, 14, x - 12, 14, x - 14, 4).Z(); k.f('tone'); }
};

// ---- Hotel and restaurant ----

const cloche: Motif = (k) => {
  const p = k.p;
  p.M(-40, 14).C(-40, -24, 40, -24, 40, 14).Z(); k.f('tone');
  p.circle(0, -20, 5.5); k.f('accent');
  p.rrect(-48, 15, 96, 8, 4); k.f('deep');
  p.M(-28, 4).C(-26, -6, -18, -12, -10, -14); k.cut('soft', 3);
};

const cup: Motif = (k) => {
  const p = k.p;
  for (const x of [-16, -3, 10]) { p.M(x, -18).C(x - 6, -26, x + 6, -32, x, -42); k.s('soft', 2.6); }
  p.M(20, 0).C(36, -2, 36, 20, 16, 20); k.s('tone', 5);
  p.M(-28, -8).L(22, -8).C(22, 20, 10, 30, -3, 30).C(-16, 30, -28, 20, -28, -8).Z(); k.f('tone');
  p.M(-22, 0).L(16, 0); k.cut('soft', 1.6);
  p.ellipse(-3, 35, 42, 7); k.f('deep');
};

const plate: Motif = (k) => {
  const p = k.p;
  p.circle(0, 0, 30); k.f('soft');
  p.circle(0, 0, 21); k.cut('tone', 1.6);
  p.rrect(-44, -6, 5, 50, 2.5); k.f('deep');
  for (const x of [-48, -43.5, -39]) { p.rect(x - 1, -40, 2.4, 20); k.f('deep'); }
  p.rrect(-48, -24, 14, 22, 3); k.f('deep');
  p.ellipse(42, -26, 7, 12); k.f('deep');
  p.rrect(39.5, -14, 5, 58, 2.5); k.f('deep');
  p.circle(0, 0, 8); k.dot('accent');
};

const bell: Motif = (k) => {
  const p = k.p;
  p.rect(-4, -32, 8, 10); k.f('deep');
  p.rrect(-9, -38, 18, 6, 2); k.f('deep');
  p.M(-34, 18).C(-34, -16, 34, -16, 34, 18).Z(); k.f('accent');
  p.M(-24, 8).C(-22, -2, -14, -8, -6, -9); k.cut('soft', 3);
  p.rrect(-44, 18, 88, 9, 3); k.f('deep');
};

// ---- Services and clinics ----

const plus: Motif = (k) => {
  const p = k.p;
  p.circle(0, 0, 46); k.f('tone');
  p.poly([[-10, -30], [10, -30], [10, -10], [30, -10], [30, 10], [10, 10], [10, 30], [-10, 30], [-10, 10], [-30, 10], [-30, -10], [-10, -10]]); k.f('soft');
  p.circle(0, 0, 39); k.cut('soft', 1.4);
};

const laptop: Motif = (k) => {
  const p = k.p;
  p.rrect(-34, -38, 68, 48, 4); k.f('deep');
  p.rect(-28, -32, 56, 36); k.f('soft');
  for (const [y, w] of [[-24, 34], [-16, 26], [-8, 40]] as const) { p.M(-22, y).L(-22 + w, y); k.cut('tone', 2.4); }
  p.M(-46, 14).L(46, 14).L(40, 26).L(-40, 26).Z(); k.f('tone');
  p.M(-8, 18).L(8, 18); k.cut('deep', 2);
};

const chat: Motif = (k) => {
  const p = k.p;
  p.rrect(-46, -40, 62, 40, 11); k.f('tone');
  p.poly([[-34, -4], [-34, 12], [-20, -2]]); k.f('tone');
  p.rrect(-12, -12, 58, 38, 11); k.f('accent');
  p.poly([[32, 22], [34, 38], [20, 24]]); k.f('accent');
  for (const x of [4, 17, 30]) { p.circle(x, 7, 3.6); k.f('ground'); }
};

const nib: Motif = (k) => {
  const p = k.p;
  p.save().at(0, 0, 0.6);
  p.M(0, 48).L(-22, 2).C(-24, -10, -18, -22, -14, -32).L(14, -32).C(18, -22, 24, -10, 22, 2).Z(); k.f('deep');
  p.M(0, 46).L(0, 4); k.cut('soft', 1.8);
  p.circle(0, 2, 5); k.f('ground');
  p.rect(-16, -46, 32, 12); k.f('tone');
  p.restore();
};

// ---- Any other business ----

const quarters: Motif = (k) => {
  const p = k.p;
  for (const [r, role] of [[92, 'deep'], [72, 'tone'], [52, 'soft'], [32, 'accent']] as const) { p.M(-46, 46).L(-46, 46 - r).arc(-46, 46, r, -Math.PI / 2, 0, false).Z(); k.f(role); }
  p.rect(-46, -46, 92, 92); k.cut('ground', 0.1);
};

const rose: Motif = (k) => {
  const p = k.p, n = 16;
  p.poly(Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 8, r = i % 2 ? 16 : i % 4 ? 32 : 47; return [Math.cos(a) * r, Math.sin(a) * r] as [number, number]; })); k.f('tone');
  p.poly(Array.from({ length: 8 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 4, r = i % 2 ? 7 : 22; return [Math.cos(a) * r, Math.sin(a) * r] as [number, number]; })); k.f('accent');
  p.circle(0, 0, 4); k.f('ground');
};

const rings: Motif = (k) => {
  const p = k.p;
  for (const [x, y, role] of [[-14, -10, 'tone'], [14, -10, 'deep'], [0, 14, 'accent']] as const) { p.circle(x, y, 24); k.s(role, 6.5); }
};

const chevrons: Motif = (k) => {
  const p = k.p;
  for (const [y, role] of [[22, 'soft'], [0, 'tone'], [-22, 'accent']] as const) { p.poly([[-40, y + 16], [0, y - 16], [40, y + 16], [40, y + 30], [0, y - 2], [-40, y + 30]]); k.f(role); }
};

// ---- The trades ----

/** Each trade's colours (a deep field, its tone, a soft tint, one accent, a pale ground) and its motifs. */
export const KITS: Record<string, { pal: Palette; motifs: Motif[] }> = {
  food: { pal: { deep: '#7A3F14', tone: '#B5782A', soft: '#E8C47C', accent: '#C4382C', pale: '#F7EDD8' }, motifs: [wheat, bowl, chilli, sack] },
  bakery: { pal: { deep: '#5A3222', tone: '#9C5D36', soft: '#DDAA70', accent: '#C9506A', pale: '#F8EEE4' }, motifs: [loaf, cupcake, biscuit, rollingPin] },
  dairy: { pal: { deep: '#1D4A72', tone: '#3E78AA', soft: '#BBD3EA', accent: '#EFC55A', pale: '#EEF4FA' }, motifs: [churn, bottle, drop, cubes] },
  packaging: { pal: { deep: '#4C3522', tone: '#A27443', soft: '#D8B886', accent: '#2C5A8A', pale: '#F2E8D7' }, motifs: [carton, openBox, flute, upArrows] },
  printing: { pal: { deep: '#1E2943', tone: '#0A93BC', soft: '#CF3A7C', accent: '#EFBE16', pale: '#EEF1F6' }, motifs: [register, inks, sheets, brayer] },
  textiles: { pal: { deep: '#4B1E37', tone: '#8F3B5F', soft: '#E4B5C6', accent: '#E19B30', pale: '#F7EDF1' }, motifs: [spool, swatch, needle, scissors] },
  metal: { pal: { deep: '#25303A', tone: '#506676', soft: '#AFC0CC', accent: '#E07A2C', pale: '#E9EDF0' }, motifs: [gear, bolt, nut, beam] },
  plastics: { pal: { deep: '#25357E', tone: '#4C63C4', soft: '#AAB8EE', accent: '#F2994A', pale: '#EEF0FA' }, motifs: [pellets, pet, crate] },
  wood: { pal: { deep: '#48301E', tone: '#8C5C34', soft: '#D6AC7A', accent: '#3E6B48', pale: '#F4ECE0' }, motifs: [log, dovetail, saw, planks] },
  chemicals: { pal: { deep: '#0E4453', tone: '#1F7A8C', soft: '#A6D7DE', accent: '#86BE48', pale: '#EAF4F5' }, motifs: [flask, molecule, capsule, tablets] },
  auto: { pal: { deep: '#2A2B31', tone: '#5C606A', soft: '#BCC0C8', accent: '#D23B2F', pale: '#EFEFF1' }, motifs: [tyre, spanner, piston] },
  electrical: { pal: { deep: '#0F3A2D', tone: '#1F6B52', soft: '#A6D3BE', accent: '#E8B03A', pale: '#EAF3EE' }, motifs: [bulb, trace, chip, plug] },
  building: { pal: { deep: '#6C3222', tone: '#A9553A', soft: '#DAA582', accent: '#E2B33C', pale: '#F5EDE6' }, motifs: [bricks, hollowBlock, trowel, tile] },
  farm: { pal: { deep: '#2B5320', tone: '#4C8A34', soft: '#BAD89B', accent: '#E9B949', pale: '#F0F5E6' }, motifs: [sprout, leaf, field] },
  transport: { pal: { deep: '#1B3353', tone: '#3B6EA5', soft: '#B7CBE3', accent: '#F2A900', pale: '#EDF2F7' }, motifs: [truck, container, pin] },
  retail: { pal: { deep: '#6D1C2A', tone: '#B23A4A', soft: '#F0C8CE', accent: '#F0B93B', pale: '#F9EEF0' }, motifs: [shopfront, bag, tag, balance] },
  hotel: { pal: { deep: '#33285A', tone: '#6656A0', soft: '#CEC5EA', accent: '#E0A458', pale: '#F3F0F9' }, motifs: [cloche, cup, plate, bell] },
  services: { pal: { deep: '#1C4645', tone: '#2F7471', soft: '#A9D4CF', accent: '#F08A5D', pale: '#EAF3F2' }, motifs: [plus, chat, laptop, nib] },
  general: { pal: { deep: '#1C3354', tone: '#3E5F8F', soft: '#B6C6DE', accent: '#D99E33', pale: '#EEF2F7' }, motifs: [quarters, rose, chevrons, rings] },
};

/** The marigold of the plain cover's one touch, as the PDF draws it. */
export const MARIGOLD: Ink = 'marigold';
