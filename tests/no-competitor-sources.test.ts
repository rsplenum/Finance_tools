/**
 * No competitor is ever cited (row SRC1, Rahul's UX-68, D-BIZ-84). A source is the original: the Act, the Finance Act,
 * the RBI, a code such as the NBC or IS 1200, a CPWD schedule, or a maker's or seller's own price. Cost blogs,
 * calculators, construction-package firms, property portals and tax or finance content sites never are, nor a site
 * that only relays someone else's rule; we read the original it relies on. A price with no primary source says
 * "Prevailing market prices". This guard reads every file that reaches the site (engine/ and site/src/), tests and
 * docs aside, so a competitor's name or address cannot come back in a source, a note, a why or a page.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import SOURCES from '../engine/data/sources.json';
import { cited } from '../engine/library';

/** Hosts of competitors: construction cost guides and calculators, construction and interior firms, property portals,
 * tax and finance content sites. A maker's or a shop's own price page is not here. */
const HOSTS = [
  '99acres.com', 'aapkapainter.com', 'aecord.com', 'archiease.com', 'bankingfinance.in', 'bricknbolt.com', 'buildingaaya.com',
  'caalley.com', 'cherrypickindia.in', 'civiconcepts.com', 'civil4m', 'civilguide.in', 'civilsir.com', 'civilsite.in', 'cleartax.in',
  'colourdrive.in', 'comaron.com', 'constructionestimatorindia.com', 'contractorbhai.com', 'corejoint.com',
  'corporatefinanceinstitute.com', 'designbuilt.in', 'designcafe.com', 'fastlegal.in', 'finpab.com', 'ghar.tv', 'gharkabudget.com',
  'gharpedia.com', 'homebuildingsmart.com', 'homecostcalculator.in', 'homelane.com', 'homeli.in', 'hometriangle.com',
  'housegyan.com', 'houseyog.com', 'indecimal.com', 'infralens.in', 'lawgico', 'livspace.com', 'magicbricks.com', 'makecalcs.net',
  'manovsis.in', 'mrhomes.in', 'mudraready.in', 'nobroker.in', 'ongrid.design', 'paramvisions.com', 'plyprice.com', 'quickboq',
  'realcostiq.com', 'reroom.in', 'smartify.in', 'solve24.in', 'spaceform.in', 'squareyards.com', 'studiomatrx.org',
  'talkinglands.com', 'taxguru.in', 'taxmann.com', 'testbook.com', 'theconstructor.org', 'trenderior.com', 'uberdecor.in',
  'woodage.in', 'yespainter.com', 'zenterior.in',
];
/** Their names as a page would write them. */
const NAMES = /\b(HouseYog|Gharpedia|Brick ?(?:&|and) ?Bolt|InfraLens|Studio ?Matrx|Civil ?Sir|NoBroker|Comaron|QuickBOQ|Indecimal|Testbook|Corporate Finance Institute|ClearTax|Taxmann|CAalley|Design ?Built|Livspace|HomeLane|Design ?Cafe|99acres|Square ?Yards|MagicBricks|The Constructor|Civil4M|TaxGuru|homecostcalculator)\b/i;

const ROOTS = ['engine', 'site/src'];
const TEXT = /\.(json|ts|tsx|astro|md|mjs|js|css|html|svg)$/;
function files(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (n === 'node_modules') return [];
    return statSync(p).isDirectory() ? files(p) : TEXT.test(n) ? [p] : [];
  });
}
const ALL = ROOTS.flatMap((r) => files(r));

describe('no competitor is a source (SRC1, D-BIZ-84)', () => {
  it('reads the site\'s files: the engine, its data and the pages', () => {
    expect(ALL.length).toBeGreaterThan(100);
    expect(ALL).toContain(join('engine', 'data', 'sources.json'));
  });
  it('has no class of cost guides, blogs or calculators, and every source is of a class it names', () => {
    const { classes, sources } = SOURCES as unknown as { classes: Record<string, string>; sources: Record<string, { class: string; url: string }> };
    expect(Object.keys(classes)).not.toContain('4');
    for (const [id, s] of Object.entries(sources)) expect(Object.keys(classes), id).toContain(s.class);
  });
  it('names no competitor\'s address in any file that reaches the site', () => {
    const hits = ALL.flatMap((f) => {
      const t = readFileSync(f, 'utf8').toLowerCase();
      return HOSTS.filter((h) => t.includes(h)).map((h) => `${f}: ${h}`);
    });
    expect(hits).toEqual([]);
  });
  it('names no competitor in any file that reaches the site', () => {
    const hits = ALL.flatMap((f) => readFileSync(f, 'utf8').split('\n').flatMap((l, i) => {
      const m = l.match(NAMES);
      return m ? [`${f}:${i + 1}: ${m[0]}`] : [];
    }));
    expect(hits).toEqual([]);
  });
  it('never lists prevailing prices or practice as a source: they are no one\'s publication (Rahul, 20-12-2026)', () => {
    expect([cited('market'), cited('practice'), cited('own'), cited('nbc-2016-v1')]).toEqual([false, false, false, true]);
  });
  it('catches one: a source on a cost guide fails', () => {
    expect(HOSTS.some((h) => 'https://www.houseyog.com/blog/house-construction-cost'.includes(h))).toBe(true);
    expect('as Brick&Bolt recommends').toMatch(NAMES);
    expect('Prevailing market prices').not.toMatch(NAMES);
  });
});
