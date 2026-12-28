/**
 * The register of every rule file in engine/data/, read at build time for `/methodology/` (TRUST, SEO10): each file's
 * name, date, review date, how sure its values are and where they come from, all taken from the file itself, never typed.
 * A new file shows up on the next build; a file in no group lands in `other`, which the test holds empty. Pure, no DOM.
 */
import { SURE_WORD, type Sure } from '../../../engine/sure';

type Json = Record<string, unknown>;
const RAW = import.meta.glob('../../../engine/data/**/*.json', { eager: true, import: 'default' }) as Record<string, Json>;

/** The tools a file serves, in the order the page lists them. Grouping only: every fact on a row is read from the file. */
export const GROUPS = [
  { id: 'dscr', name: 'DSCR, loans and tax', match: /^(dscr|dscr-officer|dscr-documents|tax|schedule|solve|sense)\.json$/ },
  { id: 'cma', name: 'CMA data, ratios and projections', match: /^(cma|cma-officer|cma-documents|read|read-sheet|ratios|ratio-set|projections|working-capital)\.json$/ },
  { id: 'report', name: 'Project report and schemes', match: /^(report\.json|report\/|narrative\.json|businesses\/|pmegp-list\.json|odop\.json|officer\.json|scheme-rules\.json|schemes-other\.json|security\.json)/ },
  { id: 'eligibility', name: 'Loan eligibility', match: /^(eligibility|elig-officer|elig-documents)\.json$/ },
  { id: 'estimate', name: 'Construction estimate', match: /^(estimate|architect|layout|sources)\.json$|^library\// },
  { id: 'all', name: 'Every tool', match: /^(defaults|price|accounts|repo-rate|norms)\.json$/ },
  { id: 'prove', name: 'The ranges every tool is tested over', match: /^prove\// },
] as const;
export type GroupId = (typeof GROUPS)[number]['id'] | 'other';

/** How sure a value is, in plain words: the four marks of engine/sure.ts and the two a draft or an assumption carries. */
const MARK_WORD: Record<string, string> = {
  ...SURE_WORD,
  drafted: 'drafted: words and figures still to be checked',
  assumed: 'assumed: a case built to test the report',
};
const MARK_ORDER = ['verified', 'cross-checked', 'review', 'illustrative', 'drafted', 'assumed'];

export interface RuleFile {
  /** The path under engine/data/, as in the repository. */
  path: string;
  group: GroupId;
  /** The file's own title, with its internal references taken out. */
  name: string;
  /** dd-mm-yyyy, or none when the file carries no date (then the test fails). */
  date?: string;
  reviewBy?: string;
  /** The file's own mark: a key of MARK_WORDS. */
  mark?: string;
  /** Marks on the blocks inside it, most sure first: [mark, count]. */
  marks: [string, number][];
  /** Values or blocks that name a source of their own. */
  sourced: number;
  /** Distinct websites the file cites, and those of them that are a government's or a regulator's. */
  sites: number;
  official: string[];
  /** The kinds of source the file cites, found in its own source notes, in the order of AUTHORITIES. */
  cites: string[];
}

const dmy = (iso: unknown) => (typeof iso === 'string' && /^\d{4}-\d{2}-\d{2}/.test(iso) ? iso.slice(0, 10).split('-').reverse().join('-') : undefined);

/** An internal reference: a decision or row code, a repository path or file name. Readers have no use for them. */
const CODE = /\b(?:D-[A-Z]+-\d+[a-z]?|[A-Z]{2,}\d+[a-z]?\d*|UX-\d+(?:\.\d+)?|EL-\d+)\b|\b(?:docs|engine|site|scripts|tests)\/[\w./-]+|\b[\w-]+\.(?:json|ts|tsx|cjs|mjs|md)\b/;
/** The house's own words for a loan document, said as readers say them (skill no-slop). */
const HOUSE: [RegExp, string][] = [[/\ba paper\b/g, 'a report'], [/\bpapers\b/g, 'reports']];

/** A title in reader's words: parentheses holding an internal reference taken out, cut at its colon when long. */
export function plain(s: string): string {
  let t = s;
  for (let k = 0; k < 3; k++) t = t.replace(/\s*\([^()]*\)/g, (m) => (CODE.test(m) ? '' : m));
  for (const [re, to] of HOUSE) t = t.replace(re, to);
  t = t.replace(/\s{2,}/g, ' ').trim().split(/(?<=[a-z])\.\s/)[0].replace(/\.$/, '');
  const words = t.split(/\s+/);
  if (words.length <= 12) return t;
  const head = t.split(':')[0];
  if (head !== t && head.split(/\s+/).length >= 4) return head;
  return `${words.slice(0, 12).join(' ').replace(/[,;:]$/, '')}…`;
}

/**
 * The kinds of source a note can cite, each found by its name in the note (the words are the sources' own names, the
 * finding is the file's). A library item names its source by key in sources.json, whose class gives its kind.
 */
export const AUTHORITIES: [string, RegExp][] = [
  ['Income-tax Act', /Income-tax Act/],
  ['Finance Acts', /Finance Act/],
  ['GST notifications', /\bGST (?:notification|Council|rates)/],
  ['Reserve Bank of India', /\bRBI\b|Reserve Bank|rbi\.org\.in/],
  ['Tandon Committee', /Tandon/],
  ['Companies Act, Schedule III', /Companies Act|Schedule III/],
  ['ICAI guidance notes', /\bICAI\b/],
  ['PMEGP guidelines, Ministry of MSME', /PMEGP/],
  ['PMFME, Ministry of Food Processing Industries', /PMFME|Food Processing Industries/],
  ['CGTMSE', /CGTMSE/],
  ['MUDRA', /MUDRA|\bMudra\b/],
  ['NABARD', /NABARD/],
  ['KVIC', /\bKVIC\b|kvic\.gov\.in/],
  ['Udyam registration', /udyamregistration\.gov\.in|\bUdyam\b/],
  ['FSSAI', /FSSAI|fssai\.gov\.in/],
  ['Indian Standards and codes', /\bIS \d{3,5}\b|bis\.gov\.in|class:R/],
  ['CPWD schedules of rates', /\bCPWD\b|class:1/],
  ['Manufacturers’ and dealers’ prices', /class:2/],
  ['Firms’ published rates', /class:3/],
  ['Prevailing market prices and practice', /class:P/],
  ['Pensioners’ Portal', /pensionersportal\.gov\.in/],
  ['Rahul Sharma’s rules and reviews', /\bRahul\b|\bthe owner\b|The owner/],
  ['Our own rule, with its reason', /^Ours\b|^Our own|own choice|^own$|class:O|Claude|[Pp]laceholder/m],
];

const LIBRARY = (RAW['../../../engine/data/sources.json'] ?? Object.values(RAW).find((j) => typeof j.sources === 'object' && typeof j.classes === 'object')) as Json;
const CLASS = new Map(Object.entries((LIBRARY?.sources ?? {}) as Record<string, { class?: string }>).map(([k, v]) => [k, v.class]));

function tally(data: unknown) {
  const marks = new Map<string, number>(), hosts = new Set<string>(), notes: string[] = [];
  let sourced = 0;
  const walk = (v: unknown, top: boolean, key?: string) => {
    if (Array.isArray(v)) return v.forEach((x) => walk(x, false, key));
    if (typeof v === 'string') {
      for (const m of v.matchAll(/https?:\/\/([^/\s"')]+)/g)) hosts.add(m[1].replace(/^www\./, ''));
      if (key === 'source' || key === 'by' || key === 'url') notes.push(v);
      if (key === 'src' || key === 'class') notes.push(`class:${key === 'class' ? v : CLASS.get(v) ?? '?'}`);
      return;
    }
    if (!v || typeof v !== 'object') return;
    const r = v as Json;
    if (!top && typeof r.sure === 'string') marks.set(r.sure, (marks.get(r.sure) ?? 0) + 1);
    if (!top && ['source', 'src', 'sources', 'url'].some((k) => k in r)) sourced++;
    for (const [k, x] of Object.entries(r)) walk(x, false, k);
  };
  walk(data, true);
  return { marks, hosts, sourced, notes };
}

const OFFICIAL = /(?:^|\.)(?:gov\.in|nic\.in|rbi\.org\.in)$/;

export function ruleFile(path: string, j: Json): RuleFile {
  const title = [j.title, j.about, j.business].find((x) => typeof x === 'string') as string | undefined;
  const { marks, hosts, sourced, notes } = tally(j);
  const own = typeof j.sure === 'string' ? j.sure : undefined;
  return {
    path,
    group: (GROUPS.find((g) => g.match.test(path))?.id ?? 'other') as GroupId,
    name: title ? plain(title) : path,
    date: dmy(j.date) ?? dmy((j.source as Json | undefined)?.posted),
    reviewBy: dmy(j.reviewBy),
    mark: own,
    marks: [...marks].sort((a, b) => MARK_ORDER.indexOf(a[0]) - MARK_ORDER.indexOf(b[0])),
    sourced,
    sites: hosts.size,
    official: [...hosts].filter((h) => OFFICIAL.test(h)).sort(),
    cites: AUTHORITIES.filter(([, re]) => notes.some((n) => re.test(n))).map(([name]) => name),
  };
}

/** Every rule file, by group then path. */
export const RULE_FILES: RuleFile[] = Object.entries(RAW)
  .map(([k, j]) => ruleFile(k.replace(/^.*engine\/data\//, ''), j))
  .sort((a, b) => {
    const g = (x: RuleFile) => (x.group === 'other' ? 99 : GROUPS.findIndex((y) => y.id === x.group));
    return g(a) - g(b) || a.path.localeCompare(b.path);
  });

/** The counts the page opens with, from the same register. */
export function totals(files: RuleFile[] = RULE_FILES) {
  const by = (m: Sure) => files.reduce((n, f) => n + (f.marks.find(([k]) => k === m)?.[1] ?? 0) + (f.mark === m ? 1 : 0), 0);
  const all = new Set(files.flatMap((f) => f.official));
  return {
    files: files.length,
    sourced: files.reduce((n, f) => n + f.sourced, 0),
    verified: by('verified'),
    official: all.size,
    newest: files.map((f) => f.date).filter(Boolean).map((d) => d!.split('-').reverse().join('-')).sort().at(-1)?.split('-').reverse().join('-'),
  };
}

export const MARK_WORDS = MARK_WORD;
