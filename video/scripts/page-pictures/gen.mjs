// node gen.mjs jobs.json : each {out, prompt, refs?, model?, size?}; prints ms and bytes, appends to spend.log
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';
const jobs = JSON.parse(readFileSync(process.argv[2], 'utf8'));
await Promise.all(jobs.map(async (j) => {
  const model = j.model ?? 'gemini-3-pro-image', t = Date.now();
  const parts = [...(j.refs ?? []).map((r) => ({ inline_data: { mime_type: r.endsWith('png') ? 'image/png' : 'image/jpeg', data: readFileSync(r).toString('base64') } })), { text: j.prompt }];
  for (let k = 0; k < 3; k++) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ contents: [{ parts }], generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '16:9', imageSize: j.size ?? '2K' } } }) });
    const b = await r.json().catch(() => ({}));
    const im = b.candidates?.[0]?.content?.parts?.find((p) => p.inlineData || p.inline_data);
    if (!im) { console.log(j.out, r.status, JSON.stringify(b).slice(0, 300)); if (r.status === 429 || r.status >= 500) { await new Promise((z) => setTimeout(z, 8000)); continue; } return; }
    const d = im.inlineData ?? im.inline_data; writeFileSync(j.out, Buffer.from(d.data, 'base64'));
    appendFileSync('spend.log', `${new Date().toISOString()} image ${model} ${j.size ?? '2K'} ${j.out} 0.134\n`);
    console.log(j.out, Date.now() - t, 'ms', d.mimeType ?? d.mime_type); return;
  }
}));
