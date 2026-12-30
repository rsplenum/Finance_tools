/** A page's own sentences, read off the page: a calculator is drawn as the server draws it and each block of words with a
 * figure in it is taken whole, the way a reader meets it. Pure text; nothing is typed a second time for the deck. */
import type { VNode } from 'preact';
import { render } from 'preact-render-to-string';

/** Words inside these run on in the sentence around them; any other element starts a block of its own. */
const RUNS_ON = new Set(['span', 'a', 'b', 'strong', 'em', 'i', 'sub', 'sup', 'small', 'button', 'output', 'br', 'abbr', 'mark', 'u', 'svg', 'path', 'g', 'use', 'wbr']);
const VOID = new Set(['br', 'input', 'img', 'hr', 'wbr', 'path', 'line', 'rect', 'circle', 'use', 'col', 'source', 'meta', 'link']);
const DEAF = new Set(['svg', 'script', 'style', 'select', 'textarea']);
const plain = (t: string) => t.replace(/&nbsp;|\u00a0/g, ' ').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, '’').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/[\u200b\u2060\u00ad]/g, '').replace(/\s+/g, ' ').trim();
/** A sentence with a figure: four words or more, and a stop, or enough words that it can be nothing else. */
const says = (t: string) => /\d/.test(t) && t.split(' ').filter((w) => /[a-z]{2}/i.test(w)).length >= 4 && (/[.?!:]$/.test(t) || t.split(' ').length >= 7);

export function sentencesIn(html: string): string[] {
  const out: string[] = [], stack: { tag: string; id?: string; block: boolean; apart?: boolean; deaf: boolean; words: string }[] = [{ tag: '', block: true, deaf: false, words: '' }];
  const idNow = () => [...stack].reverse().find((s) => s.id)?.id ?? '';
  const say = (words: string, id = idNow()) => { const t = plain(words); if (says(t)) out.push(`[${id}] ${t}`); };
  const close = () => {
    const s = stack.pop()!;
    if (s.deaf) return;
    if (s.block) say(s.words, s.id ?? idNow()); else { const up = stack[stack.length - 1]; up.words += up.apart || (/[\w.)%’]$/.test(up.words) && /^[A-Z₹(]|^\d/.test(s.words)) ? ` ${s.words} ` : s.words; }
  };
  for (const [, end, tag, attrs, text] of html.matchAll(/<(\/?)([a-z][\w-]*)((?:\s+[^\s=>]+(?:="[^"]*")?)*)\s*\/?>|([^<]+)/gi)) {
    const top = stack[stack.length - 1];
    if (text !== undefined) { if (!top.deaf) top.words += text; continue; }
    const t = tag.toLowerCase();
    if (end) { if (stack.some((s) => s.tag === t)) while (stack.length > 1) { const was = stack[stack.length - 1].tag; close(); if (was === t) break; } continue; }
    const at = (name: string) => new RegExp(`\\s${name}="([^"]*)"`).exec(attrs)?.[1];
    const label = at('aria-label'), blocky = !RUNS_ON.has(t) || /(^|[\s"])(block|grid|flex)(\s|$)/.test(at('class') ?? '');
    if (label && !top.deaf) say(label, `${at('data-testid') ?? idNow()} read aloud`.trim());
    if (VOID.has(t)) { if (!top.deaf && t === 'br') top.words += ' '; continue; }
    stack.push({ tag: t, id: at('data-testid') ?? at('id'), block: blocky, apart: /(^|[\s"])(inline-)?(flex|grid)(\s|$)/.test(at('class') ?? ''), deaf: top.deaf || DEAF.has(t), words: '' });
  }
  while (stack.length > 1) close();
  return [...new Set(out)];
}
export const drawnSays = (v: VNode): string[] => sentencesIn(render(v as never));
