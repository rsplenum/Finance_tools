/**
 * Break the engine (API1): Rahul's round trip with ChatGPT on one page, the engine running in the browser, no server.
 * 1. Pick a tool and copy its prompt (the opening of cases/PROMPT.md and that tool's section alone, `toolPrompt`).
 * 2. Paste ChatGPT's reply; the cases run through `runCase`, the same runner as `npm run cases` and the cases Action.
 * 3. Read each case's verdict, then copy the short summary for ChatGPT (`summaryOf`) or download the full sheet.
 * Every figure shown is the engine's or the case's own, marked which; the page works nothing out (CLAUDE.md 12).
 */
import { useMemo, useState } from 'preact/hooks';
import { casesFromText, runCase, TOOL_IDS, type Answer, type ToolId, type Verdict } from '../../../engine/cases/run';
import { SPECS, toolPrompt, unknownFields } from '../../../engine/cases/prompt';
import { sheetOf, summaryOf } from '../../../engine/cases/sheet';
import type { Declaration } from '../../../engine/cases/declarations';
import { BUTTON, Choice, FILLED, HINT, INPUT, LABEL } from '../fields';
import { download, isoDate } from '../download';

const MARK: Record<Verdict, { sign: string; word: string; tone: string }> = {
  differs: { sign: '⚠️', word: 'Differs', tone: 'text-warn' },
  breaks: { sign: '❌', word: 'Breaks', tone: 'text-bad' },
  bad: { sign: '⛔', word: 'Cannot run', tone: 'text-bad' },
  asks: { sign: '•', word: 'No expectation', tone: 'text-ink-muted' },
  matches: { sign: '✅', word: 'Matches', tone: 'text-good' },
};
/** The order the cases list in: what needs a look first. */
const ORDER: Verdict[] = ['breaks', 'differs', 'bad', 'asks', 'matches'];

const lakh = (n: number) => n.toLocaleString('en-IN', { maximumFractionDigits: 4 });
const show = (v: unknown) => (v === undefined ? '—' : typeof v === 'number' ? lakh(v) : typeof v === 'object' && v ? `${lakh((v as { value: number }).value)} ± ${lakh((v as { within: number }).within)}` : String(v));

async function copy(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}

export function Cases({ prompt, decls }: { prompt: string; decls: Record<ToolId, Declaration[]> }) {
  const [tool, setTool] = useState<ToolId>('dscr');
  const [count, setCount] = useState('12');
  const [pasted, setPasted] = useState('');
  const [answers, setAnswers] = useState<Answer[] | undefined>();
  const [error, setError] = useState('');
  const [said, setSaid] = useState<{ what: 'prompt' | 'summary'; ok: boolean } | undefined>();
  const n = Math.min(40, Math.max(1, Math.round(Number(count)) || 12));
  const forTool = useMemo(() => toolPrompt(prompt, tool, n), [prompt, tool, n]);
  const at = isoDate(new Date());
  const summary = useMemo(() => (answers ? summaryOf(answers, at) : ''), [answers, at]);

  const run = () => {
    setSaid(undefined);
    try {
      const unknown = (t: ToolId, input: unknown) => unknownFields(decls[t], SPECS[t].root, input);
      const out = casesFromText(pasted).map((c) => runCase(c, { now: () => performance.now(), unknown }));
      setAnswers(out); setError('');
      requestAnimationFrame(() => document.getElementById('cases-found')?.focus());
    } catch (e) { setAnswers(undefined); setError((e as Error).message); }
  };
  const copied = async (what: 'prompt' | 'summary', text: string) => setSaid({ what, ok: await copy(text) });
  const sorted = answers && [...answers].sort((a, b) => ORDER.indexOf(a.verdict) - ORDER.indexOf(b.verdict));

  return <div class="grid gap-14">
    <section aria-labelledby="cases-1">
      <h2 id="cases-1" class="text-2xl font-semibold text-ink">1. Ask ChatGPT for cases</h2>
      <p class={HINT}>Pick the tool to break. Its prompt holds the job, the shape of a case and that tool’s inputs, about a seventh of the whole.</p>
      <Choice name="cases-tool" legend="The tool" value={tool} onChange={(t) => { setTool(t); setSaid(undefined); }} columns
        options={TOOL_IDS.map((t) => ({ value: t, label: SPECS[t].name }))} />
      <div class="mt-6 max-w-48">
        <label for="cases-count" class={LABEL}>Cases to ask for</label>
        <input id="cases-count" type="text" inputMode="numeric" value={count} onInput={(e) => setCount((e.target as HTMLInputElement).value)} class={`${INPUT} mt-2 border-line`} />
      </div>
      <div class="mt-6 flex flex-wrap items-center gap-3">
        <button type="button" class={FILLED} onClick={() => copied('prompt', forTool)}>Copy the prompt</button>
        <p role="status" class="text-sm text-ink-muted">{said?.what === 'prompt' && (said.ok ? `Copied: ${n} cases for ${SPECS[tool].name}, ${lakh(forTool.length)} characters. Paste it into ChatGPT.` : 'This browser would not copy: select the prompt below and copy it.')}</p>
      </div>
      <details class="mt-4" open={said?.what === 'prompt' && !said.ok}>
        <summary class="cursor-pointer text-sm font-medium text-ink">See the prompt</summary>
        <textarea readOnly aria-label="The prompt" value={forTool} rows={12} class={`${INPUT} mt-2 border-line font-mono text-sm`} />
      </details>
    </section>

    <section aria-labelledby="cases-2">
      <h2 id="cases-2" class="text-2xl font-semibold text-ink">2. Paste what ChatGPT gives back</h2>
      <p class={HINT}>Its whole reply is fine: the cases are read from the JSON in it. They run here, in this browser; nothing is sent anywhere.</p>
      <label for="cases-paste" class="sr-only">ChatGPT’s reply</label>
      <textarea id="cases-paste" value={pasted} onInput={(e) => setPasted((e.target as HTMLTextAreaElement).value)} rows={10}
        placeholder={'{ "cases": [ … ] }'} aria-describedby={error ? 'cases-error' : undefined} aria-invalid={error ? true : undefined}
        class={`${INPUT} mt-4 border-line font-mono text-sm`} />
      {error && <p id="cases-error" class="mt-2 text-sm font-medium text-bad">{error}</p>}
      <button type="button" class={`${FILLED} mt-4`} onClick={run}>Run the cases</button>
    </section>

    {sorted && <section aria-labelledby="cases-found">
      <h2 id="cases-found" tabIndex={-1} class="text-2xl font-semibold text-ink outline-none">3. What the engine found</h2>
      <dl class="mt-4 flex flex-wrap gap-x-8 gap-y-3">
        {ORDER.filter((v) => sorted.some((a) => a.verdict === v)).map((v) => <div key={v}>
          <dt class="text-sm text-ink-muted">{MARK[v].word}</dt>
          <dd class={`text-3xl font-semibold tabular-nums ${MARK[v].tone}`}>{sorted.filter((a) => a.verdict === v).length}</dd>
        </div>)}
      </dl>
      <div class="mt-6 flex flex-wrap items-center gap-3">
        <button type="button" class={FILLED} onClick={() => copied('summary', summary)}>Copy the summary for ChatGPT</button>
        <button type="button" class={BUTTON} onClick={() => download(new TextEncoder().encode(sheetOf(`chatgpt-${tool}-${at}.json`, answers!, at)), `chatgpt-${tool}-${at}.md`, 'text/markdown')}>Download the full sheet</button>
        <p role="status" class="basis-full text-sm text-ink-muted">{said?.what === 'summary' && (said.ok ? `Copied: ${lakh(summary.length)} characters. Paste it into ChatGPT for its review.` : 'This browser would not copy: select the summary below and copy it.')}</p>
      </div>
      <details class="mt-2" open={said?.what === 'summary' && !said.ok}>
        <summary class="cursor-pointer text-sm font-medium text-ink">See the summary</summary>
        <textarea readOnly aria-label="The summary for ChatGPT" value={summary} rows={12} class={`${INPUT} mt-2 border-line font-mono text-sm`} />
      </details>
      {ORDER.filter((v) => sorted.some((a) => a.verdict === v)).map((v) => <div key={v} class="mt-8">
        <h3 class={`text-lg font-semibold ${MARK[v].tone}`}><span aria-hidden="true">{MARK[v].sign} </span>{MARK[v].word}</h3>
        <ul class="mt-3 grid gap-3">{sorted.filter((a) => a.verdict === v).map((a, i) => <CaseRow key={`${a.case.id}-${i}`} a={a} oneTool={new Set(sorted.map((x) => x.case.tool)).size === 1} />)}</ul>
      </div>)}
    </section>}
  </div>;
}

function CaseRow({ a, oneTool }: { a: Answer; oneTool: boolean }) {
  const c = a.case, off = a.checks.filter((k) => !k.ok).length;
  return <li class="rounded-card border border-line bg-field">
    <details open={a.verdict === 'breaks' || a.verdict === 'bad'}>
      <summary class="flex cursor-pointer items-start gap-3 px-4 py-3">
        <span class="min-w-0 flex-1">
          <span class="block text-ink [overflow-wrap:anywhere]">{c.title || c.id}</span>
          <span class="block text-sm text-ink-muted [overflow-wrap:anywhere]">{c.id}{oneTool ? '' : ` (${c.tool})`}{off ? `: ${off} of ${a.checks.length} differ` : ''}</span>
        </span>
      </summary>
      <div class="grid gap-4 px-4 pb-4">
        {c.aim && <p class="text-sm text-ink-muted">Aim: {c.aim}</p>}
        <p class="text-sm text-ink">The engine’s outcome: <strong>{a.outcome ?? '—'}</strong></p>
        {a.problems.length > 0 && <ul class="list-disc pl-5 text-sm text-bad">{a.problems.map((p) => <li key={p} class="[overflow-wrap:anywhere]">{p}</li>)}</ul>}
        {a.checks.length > 0 && <div class="overflow-x-auto">
          <table class="w-full text-sm">
            <caption class="sr-only">The case against the engine</caption>
            <thead><tr class="border-b border-ink/40 text-left text-ink-muted">
              <th scope="col" class="py-1 pr-3 font-medium">Reading</th>
              <th scope="col" class="py-1 pr-3 text-right font-medium">The case</th>
              <th scope="col" class="py-1 text-right font-medium">The engine</th>
            </tr></thead>
            <tbody>{a.checks.map((k, i) => <tr key={i} class="border-b border-line align-top">
              <th scope="row" class="py-1.5 pr-3 text-left font-normal text-ink [overflow-wrap:anywhere]">
                <span aria-hidden="true">{k.ok ? '✅ ' : '⚠️ '}</span><span class="sr-only">{k.ok ? 'agrees: ' : 'differs: '}</span>
                {k.id === 'outcome' || k.id === 'needs' ? k.words : k.id}
                {k.note && <span class="block text-ink-muted">{k.note}</span>}
              </th>
              <td class="py-1.5 pr-3 text-right tabular-nums [overflow-wrap:anywhere]">{show(k.expected)}</td>
              <td class="py-1.5 text-right tabular-nums [overflow-wrap:anywhere]">{show(k.got)}</td>
            </tr>)}</tbody>
          </table>
        </div>}
        {a.said.length > 0 && <div>
          <p class="text-sm font-medium text-ink">What the tool says</p>
          <ul class="mt-1 list-disc pl-5 text-sm text-ink-muted">{a.said.slice(0, 8).map((s, i) => <li key={i} class="[overflow-wrap:anywhere]">{s}</li>)}</ul>
        </div>}
        {a.readings.length > 0 && <details>
          <summary class="cursor-pointer text-sm font-medium text-ink">Every reading the engine gives ({a.readings.length})</summary>
          <dl class="mt-2 grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1 text-sm">
            {a.readings.map((r) => [<dt key={`${r.id}-t`} class="text-ink-muted [overflow-wrap:anywhere]">{r.id}</dt>, <dd key={`${r.id}-d`} class="text-right tabular-nums text-ink">{show(r.value)}</dd>])}
          </dl>
        </details>}
      </div>
    </details>
  </li>;
}
