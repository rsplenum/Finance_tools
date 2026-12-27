/** Renders the film with its sounds: `node scripts/render.mjs landscape vertical`. Any page error, warning or font failure stops it. */
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { renderMedia } from '@remotion/renderer';
import { browser, concurrency, HERE, onBrowserLog, openFilm, said, SHAPES } from './film.mjs';
import { makeSounds } from './generate-sfx.mjs';

const shapes = process.argv.slice(2);
if (!shapes.length || shapes.some((s) => !SHAPES[s])) throw new Error('say which: landscape, vertical or both');
const probe = (file) => JSON.parse(spawnSync('ffprobe', ['-v', 'error', '-count_packets', '-show_entries', 'stream=codec_type,width,height,r_frame_rate,nb_read_packets:format=size,duration', '-of', 'json', file], { encoding: 'utf8' }).stdout);
/* the voice's place is named once, in src/timing.ts */
const timing = readFileSync(`${HERE}src/timing.ts`, 'utf8'), [, name, from] = timing.match(/VOICE = \{ file: '([^']+)', from: (\d+)/), voice = `${HERE}public/${name}`;
makeSounds();
mkdirSync(`${HERE}out`, { recursive: true });
const film = await openFilm();
for (const shape of shapes) {
  const composition = await film.pick(shape), outputLocation = `${HERE}out/${SHAPES[shape].file}.mp4`, t = Date.now(), room = (composition.durationInFrames - from) / composition.fps;
  if (composition.props.voice !== existsSync(voice)) throw new Error(`the film and the folder disagree on ${name}`);
  if (composition.props.voice && Number(probe(voice).format.duration) > room) throw new Error(`${name} is longer than the ${room.toFixed(1)} s left for it`);
  let told = 0;
  await renderMedia({ composition, serveUrl: film.serveUrl, inputProps: film.inputProps, codec: 'h264', crf: 17, pixelFormat: 'yuv420p', colorSpace: 'bt709', imageFormat: 'png', x264Preset: 'medium', audioCodec: 'aac', audioBitrate: '256k', enforceAudioTrack: true, concurrency, outputLocation, onBrowserLog, logLevel: 'error', ...browser,
    onProgress: ({ progress }) => { if (progress >= told + 0.25) { told += 0.25; console.log(`${shape} ${Math.round(told * 100)}%`); } } });
  if (said.length) { rmSync(outputLocation, { force: true }); throw new Error(`the page reported ${said.length}:\n${[...new Set(said)].join('\n')}`); }
  const p = probe(outputLocation), v = p.streams.find((x) => x.codec_type === 'video');
  if (v.width !== composition.width || v.height !== composition.height || Number(v.nb_read_packets) !== composition.durationInFrames) throw new Error(`${outputLocation} is ${v.width}x${v.height}, ${v.nb_read_packets} frames`);
  const heard = spawnSync('ffmpeg', ['-i', outputLocation, '-map', '0:a', '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' }).stderr, loud = Number(heard.match(/max_volume: (-?[\d.]+)/)?.[1]), mean = Number(heard.match(/mean_volume: (-?[\d.]+)/)?.[1]);
  if (!(loud > -20 && loud < 0)) throw new Error(`the sound peaks at ${loud} dB: silent, or clipped`);
  console.log(`${SHAPES[shape].file}.mp4: ${v.width}x${v.height}, ${v.nb_read_packets} frames at ${v.r_frame_rate}, ${(p.format.size / 1e6).toFixed(1)} MB, sound mean ${mean} dB and peak ${loud} dB, ${composition.props.voice ? 'with the voice' : 'no voice file'}, no page error, ${Math.round((Date.now() - t) / 1000)} s`);
}
