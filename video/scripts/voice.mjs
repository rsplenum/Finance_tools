/** Finds the voice, if there is one, and the second at which each beat of it starts. */
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { HERE } from './film.mjs';
import { BEATS, checkStarts, FPS, SILENT_STARTS, TOTAL, VOICE_STARTS } from '../src/timing.ts';

/** How far, in seconds, a beat of the voice may fall from its place in the silent cut and still be looked for. */
const REACH = 5;

export const findVoice = () => {
  const voice = ['voiceover.mp3', 'voiceover.wav'].find((n) => existsSync(`${HERE}public/${n}`));
  if (!voice) return { voice: null, starts: [...SILENT_STARTS] };
  const run = spawnSync('ffmpeg', ['-hide_banner', '-i', `${HERE}public/${voice}`, '-af', 'silencedetect=n=-38dB:d=0.25', '-f', 'null', '-'], { encoding: 'utf8' });
  if (run.status !== 0) throw new Error(`ffmpeg could not read ${voice}: ${run.stderr.slice(-300)}`);
  const [, h, m, s] = /Duration: (\d+):(\d+):([\d.]+)/.exec(run.stderr) ?? [], length = Number(h) * 3600 + Number(m) * 60 + Number(s);
  if (!(length <= TOTAL / FPS + 0.05)) throw new Error(`${voice} runs ${length} s; the film is ${TOTAL / FPS} s. Shorten the voice (Sarvam's pace setting, or the pauses)`);
  if (VOICE_STARTS) return { voice, starts: VOICE_STARTS, length, how: 'VOICE_STARTS in src/timing.ts' };
  const pauses = [...run.stderr.matchAll(/silence_end: ([\d.]+) \| silence_duration: ([\d.]+)/g)].map((x) => ({ end: Number(x[1]), long: Number(x[2]) }));
  const starts = [0];
  for (const at of SILENT_STARTS.slice(1)) {
    const near = pauses.filter((p) => Math.abs(p.end - at) <= REACH && p.end > starts.at(-1) + 2 && p.end < length - 0.5).sort((a, b) => b.long - a.long)[0];
    if (!near) throw new Error(`no pause found in ${voice} within ${REACH} s of the "${BEATS[starts.length].id}" beat (${at} s). Set VOICE_STARTS in src/timing.ts by hand`);
    starts.push(Math.round((near.end - 0.1) * 100) / 100);
  }
  const wrong = checkStarts(starts);
  if (wrong) throw new Error(`${wrong} (found ${JSON.stringify(starts)}). Set VOICE_STARTS in src/timing.ts by hand`);
  return { voice, starts, length, how: 'the longest pause near each beat' };
};
