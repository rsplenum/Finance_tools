/**
 * The three covers of a loan paper, as Rahul's reference draws them (docs/design-reference/tool-ui/, "Choose a cover";
 * UX-118.1): the applicant's name set as wide as the page and the drawing woven through it. `colour`, small houses, keys
 * and windows over the whole page and on through the letters; `line`, three roofs that run down through the name;
 * `minimal`, one thread over one line of the name and under the next. A vehicle and a loan against no asset draw their
 * own marks (a car and its wheel, a coin) in the same three compositions. Laid out in the reference's own units, 440 to
 * the page's width, and set in points once.
 */
import { ASCENT, type CoverStyle, type CoverWords, type Plan, type Word } from './cover-art';
import { PAGE, Pen, type Ink, type Item } from './cover-pen';
import { textWidth, type Font } from './face';

export type LoanArt = 'home' | 'car' | 'money';
export const isLoanArt = (t: string): t is LoanArt => t === 'home' || t === 'car' || t === 'money';

const K = PAGE.w / 440, W = 440, H = PAGE.h / K, X = 34, CREAM: Ink = '#f7efdc', NAVY: Ink = '#1b2140', GOLD: Ink = '#d9b56a', THREAD: Ink = '#e0a03a';
/** The colour cover's ground, its light words, the marks on the ground and the same marks through the letters. */
const COLOURS: Record<LoanArt, { ground: Ink; words: Ink; on: [Ink, Ink, Ink]; through: [Ink, Ink, Ink] }> = {
  home: { ground: '#6b2f0e', words: '#fff4dc', on: ['#b06a1f', '#c4382a', '#d9962f'], through: ['#f1cf93', '#f0a58f', '#eebb62'] },
  car: { ground: '#0e3f3c', words: '#f6f3df', on: ['#2b7f74', '#d0702c', '#d8b04a'], through: ['#a9d6c6', '#f0b48a', '#ecd489'] },
  money: { ground: '#173a5e', words: '#f8f1df', on: ['#3a78a8', '#cf6a35', '#d9a83f'], through: ['#b3d0e4', '#f0b796', '#edcf86'] },
};
/** The ground and the words of a loan's cover: for the running mark, and for the screen, which keeps these colours in either theme. */
export const loanInks = (trade: LoanArt, style: CoverStyle): { ground: Ink; words: Ink } => (style === 'colour' ? COLOURS[trade] : { ground: NAVY, words: CREAM });

interface Row { t: string; size: number; y: number; h: number }
/** The name on lines of one or two words, each line as wide as the block; a short word rides with the next. */
function setName(name: string, w: number, maxH: number): Row[] {
  const words = name.trim().split(/\s+/), lines: string[] = [];
  for (let i = 0; i < words.length; i++) {
    let t = words[i];
    while (t.length < 4 && i + 1 < words.length) t += ` ${words[++i]}`;
    lines.push(t);
  }
  while (lines.length > 4) {
    let b = 0;
    for (let i = 1; i < lines.length - 1; i++) if ((lines[i] + lines[i + 1]).length < (lines[b] + lines[b + 1]).length) b = i;
    lines.splice(b, 2, `${lines[b]} ${lines[b + 1]}`);
  }
  const rows = lines.map((t) => ({ t, size: Math.min(150, (w / textWidth(t, 'B', 100)) * 100) }));
  const k = Math.min(1, maxH / rows.reduce((a, r) => a + r.size * 0.9, 0));
  let y = 0;
  return rows.map((r) => { const size = r.size * k; y += size * 0.9; return { t: r.t, size, y: y - size * 0.12, h: size * 0.9 }; });
}

/** One small mark about the pen's own origin, some 16 units across. */
function mark(p: Pen, art: LoanArt, kind: number) {
  if (art === 'home') {
    if (kind === 0) p.poly([[-8, 0], [0, -8], [8, 0], [5.6, 0], [5.6, 7.5], [1.8, 7.5], [1.8, 2.5], [-1.8, 2.5], [-1.8, 7.5], [-5.6, 7.5], [-5.6, 0]]);
    else if (kind === 1) key(p);
    else for (const [x, y] of [[-5.6, -6.6], [0.6, -6.6], [-5.6, 0.6], [0.6, 0.6]]) p.rect(x, y, 5, 6);
  } else if (art === 'car') {
    if (kind === 0) { p.poly([[-8.6, 3.6], [-8.6, -0.6], [-5.6, -1.4], [-3.2, -5.2], [3, -5.2], [5.6, -1.2], [8.6, -0.4], [8.6, 3.6]]); p.circle(-4.6, 4.4, 2.2); p.circle(4.6, 4.4, 2.2); }
    else if (kind === 1) key(p);
    else { ring(p, 6.6, 3.6); p.circle(0, 0, 1.6); }
  } else {
    if (kind === 0) { ring(p, 7, 5.2); p.rect(-1.1, -3, 2.2, 6); }
    else if (kind === 1) { p.rect(-8, -4.6, 16, 1.8); p.rect(-8, 2.8, 16, 1.8); p.rect(-8, -2.8, 1.8, 5.6); p.rect(6.2, -2.8, 1.8, 5.6); p.circle(0, 0, 1.9); }
    else { p.poly([[4.6, -6.4], [6.4, -5.2], [-4.6, 6.4], [-6.4, 5.2]]); p.circle(-4.2, -4, 2.5); p.circle(4.2, 4, 2.5); }
  }
}
function key(p: Pen) { p.circle(-6, 0, 4.2); p.rect(-3, -1.2, 13, 2.4); p.rect(5, 0, 2, 4.4); p.rect(8.4, 0, 1.8, 3.6); }
/** A ring: its hole runs the other way round, so one fill leaves it open. */
function ring(p: Pen, r: number, hole: number) { p.circle(0, 0, r); p.arc(0, 0, hole, Math.PI * 2, 0).Z(); }

/** The marks on their steady grid, turned each its own way; every mark of one colour is one shape. */
function pattern(p: Pen, art: LoanArt, inks: readonly Ink[], skip?: (x: number, y: number) => boolean) {
  inks.forEach((ink, k) => {
    for (let r = 0; r * 25 < H + 25; r++) for (let c = 0; c * 34 < W + 34; c++) {
      const kind = (r * 2 + c) % 3, x = c * 34 + (r % 2 ? 17 : 0), y = r * 25 + 8;
      if (((r * 3 + c) % 5 === 0 ? 2 : kind === 1 ? 1 : 0) !== k || skip?.(x, y)) continue;
      p.save().at(x, y, ((((r * 47 + c * 31) % 90) - 45) * Math.PI) / 180); mark(p, art, kind); p.restore();
    }
    p.fill(ink);
  });
}

const fact = (c: CoverWords, k: string) => c.facts.find(([x]) => x === k)?.[1];

export function loanPlan(art: LoanArt, style: CoverStyle, c: CoverWords): Plan {
  const p = new Pen(`${art}:${style}`), inks = loanInks(art, style), named = !c.unnamed;
  const top = H * (style === 'colour' ? 0.15 : style === 'line' ? 0.36 : 0.2), rows = setName(c.title, W - 2 * X, H * (style === 'line' ? 0.42 : 0.52)), foot = top + rows[rows.length - 1].y;
  // The small lines: the paper's name over it, the address under it, then the bank, the loan and who prepared it at the foot.
  const small: { t: string; y: number; f: number; font: Font; w: number }[] = [];
  const put = (t: string | undefined, y: number, size: number, font: Font = 'R') => {
    if (!t) return;
    const wide = textWidth(t, font, size), f = Math.min(size, (size * (W - 2 * X)) / wide);
    small.push({ t, y, f, font, w: Math.min(wide, W - 2 * X) });
  };
  const by = fact(c, 'Prepared by'), on = fact(c, 'Prepared on');
  if (named) put(c.kicker, 72, 16, 'B');
  put(fact(c, 'Address'), foot + 40, 15);
  put(by ? `Prepared by ${by}${on ? ` on ${on}` : ''}` : on && `Prepared on ${on}`, H - 34, 13);
  put(c.loan ?? c.sub, H - 56, 14);
  put(c.lines[0]?.replace(/^Bank: /, ''), H - 78, 17, 'B');
  const word = (t: string, x: number, y: number, size: number, font: Font): Word => ({ t, x: x * K, y: (y - size * ASCENT) * K, size: size * K, font, ink: inks.words });
  const name = rows.map((r) => word(r.t, X - 2, top + r.y, r.size, 'B')), said = small.map((s) => word(s.t, X, s.y, s.f, s.font));
  const words = named ? [said[0], ...name, ...said.slice(1)] : [...name, ...said];

  const draw = (f: () => void): Item[] => { p.out = []; p.save(); p.scale(K); p.rect(0, 0, W, H).clip(f); p.restore(); return p.out; };
  const ground = () => { p.rect(0, 0, W, H).fill(inks.ground); };
  /** The strip of the page one line of the name stands in. */
  const strip = (r: Row, f: () => void) => p.rect(0, top + r.y - r.h * 0.95, W, r.h * 1.02).clip(f);
  if (style === 'colour') {
    const { on: marks, through } = COLOURS[art];
    const items = draw(() => { ground(); pattern(p, art, marks, (x, y) => small.some((s) => x < X + s.w + 16 && y > s.y - s.f - 9 && y < s.y + 14)); });
    return { composition: 'loan', items, words: words.map((w) => (name.includes(w) ? { ...w, cut: { ink: inks.ground, w: 9 * K } } : w)), through: draw(() => { p.rect(0, 0, W, H).fill(inks.words); pattern(p, art, through); }) };
  }
  if (style === 'line') {
    const ax = 306, line = (n: number) => {
      const ay = H * 0.07 + n * 34;
      if (art === 'home') p.M(-20, ay + (ax + 20) * 0.92).L(ax, ay).L(W + 20, ay + (W + 20 - ax) * 0.92);
      else p.circle(ax, H * 0.07 + 214, 214 - 34 * n);
    };
    const both = (n: number) => { line(n); p.stroke(NAVY, 10); line(n); p.stroke(GOLD, 3.4); };
    const items = draw(() => {
      ground();
      for (const n of [0, 1, 2]) line(n);
      p.stroke(GOLD, 3.4);
      const y = H * 0.085 + 138;
      if (art === 'home') p.rect(ax - 19, y - 19, 38, 38).M(ax, y - 19).L(ax, y + 19).M(ax - 19, y).L(ax + 19, y);
      else if (art === 'car') { p.circle(ax, y - 10, 19); for (const a of [0, 1, 2]) { const t = -Math.PI / 2 + (a * Math.PI * 2) / 3; p.M(ax, y - 10).L(ax + 19 * Math.cos(t), y - 10 + 19 * Math.sin(t)); } }
      else p.circle(ax, y - 10, 19).circle(ax, y - 10, 10);
      p.stroke(GOLD, 2.6);
      // The page's own ground behind each small line, so no line of the drawing runs through its words.
      for (const s of small) p.rect(X - 6, s.y - s.f, s.w + 12, s.f * 1.35);
      p.fill(NAVY);
    });
    // Each line takes its own turn over a line of the name, so no letter is crossed by two.
    const over = draw(() => rows.forEach((r, i) => { if (r.size >= 60) strip(r, () => both(i % 3)); }));
    return { composition: 'loan', items, words, over };
  }
  const thread = () => {
    p.M(W - 64, -10).C(W - 40, top + 20, W * 0.2, top + 10, W * 0.42, (top + foot) / 2).C(W * 0.66, foot + 10, W * 0.9, foot - 40, W - 50, foot + 70).C(W - 56, foot + 180, W - 90, H - 60, W - 64, H + 10);
  };
  const items = draw(() => { ground(); thread(); p.stroke(THREAD, 8); });
  const over = draw(() => rows.forEach((r, i) => { if (i % 2 && r.size >= 60) strip(r, () => { thread(); p.stroke(NAVY, 16); thread(); p.stroke(THREAD, 8); }); }));
  return { composition: 'loan', items, words, over };
}
