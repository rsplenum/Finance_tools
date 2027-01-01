/**
 * "The blank page": the shot list. Times are seconds on the film's own clock, cut to the voice; `src` is a picture or a moving shot in public/page/.
 * Words are the script's own, set by us: nothing readable is ever asked of the picture maker. `from` and `rate` say where a moving shot starts and how fast it runs; `right` slides the picture along to leave room for words.
 */
export type Word = { t: number; to?: number; s: string; x: number; y: number; size: number; tone?: string; centre?: boolean };
export type Shot = { at: number; src: string; from?: number; rate?: number; right?: number; zoom?: [number, number]; focus?: [number, number]; grade?: number; words?: Word[]; paper?: [number, number, number]; tiles?: boolean };
export const END = 64.93;
const part = (t: number, to: number, s: string): Word => ({ t, to, s, x: 70, y: 590, size: 118 });
export const SHOTS: Shot[] = [
  { at: 0, src: 'k01.jpg', zoom: [1.06, 1], focus: [25, 60], words: [{ t: 0.71, s: 'Artha', x: 800, y: 300, size: 190 }, { t: 1.16, s: 'Ganit', x: 800, y: 470, size: 190 }] },
  { at: 2.3, src: 'va1.mp4', from: 0.75, rate: 1.27 },
  { at: 5.62, src: 'k03.jpg', zoom: [1, 1.12], focus: [55, 70] },
  { at: 9.35, src: 'vk04.mp4', right: 250, grade: 1.3, words: [part(9.82, 10.5, 'Cash flow'), part(10.55, 11.1, 'Ratios'), part(11.14, 11.88, 'Projections'), part(11.92, 13.15, 'CMA forms'), part(13.19, 14.06, 'Schedules'), part(14.1, 15.2, 'Eligibility'), part(15.27, 16.35, 'Estimates')] },
  { at: 16.3, src: 'k05b.jpg', zoom: [1, 1.05], focus: [60, 60], words: [{ t: 17.0, to: 18.25, s: 'A few minutes', x: 60, y: 24, size: 88 }, { t: 18.32, s: 'A few simple questions', x: 60, y: 24, size: 88 }] },
  { at: 20.5, src: 'k06.jpg', zoom: [1, 1.05], focus: [60, 70], words: [{ t: 21.3, s: 'An EMI schedule', x: 60, y: 30, size: 104 }] },
  { at: 22.54, src: 'k07.jpg', zoom: [1.12, 1], focus: [50, 45], words: [{ t: 25.7, s: 'Bank benchmarks', x: 800, y: 730, size: 128, centre: true }] },
  { at: 26.83, src: 'k08.jpg', zoom: [1, 1.1], focus: [45, 55] },
  { at: 31.02, src: 'k09.jpg', zoom: [1.02, 1.16], focus: [50, 45], words: [{ t: 31.7, s: 'Queries', x: 70, y: 300, size: 128 }] },
  { at: 35.2, src: 'k10.jpg', zoom: [1, 1.08], focus: [50, 40] },
  { at: 36.75, src: 'vk11.mp4', from: 0.1, rate: 1.1, grade: 1.1, words: [{ t: 37.6, s: 'Loan', x: 1230, y: 60, size: 104 }, { t: 38.05, s: 'Costs', x: 1230, y: 160, size: 104 }, { t: 38.65, s: 'Timelines', x: 1110, y: 720, size: 104 }] },
  { at: 40.2, src: 'k12.jpg', zoom: [1, 1.05], focus: [40, 60] },
  { at: 41.75, src: 'va3.mp4', from: 0, rate: 1.4 },
  { at: 42.8, src: 'k13.jpg', zoom: [1.12, 1.06], focus: [50, 50] },
  { at: 47.6, src: 'k14.jpg', zoom: [1.06, 1], focus: [50, 60], tiles: true, words: [{ t: 48.9, s: 'live formulas', x: 920, y: 750, size: 104 }] },
  { at: 50.02, src: 'k15.jpg', words: [{ t: 50.36, s: 'Variance: zero', x: 800, y: 60, size: 150, centre: true }] },
  { at: 51.78, src: 'k16.jpg', zoom: [1.13, 1.19], focus: [50, 52], paper: [52.1, 53.37, 54.93], words: [{ t: 52.1, s: 'PDF', x: 290, y: 10, size: 104, centre: true }, { t: 53.37, s: 'Excel', x: 800, y: 70, size: 112, centre: true }, { t: 54.93, s: 'Word', x: 1335, y: 75, size: 128, centre: true }, { t: 56.1, s: 'Your letterhead', x: 1335, y: 195, size: 46, centre: true }] },
  { at: 56.6, src: 'k17.jpg', zoom: [1, 1.06], focus: [40, 60], words: [{ t: 56.95, s: 'No sign-up', x: 800, y: 50, size: 140 }] },
  { at: 57.75, src: 'k18.jpg', zoom: [1, 1.1], focus: [55, 65], words: [{ t: 59.3, s: 'Save your work', x: 800, y: 50, size: 112 }] },
  { at: 60.29, src: 'k19c.jpg', right: 330, zoom: [1, 1.03], focus: [60, 60], words: [{ t: 61.36, s: 'arthaganit.com', x: 60, y: 330, size: 112 }] },
];
