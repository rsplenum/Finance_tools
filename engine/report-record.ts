/**
 * Every paper its own record (REC1, D-DOC-26; docs/REPORT-REVIEW.md §9 option a). A report has a number that stays,
 * versions that only ever add, and on every page a fingerprint of the answers it was made from and the edition of the
 * rules and wording that worded it. The same answers and the same edition remake the same paper; a changed answer makes a
 * new version and never overwrites an old one.
 *
 * Pure TypeScript, no DOM, no clock, no random: the date and the device's list come in from outside.
 */

/** SHA-256 of a UTF-8 string, as 64 lower-case hex digits (FIPS 180-4). Synchronous, so the paper is made in one pass. */
export function sha256(text: string): string {
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01,
    0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc,
    0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
    0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08,
    0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
    0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const bytes = Array.from(new TextEncoder().encode(text));
  const bits = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  for (let i = 7; i >= 0; i--) bytes.push(i >= 4 ? 0 : (bits >>> (i * 8)) & 0xff);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));
  const w = new Array<number>(64);
  for (let off = 0; off < bytes.length; off += 64) {
    for (let t = 0; t < 16; t++) w[t] = (bytes[off + 4 * t] << 24) | (bytes[off + 4 * t + 1] << 16) | (bytes[off + 4 * t + 2] << 8) | bytes[off + 4 * t + 3];
    for (let t = 16; t < 64; t++) {
      const s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3);
      const s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10);
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let t = 0; t < 64; t++) {
      const t1 = (h + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[t] + w[t]) | 0;
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      [h, g, f, e, d, c, b, a] = [g, f, e, (d + t1) | 0, c, b, a, (t1 + t2) | 0];
    }
    [a, b, c, d, e, f, g, h].forEach((x, i) => (H[i] = (H[i] + x) | 0));
  }
  return H.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
}

/** The same value always gives the same text: keys sorted, undefined dropped, as JSON. */
export function canonical(v: unknown): string {
  if (v === null || typeof v !== 'object') return JSON.stringify(v) ?? 'null';
  if (Array.isArray(v)) return `[${v.map((x) => (x === undefined ? 'null' : canonical(x))).join(',')}]`;
  const o = v as Record<string, unknown>;
  return `{${Object.keys(o).sort().filter((k) => o[k] !== undefined).map((k) => `${JSON.stringify(k)}:${canonical(o[k])}`).join(',')}}`;
}

/** Twelve hex digits in three groups, upper case: short enough to read aloud, long enough that two sets of answers differ. */
export const shortOf = (hex: string) => hex.slice(0, 12).toUpperCase().replace(/(.{4})(?=.)/g, '$1-');

/** The fingerprint of the answers a paper was made from, the report's own number, version and date left out. */
export function fingerprint(answers: unknown): string {
  return shortOf(sha256(canonical(answers)));
}

/** The edition of the rules and wording: each library piece used (id@version) and the rules the trade was read by. */
export function edition(used: string[], rules: unknown): string {
  return shortOf(sha256(canonical({ used: [...used].sort(), rules })));
}

/* ---------- The record kept on the device (CASE1 lists it; nothing leaves the device, D-DOC-26) ---------- */

export interface RecordVersion { v: number; date: string; answers: string; edition: string }
export interface ReportRecord { no: string; versions: RecordVersion[] }
/**
 * Two records of one paper, as one (ACCT2): every version either holds, so a version made offline on two devices is never
 * lost. A version is its answers and edition: one that both hold is kept once, the earlier. Each keeps the number it was
 * printed with, in date order; the next version takes the highest number plus one (engine/report-record.ts). Where one
 * record holds every version of the other, that one is given back as it is, so a copy in step stays in step.
 */
export function mergeRecords(a?: ReportRecord, b?: ReportRecord): ReportRecord | undefined {
  if (!a || !b) return a ?? b;
  const key = (v: RecordVersion) => `${v.answers}|${v.edition}`, inA = new Set(a.versions.map(key)), inB = new Set(b.versions.map(key));
  if (b.versions.every((v) => inA.has(key(v)))) return a;
  if (a.versions.every((v) => inB.has(key(v)))) return b;
  const by = new Map<string, RecordVersion>();
  for (const v of [...a.versions, ...b.versions]) { const k = key(v), was = by.get(k); if (!was || v.date < was.date || (v.date === was.date && v.v < was.v)) by.set(k, v); }
  const versions = [...by.values()].sort((x, y) => x.date.localeCompare(y.date) || x.v - y.v);
  return { no: (a.versions[0]?.date ?? '') <= (b.versions[0]?.date ?? '') ? a.no : b.no, versions };
}
export interface Stamp { no: string; version: number; date: string; answers: string; edition: string }

/**
 * The paper's number: the tool's two letters (FS for the project report; SUBS3 gives every tool's paper its own), the
 * year of its first version, and six letters from the first version's fingerprint (no 0, 1, I or O, so it reads aloud
 * without doubt). Made once, then kept.
 */
export function numberOf(year: string, answers: string, edition: string, prefix = 'FS'): string {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', h = sha256(`${answers}|${edition}`);
  let s = '';
  for (let i = 0; i < 6; i++) s += abc[parseInt(h.slice(i * 2, i * 2 + 2), 16) % abc.length];
  return `${prefix}-${year}-${s}`;
}

/**
 * The paper's stamp, and the record as it stands after it. Answers and edition already made: that version again, with its
 * own date, so the paper is remade as it was. Anything new: the next version, today; the old ones are kept as they were.
 * `today` is an ISO date (yyyy-mm-dd).
 */
export function stampFor(rec: ReportRecord | undefined, answers: string, ed: string, today: string, prefix = 'FS'): { stamp: Stamp; record: ReportRecord } {
  const same = rec?.versions.find((x) => x.answers === answers && x.edition === ed);
  if (rec && same) return { stamp: { no: rec.no, version: same.v, date: same.date, answers, edition: ed }, record: rec };
  const no = rec?.no ?? numberOf(today.slice(0, 4), answers, ed, prefix);
  const v = Math.max(0, ...(rec?.versions ?? []).map((x) => x.v)) + 1;
  const next: RecordVersion = { v, date: today, answers, edition: ed };
  return { stamp: { no, version: v, date: today, answers, edition: ed }, record: { no, versions: [...(rec?.versions ?? []), next] } };
}

/**
 * What this paper was made from, printed once, in the declaration's chapter (the REC1 review: Rahul's SPEC2 review,
 * 16-11-2026, point 4, keeps fingerprints off the footer; the footer keeps the number, version and date).
 */
export const recordLine = (s: Pick<Stamp, 'answers' | 'edition'>) =>
  `This version was made from the answers ${s.answers} with the rules and wording ${s.edition}. The same answers and rules make the same report again; a changed answer makes a new version.`;
