import { chromium } from 'playwright';
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
await p.goto('http://localhost:4321/dscr/');
await p.waitForTimeout(800); await p.getByTestId("example-load").click(); await p.locator("[data-testid^=example-pick-]").first().click(); await p.waitForTimeout(2500);
const r = await p.evaluate(() => {
  const d = document.querySelector('#working'); if (!d) return 'no working';
  const th = d.querySelector('th') || d.querySelector('summary span');
  const chain = []; for (let e = th; e; e = e.parentElement) { const s = getComputedStyle(e); chain.push(`${e.tagName}.${(e.className+'').slice(0,40)} color=${s.color} bg=${s.backgroundColor}`); if (chain.length > 14) break; }
  return { open: d.open, chain };
});
console.log(JSON.stringify(r, null, 1));
await b.close();
