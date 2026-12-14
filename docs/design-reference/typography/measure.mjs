// TYPE1: the faces' own numbers, read from the font files (no browser): x-height and cap height per em, the width of
// the same Arthaganit lines, the rupee sign, the features a figure needs. The browser's measureText on the comparison
// page is the second, independent count (kerning and optical size included); the two must agree within a few per cent.
// Inter is read from its latin wght file (the text cut, opsz 14): the opsz file reads every advance as 1344 here.
// fontkitten 1.0.3 cannot set a WOFF2 file's axes (getVariation fails), so these are each file's default instance (the
// axis defaults are printed); the browser count sets weight and optical size exactly.
// Run: node docs/design-reference/typography/measure.mjs <dir with inter-*.woff2 from @fontsource-variable/inter 5.3.2>
import { readFileSync } from 'node:fs';
import { create } from 'fontkitten';

const dir = process.argv[2];
const site = new URL('../../../site/public/fonts/', import.meta.url);
const faces = [
  ['Figtree (site text)', new URL('figtree-latin.woff2', site), { wght: 400 }],
  ['Anek (site headings, figures)', new URL('anek-latin.woff2', site), { wdth: 100 }],
  ['Inter Tight (site sheet)', new URL('inter-tight-latin.woff2', site), { wght: 400 }],
  ['Inter (text cut, wght file)', `${dir}/inter-latin-wght-normal.woff2`, { wght: 400 }, `${dir}/inter-latin-ext-wght-normal.woff2`],
  ];
const lines = {
  label: 'Monthly repayment',
  text: 'This project requires a term loan to finance the purchase of machinery and working capital requirements.',
  figure: '₹1,25,75,000',
  digits: '0123456789',
};
const rows = [];
for (const [name, file, , extFile] of faces) {
  // Fontsource cuts Inter in two: latin holds the letters, latin-ext the rupee sign (U+20B9).
  const ext = extFile ? create(readFileSync(extFile)) : null;
  const base = create(readFileSync(file));
  const f = base;
  const em = f.unitsPerEm;
  const width = (s) => [...s].reduce((w, ch) => w + f.glyphForCodePoint(ch.codePointAt(0)).advanceWidth, 0) / em;
  const gsub = base.GSUB?.featureList?.map((x) => x.tag) ?? [];
  const has = (t) => gsub.includes(t) ? t : null;
  rows.push({
    face: name,
    axes: Object.entries(base.variationAxes ?? {}).map(([k, a]) => `${k} ${a.min}-${a.max} (${a.default})`).join(', '),
    xHeight: +(f.xHeight / em).toFixed(3),
    capHeight: +(f.capHeight / em).toFixed(3),
    'label em': +width(lines.label).toFixed(2),
    'text em': +width(lines.text).toFixed(2),
    'figure em': +width(lines.figure).toFixed(2),
    '₹': f.hasGlyphForCodePoint(0x20b9) || !!ext?.hasGlyphForCodePoint(0x20b9),
    features: ['tnum', 'pnum', 'zero', 'ss01', 'cv05', 'case'].map(has).filter(Boolean).join(' '),
    kB: +(readFileSync(file).length / 1024).toFixed(1),
  });
}
console.table(rows);
