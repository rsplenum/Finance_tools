/**
 * Which films a page can play (HOME3), read at build time: a film shows where its files are in site/public/film (its .mp4
 * and its still, .webp or .jpg, at least; a phone's copy, -small.mp4, and a .webm when there is one) and its words for a screen reader in site/src/films/<id>.json
 * (the DSCR's in site/src/home/film.json); where they are not, home shows the sample page in its place. The films are made
 * by their own rows (HERO1, FILM1 to FILM4), so a film that lands later shows with no change here. `dscr-bridge` is the
 * DSCR page's, made in the dot language (video/src/dots/films/dscr.ts); `dscr`, the first one, is kept beside it. `one-thread`
 * is the project report's (video/src/thread). A film with a tall copy (-tall.mp4, its own still, and `tall` in its words) plays
 * that one on a phone, where a wide film is too small to read.
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import dscrWords from './film.json';

export type FilmId = 'hero' | 'dscr' | 'dscr-bridge' | 'one-thread' | 'report' | 'estimate' | 'cma';
export interface FilmWords { seconds: number; /** The file has sound, so the player is not muted. */ sound?: boolean; width: number; height: number; /** The size of its tall copy, for a phone. */ tall?: { width: number; height: number }; lines: { at?: number; text: string; sub?: string }[] }
export interface FilmFiles { id: FilmId | `${FilmId}-tall`; sound: boolean; mp4: string; small?: string; webm?: string; poster: string; width: number; height: number; lines: string[]; /** The same film in 9:16. */ tall?: FilmFiles }

const WORDS = import.meta.glob('../films/*.json', { eager: true, import: 'default' }) as Record<string, FilmWords>;
const wordsOf = (id: FilmId): FilmWords | undefined => (id === 'dscr' ? (dscrWords as FilmWords) : WORDS[`../films/${id}.json`]);

/** site/public, from the repo's root (the tests) or from site/ (the build). */
const publicDir = () => [join(process.cwd(), 'public'), join(process.cwd(), 'site', 'public')].find((d) => existsSync(join(d, 'film'))) ?? join(process.cwd(), 'public');

/** The film's files and words, or undefined while any is missing. `dir` is site/public (for tests). */
export function filmFor(id: FilmId, dir = publicDir(), words = wordsOf(id)): FilmFiles | undefined {
  const has = (ext: string, of = id as string) => existsSync(join(dir, 'film', `${of}.${ext}`)), stillOf = (of: string) => ['webp', 'jpg'].find((e) => has(e, of));
  const still = stillOf(id), small = existsSync(join(dir, 'film', `${id}-small.mp4`));
  if (!has('mp4') || !still || !words?.lines?.length) return undefined;
  const lines = words.lines.map((l) => (l.sub ? `${l.text} ${l.sub}` : l.text)), sound = !!words.sound, up = `${id}-tall` as const, upStill = stillOf(up);
  return {
    id, sound, mp4: `/film/${id}.mp4`, small: small ? `/film/${id}-small.mp4` : undefined, webm: has('webm') ? `/film/${id}.webm` : undefined, poster: `/film/${id}.${still}`,
    width: words.width || 1080, height: words.height || 1350,
    lines,
    tall: words.tall && has('mp4', up) && upStill ? { id: up, sound, mp4: `/film/${up}.mp4`, poster: `/film/${up}.${upStill}`, ...words.tall, lines } : undefined,
  };
}
