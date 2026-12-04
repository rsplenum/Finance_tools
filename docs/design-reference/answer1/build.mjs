// Joins page.html, the fonts, the engine bundle and page.js into one index.html for the artifact.
import { readFileSync, writeFileSync } from 'node:fs';
const dir = new URL('.', import.meta.url).pathname, fonts = dir + '../../../site/public/fonts/';
const b64 = (f) => readFileSync(fonts + f).toString('base64');
const face = (family, weight, file, extra = '') => `@font-face { font-family: '${family}'; font-style: normal; font-weight: ${weight}; font-display: swap; ${extra} src: url(data:font/woff2;base64,${b64(file)}) format('woff2') }`;
const css = [
  face('Figtree', '300 900', 'figtree-latin.woff2'),
  face('Figtree', '300 500', 'rupee-regular.woff2', 'unicode-range: U+20B9;'),
  face('Figtree', '600 900', 'rupee-semibold.woff2', 'unicode-range: U+20B9;'),
  face('Anek', '500', 'anek-latin.woff2', 'font-stretch: 75% 125%;'),
].join('\n');
const safe = (js) => js.replace(/<\/script/gi, '<\\/script');
const html = readFileSync(dir + 'page.html', 'utf8')
  .replace('/*FONTS*/', () => css)
  .replace('/*CALC*/', () => safe(readFileSync(dir + 'calc.js', 'utf8')))
  .replace('/*PAGE*/', () => safe(readFileSync(dir + 'page.js', 'utf8').replace('/*THINK*/', () => readFileSync(dir + 'think.html', 'utf8').replace('{{SCREENS}}', process.argv[2] || '5.1'))));
writeFileSync(dir + 'index.html', html);
console.log('index.html', (html.length / 1024).toFixed(0), 'kB');
