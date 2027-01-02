/* The stand-in voice of the project report's film, one file a line, so the picture can be timed to the words.
   Only for the draft: the film's real voice is made from voiceover-report.txt. Run: node scripts/thread-voice.mjs [voice] [line ids] */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const [voice = 'Algieba', only] = process.argv.slice(2);
const lines = JSON.parse(readFileSync(new URL('../src/thread/script.json', import.meta.url), 'utf8')).filter((l) => !only || only.split(',').includes(l.id));
const dir = new URL('../public/audio/thread/', import.meta.url); mkdirSync(dir, { recursive: true });
const how = 'An Indian master tailor in his fifties telling a story across his cutting table: natural Indian English, warm, unhurried, quietly amused, a short rest at each full stop, never an advertisement.\n\nSay: ';
const one = async ({ id, say }) => {
  for (let go = 0; go < 6; go++) {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent', { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': 'signed-by-the-session' }, body: JSON.stringify({ contents: [{ parts: [{ text: how + say }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } } }), signal: AbortSignal.timeout(90000) }).catch((e) => ({ ok: false, status: e.message, text: async () => '' }));
    if (!r.ok) { const why = await r.text(), wait = +(/retry in ([\d.]+)s/i.exec(why)?.[1] ?? 3); console.log(id, r.status, 'waits', wait.toFixed(0), 's'); await new Promise((f) => setTimeout(f, wait * 1000 + 500)); continue; }
    const p = (await r.json()).candidates?.[0]?.content?.parts?.find((x) => x.inlineData); if (!p) continue;
    const rate = /rate=(\d+)/.exec(p.inlineData.mimeType)?.[1] ?? '24000', raw = new URL(`${id}.pcm`, dir), wav = new URL(`${id}.wav`, dir);
    writeFileSync(raw, Buffer.from(p.inlineData.data, 'base64'));
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 's16le', '-ar', rate, '-ac', '1', '-i', raw.pathname, '-af', 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse', '-ar', '48000', wav.pathname]);
    return [id, +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', wav.pathname]).toString().trim()];
  }
  return [id, null];
};
const out = []; for (let i = 0; i < lines.length; i += 4) out.push(...await Promise.all(lines.slice(i, i + 4).map(one)));
console.log(out.map(([i, d]) => `${i} ${d?.toFixed(2)}`).join('\n')); console.log('total', out.reduce((a, [, d]) => a + (d ?? 0), 0).toFixed(1));
