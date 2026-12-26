/** Renders the film: `node scripts/render.mjs landscape vertical`. Any page error, warning or font failure stops it. */
import { mkdirSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { renderMedia } from '@remotion/renderer';
import { browser, concurrency, HERE, onBrowserLog, openFilm, said, SHAPES } from './film.mjs';
import { findVoice } from './voice.mjs';

const shapes = process.argv.slice(2);
if (!shapes.length || shapes.some((s) => !SHAPES[s])) throw new Error('say which: landscape, vertical or both');
const { voice, starts, how } = findVoice();
console.log(voice ? `voice: ${voice}, beats at ${JSON.stringify(starts)} s (${how})` : 'no voice file: silent cut');
mkdirSync(`${HERE}out`, { recursive: true });
const film = await openFilm({ voice, starts });
for (const shape of shapes) {
  const composition = await film.pick(shape), outputLocation = `${HERE}out/${SHAPES[shape].file}.mp4`, t = Date.now();
  let told = 0;
  await renderMedia({ composition, serveUrl: film.serveUrl, inputProps: film.inputProps, codec: 'h264', crf: 17, pixelFormat: 'yuv420p', colorSpace: 'bt709', imageFormat: 'png', x264Preset: 'medium', muted: !voice, concurrency, outputLocation, onBrowserLog, logLevel: 'error', ...browser,
    onProgress: ({ progress }) => { if (progress >= told + 0.25) { told += 0.25; console.log(`${shape} ${Math.round(told * 100)}%`); } } });
  if (said.length) { rmSync(outputLocation, { force: true }); throw new Error(`the page reported ${said.length}:\n${[...new Set(said)].join('\n')}`); }
  const p = JSON.parse(spawnSync('ffprobe', ['-v', 'error', '-count_packets', '-show_entries', 'stream=codec_name,width,height,r_frame_rate,nb_read_packets:format=size,duration', '-of', 'json', outputLocation], { encoding: 'utf8' }).stdout), v = p.streams.find((x) => x.width);
  if (v.width !== composition.width || v.height !== composition.height || Number(v.nb_read_packets) !== composition.durationInFrames) throw new Error(`${outputLocation} is ${v.width}x${v.height}, ${v.nb_read_packets} frames`);
  console.log(`${SHAPES[shape].file}.mp4: ${v.width}x${v.height}, ${v.nb_read_packets} frames at ${v.r_frame_rate}, ${(p.format.size / 1e6).toFixed(1)} MB, no page error, ${Math.round((Date.now() - t) / 1000)} s`);
}
