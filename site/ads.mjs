/**
 * ads.txt (ADS1, A6): one line at the site's root naming Rahul's AdSense account as the seller of its ads, written at the
 * end of each build from the setting in site/src/ads.json, and only once it holds his publisher ID: until then no
 * ads.txt is built, never a placeholder. The line is the form AdSense gives (answer 7532444): the ad system, the
 * publisher ID, DIRECT, and Google's certification ID.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { adsSetting } from './ads-setting.mjs';

export const adsTxt = (publisher) => (publisher ? `google.com, ${publisher}, DIRECT, f08c47fec0942fa0\n` : null);

export default function ads() {
  return {
    name: 'arthaganit-ads-txt',
    hooks: {
      'astro:build:done': async ({ dir }) => {
        const { publisher } = adsSetting(JSON.parse(await readFile(new URL('./src/ads.json', import.meta.url), 'utf8')));
        const line = adsTxt(publisher);
        if (line) await writeFile(new URL('ads.txt', dir), line);
      },
    },
  };
}
