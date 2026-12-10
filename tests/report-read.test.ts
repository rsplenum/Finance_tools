/**
 * Read and confirm (WRITE1, site/src/report/read.ts): the owners' facts cleaned for the factory, the fingerprint that holds
 * a confirmation while only figures or the date move, the needs it adds, the paper's line for a chapter not confirmed,
 * and no empty table, list or set of facts in the paper. The example and its figures are tests/report-compose.test.ts's.
 */
import { describe, expect, it } from 'vitest';
import { composeReport, type Block, type Composed } from '../engine/report-compose';
import { docText } from '../site/src/doc/doc';
import { allNeeds, docStatus, fileName, readAll, readLine, readNeeds, readSkip, reportDoc, treeInput, treeOf } from '../site/src/report/document';
import { SECTIONS } from '../engine/narrative';
import { reportExample } from '../site/src/report/example';
import { EMPTY, preview, type ReportState } from '../site/src/report/model';
import { UNREAD_LINE } from '../site/src/report/paper';
import { READ_CHAPTERS, READ_WAIT, asksOf, coveredBy, fingerprint, gapsOf, heldOf, isRead, storyFrom, whyNot } from '../site/src/report/read';
import { ID_SAID } from '../site/src/ids';

const TODAY = new Date().toISOString().slice(0, 10);
// The example's facts under another name: the owners' own report, so its chapters are theirs to read.
const X = reportExample(), OWN: ReportState = { ...X, doc: { ...X.doc, name: 'Asha Snacks', address: 'Plot 4, Sinnar' } };
const tree = (s: ReportState, today = TODAY) => composeReport(treeInput(s, preview(s), today)) as Composed;
const chapter = (s: ReportState, id: string, today = TODAY) => tree(s, today).chapters.find((c) => c.id === id)!;
const fp = (s: ReportState, id: string, today = TODAY) => fingerprint(chapter(s, id, today), readSkip(today));
// Records as the page keeps them: every field there, '' until typed.
const owner = (name: string, role = '') => ({ name, role, past: '', brings: '' }), buyer = (who: string, firm: string) => ({ who, firm, said: '', date: '' });

describe('the owners’ facts, as the factory takes them', () => {
  it('keeps a record only with its first fact, and a buyer only with how firm', () => {
    const g = storyFrom({
      promoters: [owner(' Asha  Patil ', 'Partner'), owner('', 'Partner, sales')],
      buyers: [buyer('A hotel', 'trial'), buyer('A shop', ''), buyer('', 'order')],
    });
    expect(g.promoters).toEqual([{ name: 'Asha Patil', role: 'Partner', past: '', brings: '' }]);
    expect(g.buyers.map((b) => b.who)).toEqual(['A hotel']);
  });
  it('leaves out a text holding a PAN, a GSTIN, an Udyam or an Aadhaar number, and says why under its box', () => {
    const pan = 'Our PAN is ABCDE1234F', gstin = 'GSTIN 27ABCDE1234F1Z5', udyam = 'UDYAM-MH-26-0012345', aadhaar = 'Owner 2341 2341 2346';
    for (const t of [pan, gstin, udyam, aadhaar]) {
      expect(storyFrom({ market: t }).market).toBe('');
      expect(whyNot(t)).toBe(ID_SAID);
    }
    expect(storyFrom({ market: 'Hotels on the highway buy daily' }).market).toBe('Hotels on the highway buy daily');
  });
  it('asks for English letters, as the PDF prints only those', () => {
    expect(whyNot('नाशिक')).toBe('In English letters, please: the PDF prints only those.');
    expect(whyNot('   ')).toBeUndefined();
    expect(storyFrom({ why: { here: 'नाशिक' } }).why.here).toBe('');
  });
});

describe('the fingerprint of a chapter’s words', () => {
  it('holds from one day to the next, though the date in the buyers’ note moves', () => {
    for (const id of READ_CHAPTERS) expect(fp(OWN, id, '2026-11-27'), id).toBe(fp(OWN, id, '2027-03-02'));
  });
  it('lapses only the chapter whose words the owners changed', () => {
    const s = { ...OWN, story: { why: { this: 'We have run a snacks counter for six years.' } } };
    const changed = READ_CHAPTERS.filter((id) => fp(s, id) !== fp(OWN, id));
    expect(changed).toEqual(['what']);
  });
  it('holds while a figure alone moves', () => {
    const s = { ...OWN, variablePct: '62' };
    expect(preview(s).view).toBeDefined();
    for (const id of READ_CHAPTERS) expect(fp(s, id), id).toBe(fp(OWN, id));
  });
});

describe('what read and confirm adds to the needs', () => {
  it('none for the example, which is ours', () => {
    expect(readNeeds(X, preview(X))).toEqual([]);
  });
  it('each chapter of words, by its number and title, until it is confirmed', () => {
    const p = preview(OWN), c = treeOf(OWN, p)!;
    const ids = c.chapters.filter((ch) => isRead(ch.id)).map((ch) => ch.id);
    expect(ids).toEqual([...READ_CHAPTERS]);
    const needs = readNeeds(OWN, p);
    expect(needs.length).toBe(8);
    for (const n of needs) expect(n).toMatch(/^Chapter \d+ read and confirmed: \S/);
    const all = readAll(OWN, p), q = preview(all);
    expect(readNeeds(all, q)).toEqual([]);
    expect(allNeeds(all, q)).toEqual([]);
  });
  it('chapters to confirm are no question and no missing fact: the status stays answered, the file whole, the download counts them', () => {
    const p = preview(OWN);
    expect(docStatus(OWN, p)).toBe('All questions answered');
    expect(allNeeds(OWN, p)).toEqual([]);
    expect(fileName(OWN, p, 'pdf')).not.toContain('provisional');
    expect(readLine(OWN, p)).toBe('The write-up is not yet accepted: accept it, or amend it first');
    const one = { ...readAll(OWN, p), story: { why: { this: 'Six years at a counter' } } };
    expect(readLine(one, preview(one))).toBe('The write-up is not yet accepted: accept it, or amend it first');
    const all = readAll(OWN, p);
    expect(readLine(all, preview(all))).toBeUndefined();
    expect(readLine(EMPTY, preview(EMPTY))).toBeUndefined();
  });
  it('one line before the figures are worked out, as there are no chapters yet', () => {
    expect(readNeeds(EMPTY, preview(EMPTY))).toEqual([READ_WAIT]);
    expect(readAll(EMPTY, preview(EMPTY))).toBe(EMPTY);
  });
  it('a story change asks again for its chapter alone; a figure change for none', () => {
    const all = readAll(OWN, preview(OWN));
    const s = { ...all, story: { why: { this: 'We have run a snacks counter for six years.' } } };
    const no = chapter(s, 'what').no;
    expect(readNeeds(s, preview(s))).toEqual(readNeeds(OWN, preview(OWN)).filter((n) => n.startsWith(`Chapter ${no} `)));
    expect(readNeeds(s, preview(s)).length).toBe(1);
    const f = { ...all, variablePct: '62' };
    expect(readNeeds(f, preview(f))).toEqual([]);
  });
});

describe('the paper, for a chapter not confirmed', () => {
  it('keeps its number and title with one line saying so, and none of its words', () => {
    const p = preview(OWN), confirmed = readAll(OWN, p);
    const open = docText(reportDoc(OWN, p, TODAY)!), done = docText(reportDoc(confirmed, preview(confirmed), TODAY)!);
    const what = chapter(OWN, 'what'), words = what.blocks.flatMap((b) => ('spans' in b ? [b.spans.map((x) => (x.t === 'br' ? ' ' : x.s)).join('')] : []));
    expect(words.length).toBeGreaterThan(0);
    expect(open.split('\n').filter((l) => l === UNREAD_LINE).length).toBe(8);
    expect(done).not.toContain(UNREAD_LINE);
    const first = words[0].slice(0, 40);
    expect(done).toContain(first);
    expect(open).not.toContain(first);
  });
  it('still prints the words the owners ticked as true: the tick confirmed them', () => {
    const [first] = SECTIONS, said = 'Run by two partners with eight years in the trade.';
    const s: ReportState = { ...OWN, words: { notes: { promoter: 'x', process: '', market: '' }, draft: Object.fromEntries(SECTIONS.map((x) => [x.id, x === first ? said : ''])) as never, confirmed: true } };
    const lines = docText(reportDoc(s, preview(s), TODAY)!).split('\n'), at = lines.indexOf('In the owners’ own words');
    expect(at).toBeGreaterThan(0);
    expect(lines.slice(0, at).some((l) => l === UNREAD_LINE)).toBe(true);
    expect(lines.slice(at, at + 3)).toEqual(['In the owners’ own words', first.label, said]);
  });
  it('the example prints whole', () => {
    expect(docText(reportDoc(X, preview(X), TODAY)!)).not.toContain(UNREAD_LINE);
  });
  it('still prints the record of how the paper was made, under the closing chapter’s line while it waits', () => {
    const p = preview(OWN), confirmed = readAll(OWN, p);
    const record = (t: string) => t.split('\n').filter((l) => l.startsWith('This version was made from the answers '));
    const open = docText(reportDoc(OWN, p, TODAY)!).split('\n'), done = docText(reportDoc(confirmed, preview(confirmed), TODAY)!);
    expect(record(done)).toHaveLength(1);
    expect(record(open.join('\n'))).toHaveLength(1);
    const at = open.findIndex((l) => l.startsWith('This version was made from the answers '));
    expect(open[at - 1]).toBe(UNREAD_LINE);
    // Confirming changes the paper, so it is a new version: the same record would name two different papers.
    expect(record(done)).not.toEqual(record(open.join('\n')));
  });
});

describe('a chapter’s gaps, said once and in place', () => {
  const people = asksOf('people'), buyers = asksOf('buyers');
  it('an empty list is none yet; a record left out says why', () => {
    expect(gapsOf(people.here, undefined, storyFrom(undefined))).toEqual(['The owners: none yet']);
    const st = { buyers: [buyer('A hotel', '')] };
    expect(gapsOf(buyers.here.filter((a) => a.path === 'buyers'), st, storyFrom(st))).toEqual(['Who has said they will buy: 1 buyer left out, as it lacks a name or how firm']);
  });
  it('what a list holds, beside its name', () => {
    const st = { promoters: [owner('Asha Patil'), owner('Ravi Patil')] };
    expect(heldOf(people.here[0], storyFrom(st))).toBe('2 owners');
    expect(heldOf(people.here[0], storyFrom(undefined))).toBe('None yet');
    const part = { promoters: [owner('Asha Patil'), owner('', 'Partner')] };
    expect(heldOf(people.here[0], storyFrom(part), part)).toBe('1 owner, 1 to finish');
    const none = { promoters: [owner('', 'Partner')] };
    expect(heldOf(people.here[0], storyFrom(none), none)).toBe('1 owner to finish');
    expect(heldOf(asksOf('what').here[0], storyFrom({ why: { this: 'Six years at a counter' } }))).toBe('Written');
  });
  it('a fact the words lack is not said again when an ask already holds it', () => {
    const what = asksOf('what').here, risks = asksOf('risks'), cases = asksOf('cases', [{ id: 'down', label: 'Worse' }]);
    expect(coveredBy('why.this.text: {why.this}', what)).toBe(true);
    expect(coveredBy('table.risks: {risk.1}', [...risks.here, ...risks.more])).toBe(true);
    expect(coveredBy('the cause of the case "Worse"', [...cases.here, ...cases.more])).toBe(true);
    expect(coveredBy('table.risks: {risk.1}', what)).toBe(false);
  });
  it('how firm, in the words of the buyers’ picture: a service’s trial is of the service', () => {
    const firm = (doing: boolean) => asksOf('buyers', [], doing).here.find((a) => a.path === 'buyers')!;
    const trial = (doing: boolean) => { const a = firm(doing); return a.kind === 'list' ? a.fields.find((f) => f.k === 'firm')!.choices!.find((c) => c.value === 'trial')!.label : ''; };
    expect(trial(true)).toBe('Tried samples: Has tried the service; no promise yet');
    expect(trial(false)).toBe('Tried samples: Has tried the product; no promise yet');
  });
});

describe('the proposal, as asked', () => {
  it('lowers only a first letter that is not an acronym', () => {
    const t = docText(reportDoc(OWN, preview(OWN), TODAY)!);
    expect(t).toContain('instalments, EMI every month');
    expect(t).not.toContain('emi every month');
  });
});

describe('nothing empty on the paper', () => {
  const S: ReportState = { ...OWN, story: undefined, read: undefined };
  const hollow = (b: Block) => (b.kind === 'list' ? !b.items.length : !('spans' in b) && !b.rows.length);
  it('no table, list or set of facts with nothing in it, in any chapter or the summary', () => {
    const c = tree(S);
    for (const ch of c.chapters) expect(ch.blocks.filter(hollow), ch.id).toEqual([]);
    expect(c.summary.filter(hollow)).toEqual([]);
  });
  it('the risks and the owners left unwritten are named as missing instead', () => {
    const c = tree(S), risks = c.chapters.find((ch) => ch.id === 'risks')!, people = c.chapters.find((ch) => ch.id === 'people')!;
    expect(risks.missing).toEqual(['table.risks: {risk.1}']);
    expect(people.missing).toContain('fact.promoter: {promoter.name}');
  });
  it('an owner’s fact left empty is not printed, and what they have done before is named as missing', () => {
    const s = { ...S, story: { promoters: [owner('Asha Patil', 'Partner, buying and quality')] } }, people = chapter(s, 'people');
    const card = people.blocks.find((b) => b.kind === 'facts' && b.title?.[0]?.t === 'typed')!;
    expect(card.kind === 'facts' && card.rows.length).toBe(1);
    expect(people.missing).toEqual(['fact.promoter: {past}']);
    const named = { ...S, story: { promoters: [owner('Asha Patil')] } }, only = chapter(named, 'people').blocks.find((b) => b.kind === 'facts' && b.title?.[0]?.t === 'typed');
    expect(only && only.kind === 'facts' && only.rows).toEqual([]);
  });
  it('no buyer named: no table of “None yet”, no sentence pointing at it, and the buyers named as missing', () => {
    const buyers = chapter(S, 'buyers'), text = JSON.stringify(buyers.blocks);
    expect(buyers.blocks.some((b) => 'name' in b && (b.name === 'buyers-by-firmness' || b.name === 'price-ladder'))).toBe(false);
    expect(text).not.toContain('None yet');
    expect(text).not.toContain('the buyers above');
    expect(text).not.toContain('how the price compares');
    expect(buyers.missing).toContain('picture.buyers-by-firmness: {buyer.1}');
    const one = { ...S, story: { buyers: [buyer('A highway hotel', 'trial')] } }, named = chapter(one, 'buyers');
    expect(named.blocks.some((b) => 'name' in b && b.name === 'buyers-by-firmness')).toBe(true);
    expect(JSON.stringify(named.blocks)).toContain('the buyers above');
    expect(named.missing ?? []).not.toContain('picture.buyers-by-firmness: {buyer.1}');
  });
});
