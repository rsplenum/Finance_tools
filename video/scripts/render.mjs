/**
 * Renders the film with its sounds: `node scripts/render.mjs landscape vertical`; add `--sound` to
 * keep the pictures already in out/ and lay the sound again. Any page error, warning or font failure
 * stops it. The sound is then brought to the loudness of the feeds it is made for, and the
 * finished file is read back: its size, its frames, its loudness, and every frame that differs from both its neighbours.
 * It is drawn twice, so a panel the browser left out is found and mended (scripts/mend.mjs).
 */
import { existsSync, mkdirSync, renameSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { renderMedia, renderStill } from '@remotion/renderer';
import { analyze } from './analyze-audio.mjs';
import { browser, concurrency, HERE, onBrowserLog, openFilm, said, SHAPES } from './film.mjs';
import { makeSounds } from './generate-sfx.mjs';
import { mend } from './mend.mjs';
import { oddFrames } from './odd-frames.mjs';

/** Integrated loudness and true peak: what YouTube, Reels and Shorts play at without turning it down. */
const LOUD = -14, PEAK = -1.5;
const shapes = process.argv.slice(2).filter((a) => a !== '--sound'), soundOnly = process.argv.includes('--sound');
if (!shapes.length || shapes.some((s) => !SHAPES[s])) throw new Error('say which: landscape, vertical or both');
const ff = (cmd, args) => { const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 28 }); if (r.status !== 0) throw new Error(`${cmd}: ${r.stderr.slice(-400)}`); return r; };
const probe = (file) => JSON.parse(ff('ffprobe', ['-v', 'error', '-count_packets', '-show_entries', 'stream=codec_type,width,height,r_frame_rate,nb_read_packets:format=size,duration', '-of', 'json', file]).stdout);
const heard = (file) => { const log = ff('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-map', '0:a', '-af', 'ebur128=peak=true', '-f', 'null', '-']).stderr.split('Summary:')[1], n = (re) => Number(log.match(re)?.[1]); return { loud: n(/I:\s+(-?[\d.]+) LUFS/), peak: n(/Peak:\s+(-?[\d.]+) dBFS/) }; };

await analyze({});
makeSounds();
mkdirSync(`${HERE}out`, { recursive: true });
const film = await openFilm();
for (const shape of shapes) {
  const composition = await film.pick(shape), done = `${HERE}out/${SHAPES[shape].file}.mp4`, raw = `${HERE}out/${SHAPES[shape].file}.raw.mp4`, t = Date.now(), { voice, music } = composition.props;
  let told = 0;
  const draw = (more) => renderMedia({ composition, serveUrl: film.serveUrl, inputProps: film.inputProps, codec: 'h264', crf: 22, pixelFormat: 'yuv420p', colorSpace: 'bt709', imageFormat: 'png', x264Preset: 'medium', audioCodec: 'aac', audioBitrate: '320k', concurrency, onBrowserLog, logLevel: 'error', ...browser, ...more });
  if (soundOnly && !existsSync(done)) throw new Error(`${done} is not there: render the picture first`);
  if (soundOnly) await draw({ codec: 'wav', audioCodec: 'pcm-16', audioBitrate: null, crf: undefined, pixelFormat: undefined, x264Preset: undefined, colorSpace: undefined, outputLocation: `${raw}.wav` });
  else await draw({ enforceAudioTrack: true, outputLocation: raw,
    onProgress: ({ progress }) => { if (progress >= told + 0.25) { told += 0.25; console.log(`${shape} ${Math.round(told * 100)}%`); } } });
  if (said.length) throw new Error(`the page reported ${said.length}:\n${[...new Set(said)].join('\n')}`);
  const sound = soundOnly ? `${raw}.wav` : raw, before = heard(sound), gain = voice ? LOUD - before.loud : 0;
  ff('ffmpeg', ['-v', 'error', '-y', '-i', soundOnly ? done : raw, '-i', sound, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', `volume=${gain.toFixed(2)}dB,aresample=192000,alimiter=limit=${(10 ** (PEAK / 20)).toFixed(4)}:attack=4:release=60:level=false,aresample=48000`, '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', `${done}.new.mp4`]);
  renameSync(`${done}.new.mp4`, done); rmSync(sound);
  const second = `${HERE}out/${SHAPES[shape].file}.second.mp4`;
  if (soundOnly && existsSync(second)) console.log(`${shape}: using the second drawing a stopped run left`);
  else { told = 0; console.log(`${shape}: drawing it a second time`); await draw({ muted: true, outputLocation: `${second}.part.mp4` }); renameSync(`${second}.part.mp4`, second); }
  await mend({ file: done, second, total: composition.durationInFrames, draw: (more) => draw({ muted: true, ...more }), still: (frame, output) => renderStill({ composition, serveUrl: film.serveUrl, inputProps: film.inputProps, frame, output, overwrite: true, onBrowserLog, logLevel: 'error', ...browser }) });
  if (said.length) throw new Error(`the page reported ${said.length}:\n${[...new Set(said)].join('\n')}`);
  rmSync(second);
  const p = probe(done), v = p.streams.find((x) => x.codec_type === 'video'), after = heard(done), odd = await oddFrames(done);
  if (v.width !== composition.width || v.height !== composition.height || Number(v.nb_read_packets) !== composition.durationInFrames) throw new Error(`${done} is ${v.width}x${v.height}, ${v.nb_read_packets} frames`);
  if (!(after.peak < -0.3 && after.loud > -40)) throw new Error(`the sound is ${after.loud} LUFS and peaks at ${after.peak} dB: silent, or clipped`);
  console.log(`${SHAPES[shape].file}.mp4: ${v.width}x${v.height}, ${v.nb_read_packets} frames at ${v.r_frame_rate}, ${Number(p.format.duration).toFixed(1)} s, ${(p.format.size / 1e6).toFixed(1)} MB, ${after.loud} LUFS, peak ${after.peak} dB, ${voice ? 'voice' : 'NO VOICE'}, ${music ? 'music' : 'NO MUSIC'}, ${Math.round((Date.now() - t) / 1000)} s; frames to look at: ${odd.length ? odd.join(' ') : 'none'}`);
}
