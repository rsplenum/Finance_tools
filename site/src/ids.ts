/**
 * No ID number anywhere on the site (D-BIZ-39 point 7, IDS1; CLAUDE.md 19): the site has no box for a PAN, GSTIN, Udyam or
 * Aadhaar number, every box of words refuses a number shaped like one, a paper never prints one, and a draft or a client's
 * work that holds one (typed before this, or kept by an older page) loses it as it is read and as it is kept. The one
 * shared part: the boxes (`TextField` in fields.tsx, the report's boxes, the summary's), the papers (`onPaper`,
 * `textNeed`), the drafts (`worked/kept.ts`, `fields.tsx` useKept, `clients/store.ts` keptOf) and the digest of a paper
 * (`doc/digest.ts`) all read it from here. A figure is never touched: a text that is only a number is an amount.
 */
import { printable } from './doc/face';

/** A PAN (five letters, four digits, a letter), a GSTIN (two digits, a PAN, three more), an Udyam number. */
const LETTERED = /\b\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]\b|\b[A-Z]{5}\d{4}[A-Z]\b|\bUDYAM[-\s]?[A-Z]{2}[-\s]?\d{2}[-\s]?\d{7}\b/gi;
/** Twelve digits, the first 2 to 9, in one run or in fours: an Aadhaar number when its last digit checks (Verhoeff). */
const TWELVE = /\b[2-9]\d{3}[\s-]?\d{4}[\s-]?\d{4}\b/g;
/** A text that is only a figure ("18,00,000", "1.5", "-3 20 000"): an amount, never an ID. */
const FIGURE = /^[\s\d,.₹+-]*$/;

// Verhoeff's tables: the check UIDAI puts on every Aadhaar number, so twelve digits that fail it are not one.
const D = ['0123456789', '1234067895', '2340178956', '3401289567', '4012395678', '5987604321', '6598710432', '7659821043', '8765932104', '9876543210']
  .map((r) => [...r].map(Number));
const P = ['0123456789', '1576283094', '5803796142', '8916043527', '9453126870', '4286573901', '2793806415', '7046913258']
  .map((r) => [...r].map(Number));
export const verhoeff = (digits: string) => [...digits].reverse().reduce((c, d, i) => D[c][P[i % 8][Number(d)]], 0) === 0;

/** Each ID number in a text, as typed. */
function idsIn(t: string): string[] {
  const lettered = t.match(LETTERED) ?? [];
  const twelve = (t.match(TWELVE) ?? []).filter((x) => verhoeff(x.replace(/\D/g, '')));
  return [...lettered, ...twelve];
}

/** Whether a text of words holds a PAN, GSTIN, Udyam or Aadhaar number. */
export const idIn = (t: string) => idsIn(t).length > 0;

/** Said under a box that holds one: the box refuses it, and no paper prints it. */
export const ID_SAID = 'A PAN, GSTIN, Udyam or Aadhaar number is not kept or printed here. Leave the number out.';
/** Said under a box of words the PDF cannot print. */
export const ENGLISH_SAID = 'The document is in English: type this in English letters.';

/** Why a box of words cannot go on a paper as it stands: an ID number, then letters the PDF cannot print; else undefined. */
export const boxSaid = (t = '') => (!t.trim() ? undefined : idIn(t) ? ID_SAID : !printable(t) ? ENGLISH_SAID : undefined);

/** A typed text as a paper prints it: trimmed, or '' when the PDF cannot print it or it holds an ID number. */
export const onPaper = (t?: string) => (t?.trim() && printable(t) && !idIn(t) ? t.trim() : '');

/** What a paper still needs of a typed text: the text itself (when wanted), the text without its ID number, or in English letters; else undefined. */
export const textNeed = (t: string, what: string, wanted = true): string | undefined =>
  !t.trim() ? (wanted ? what : undefined) : idIn(t) ? `${what}, without the ID number` : !printable(t) ? `${what}, in English letters` : undefined;

/** A key that names an ID number: an older page's box for one (the DSCR's GSTIN until IDS1). */
export const ID_KEY = /^(?:gstin|pan|udyam|aadhaa?r)$/i;

/** A text with every ID number taken out and its spaces tidied; a figure, or a text with none, as it was. */
export function withoutId(t: string): string {
  if (FIGURE.test(t)) return t;
  const ids = idsIn(t);
  if (!ids.length) return t;
  // The number goes with its label before it ("PAN: ", "GSTIN no. "), so no bare label is left behind.
  const esc = (id: string) => id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return ids.reduce((x, id) => x.replace(new RegExp(`(?:\\b(?:gstin|pan|udyam|aadhaa?r)\\b\\s*(?:no\\.?|number)?\\s*[:#-]?\\s*)?${esc(id)}`, 'gi'), ' '), t).replace(/\s+([,.;:])/g, '$1').replace(/[ \t]{2,}/g, ' ').replace(/^[\s,;:-]+|[\s,;:-]+$/g, '');
}

/** Kept answers with every ID number gone: a key naming one dropped, a text holding one cleaned (`withoutId`). */
export function withoutIds<T>(x: T): T {
  if (typeof x === 'string') return withoutId(x) as T;
  if (Array.isArray(x)) return x.map(withoutIds) as T;
  if (x && typeof x === 'object') {
    return Object.fromEntries(Object.entries(x as Record<string, unknown>).filter(([k]) => !ID_KEY.test(k)).map(([k, v]) => [k, withoutIds(v)])) as T;
  }
  return x;
}
