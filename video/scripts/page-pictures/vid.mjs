// node vid.mjs jobs.json : each {out, prompt, refs, dur, res}; saves mp4, appends to spend.log
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';
const jobs = JSON.parse(readFileSync(process.argv[2], 'utf8')), RATE = { '360p': 0.023, '720p': 0.07, '1080p': 0.104 };
await Promise.all(jobs.map(async (j) => {
  const t = Date.now(), res = j.res ?? '720p';
  const input = [...(j.refs ?? []).map((r) => ({ type: 'image', mime_type: 'image/jpeg', data: readFileSync(r).toString('base64') })), { type: 'text', text: j.prompt }];
  for (let k = 0; k < 3; k++) {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ model: j.model ?? 'gemini-omni-1.2-flash', input, response_format: { type: 'video', aspect_ratio: '16:9', duration: `${j.dur}s`, resolution: res } }) });
    const b = await r.json().catch(() => ({})); let v;
    for (const s of b.steps ?? []) for (const c of s.content ?? []) if (c.type === 'video') v = c;
    if (!v?.data) { console.log(j.out, r.status, JSON.stringify(b, (q, x) => (typeof x === 'string' && x.length > 400 ? x.slice(0, 300) : x)).slice(0, 700)); if (r.status === 429 || r.status >= 500) { await new Promise((z) => setTimeout(z, 10000)); continue; } return; }
    writeFileSync(j.out, Buffer.from(v.data, 'base64')); appendFileSync('spend.log', `${new Date().toISOString()} video ${res} ${j.dur}s ${j.out} ${(RATE[res] * j.dur).toFixed(3)}\n`);
    console.log(j.out, Date.now() - t, 'ms'); return;
  }
}));
