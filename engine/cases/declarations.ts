/**
 * The engine's own type declarations, read from its source text, for the cases' instruction prompt (CASES1, UX-20.19):
 * ChatGPT is handed the very interfaces each tool takes, with their comments, so the prompt can never drift from the
 * engine. Pure: the source texts are handed in (`tests/cases/cases.run.test.ts` reads them). No figure is worked here.
 */

/** One declaration: its name, the file it is in, its text with the comment above it, and its kind. */
export interface Declaration { name: string; file: string; text: string; kind: 'interface' | 'type' }

const BUILT_IN = new Set(['Record', 'Partial', 'Pick', 'Omit', 'Exclude', 'Extract', 'NonNullable', 'Array', 'Readonly', 'ReturnType', 'Infinity', 'NaN', 'YYYY', 'MM', 'DD']);

/** The text from `open` (an opening bracket's index) to its closing bracket, both included. */
function balanced(src: string, open: number): number {
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '/') { i = src.indexOf('\n', i); if (i < 0) return src.length; continue; }
    if (c === '/' && src[i + 1] === '*') { i = src.indexOf('*/', i + 2) + 1; continue; }
    if (c === "'" || c === '"' || c === '`') { const q = c; i++; while (i < src.length && src[i] !== q) { if (src[i] === '\\') i++; i++; } continue; }
    if (c === '{' || c === '(' || c === '[') depth++;
    else if (c === '}' || c === ')' || c === ']') { depth--; if (depth === 0) return i; }
  }
  return src.length;
}

/** The end of a type alias: its `;` at depth 0. */
function aliasEnd(src: string, from: number): number {
  let depth = 0;
  for (let i = from; i < src.length; i++) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '/') { i = src.indexOf('\n', i); if (i < 0) return src.length; continue; }
    if (c === '/' && src[i + 1] === '*') { i = src.indexOf('*/', i + 2) + 1; continue; }
    if (c === "'" || c === '"' || c === '`') { const q = c; i++; while (i < src.length && src[i] !== q) { if (src[i] === '\\') i++; i++; } continue; }
    if (c === '{' || c === '(' || c === '[') depth++;
    else if (c === '}' || c === ')' || c === ']') depth--;
    else if (c === ';' && depth === 0) return i;
  }
  return src.length;
}

/** The JSDoc comment right above `at`, if any. */
function commentAbove(src: string, at: number): string {
  const before = src.slice(0, at).replace(/[ \t]+$/, '');
  if (!before.endsWith('*/')) return '';
  const start = before.lastIndexOf('/**');
  if (start < 0) return '';
  const between = before.slice(start);
  return /\*\/\s*$/.test(between) ? `${between.trim()}\n` : '';
}

/** Every top-level `interface` and `type` in one file. */
export function declarationsIn(file: string, src: string): Declaration[] {
  const out: Declaration[] = [];
  const re = /^(export )?(interface|type) ([A-Z]\w*)(<[^=>{]*(?:<[^>]*>[^=>{]*)*>)?/gm;
  for (let m = re.exec(src); m; m = re.exec(src)) {
    const kind = m[2] as Declaration['kind'], at = m.index;
    let end: number;
    if (kind === 'interface') { const open = src.indexOf('{', at + m[0].length); end = balanced(src, open); }
    else { const eq = src.indexOf('=', at + m[0].length); if (eq < 0) continue; end = aliasEnd(src, eq + 1); }
    out.push({ name: m[3], file, kind, text: `${commentAbove(src, at)}${src.slice(at, end + 1).trim().replace(/^export /, '')}` });
  }
  return out;
}

/** The names a declaration's text refers to, comments and quoted words left out. */
export function namesIn(text: string): string[] {
  const code = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '').replace(/'[^']*'|"[^"]*"/g, "''");
  const own = /^(?:interface|type) (\w+)/.exec(code)?.[1];
  return [...new Set(code.match(/\b[A-Z]\w*\b/g) ?? [])].filter((n) => n !== own && !BUILT_IN.has(n) && !/^[A-Z]$/.test(n));
}

/**
 * The declarations a tool's input needs, from its root names, each name looked up in the files in the order given (a
 * tool's own file first: `Plan` and `Tier` mean different things in the DSCR and the schedule). `swap` replaces a
 * declaration read from a data file (`typeof DATA…`) with its values written out.
 */
export function needed(roots: string[], files: string[], sources: Record<string, string>, swap: Record<string, string> = {}): Declaration[] {
  const all = files.flatMap((f) => declarationsIn(f, sources[f] ?? ''));
  const find = (n: string) => all.find((d) => d.name === n);
  const out: Declaration[] = [], seen = new Set<string>();
  const visit = (n: string) => {
    if (seen.has(n)) return;
    seen.add(n);
    const d = find(n);
    if (!d) return;
    const text = swap[n] ?? d.text;
    out.push({ ...d, text });
    for (const r of namesIn(text)) visit(r);
  };
  roots.forEach(visit);
  return out;
}

/** The properties of an interface (and those it extends), each with its type's text, read from the declarations. */
export function propertiesOf(name: string, decls: Declaration[]): Map<string, string> | undefined {
  const d = decls.find((x) => x.name === name);
  if (!d) return undefined;
  const code = d.text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  const props = new Map<string, string>();
  if (d.kind === 'type') {
    // `type X = A & { … }` or an object type: read the braces; follow the names joined by `&`.
    const body = code.slice(code.indexOf('=') + 1).trim();
    for (const part of body.split(/\s&\s/)) {
      const p = part.trim();
      // `{ [K in keyof X]… }`, or `keyof Omit<X, 'a'>`: the source's fields, less the one left out.
      const mapped = /^\{\s*(?:readonly\s+)?\[\w+ in keyof (?:Omit<(\w+), '(\w+)'>|(\w+))\]/.exec(p);
      if (mapped) { for (const [k, v] of propertiesOf(mapped[1] ?? mapped[3], decls) ?? []) if (k !== mapped[2]) props.set(k, v); }
      else if (p.startsWith('{')) { if (!readBody(p.slice(1, balanced(p, 0)), props)) return undefined; }
      else if (/^\w+$/.test(p)) for (const [k, v] of propertiesOf(p, decls) ?? []) props.set(k, v);
      else return undefined;
    }
    return props;
  }
  const head = code.slice(0, code.indexOf('{'));
  for (const base of /extends ([\w\s,<>]+)/.exec(head)?.[1].split(',').map((s) => s.trim().replace(/<.*$/, '')) ?? []) for (const [k, v] of propertiesOf(base, decls) ?? []) props.set(k, v);
  const open = code.indexOf('{');
  return readBody(code.slice(open + 1, balanced(code, open)), props) ? props : undefined;
}

/** The `name?: type;` members of an object body at its own depth; false when a member is not one (an index signature):
 * then any field may be right, and none is called unknown. */
function readBody(body: string, props: Map<string, string>): boolean {
  let depth = 0, start = 0;
  const parts: string[] = [];
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (c === "'" || c === '"') { const q = c; i++; while (i < body.length && body[i] !== q) i++; continue; }
    if (c === '{' || c === '(' || c === '[' || c === '<') depth++;
    else if ((c === '}' || c === ')' || c === ']' || c === '>') && body[i - 1] !== '=') depth--;
    else if ((c === ';' || c === '\n') && depth === 0) { parts.push(body.slice(start, i)); start = i + 1; }
  }
  parts.push(body.slice(start));
  for (const p of parts) {
    if (!p.trim()) continue;
    const m = /^\s*(?:readonly\s+)?(\w+)\??\s*:\s*([\s\S]+?)\s*$/.exec(p);
    if (!m && /^\s*[|&]/.test(p)) continue;
    if (!m) return false;
    props.set(m[1], m[2]);
  }
  return true;
}
