/**
 * The AdSense setting as the build reads it (ADS2): site/src/ads.json, or, for a check build, a test ID.
 *
 * `ADS_TEST=1` swaps in TEST_ADS, a publisher and ad unit no account owns, so a build can show what Rahul's real ID will
 * add (the ownership tag on every page, ads.txt, Google's script and the slot on guide pages, their own security
 * policy) before he has one: `npm run ads:test` builds that way into site/dist-ads and checks it. The live site never
 * takes it: on Cloudflare's build of `main` the swap stops the build, and the swap is never written to ads.json.
 */
export const TEST_ADS = Object.freeze({ publisher: 'pub-0000000000000000', slot: '0000000000' });

/** @param {{ publisher: string | null, slot: string | null }} file @param {Record<string, string | undefined>} env */
export function adsSetting(file, env = process.env) {
  if (env.ADS_TEST !== '1') return file;
  if (env.CF_PAGES_BRANCH === 'main') throw new Error('ADS_TEST=1 is for a check build: never the live site (site/ads-setting.mjs)');
  return TEST_ADS;
}
