/**
 * Google AdSense (ADS1, D-BIZ-35, by REV1's five tradeoffs, D-BIZ-16): its one setting and where an ad may go.
 *
 * The setting is `site/src/ads.json`: Rahul's publisher ID (`pub-` and 16 digits, from his AdSense account) and the ID of
 * the one ad unit the guide pages show (10 digits). Both null today, so nothing of Google's is built: no code, no ad, no
 * ads.txt (`site/ads.mjs`), never a placeholder. With the ID in, the build adds Google's ownership tag to every page
 * (a meta line that loads nothing), ads.txt at the root, and Google's script in the head of the guide pages alone, the
 * one kind of page allowed an ad (`<Base guide>`); with the unit's ID too, each guide page shows its one slot
 * (`AdSlot.astro`), after its text and below its worked case, away from any button (A2, A8). Home, every tool, the
 * papers, the policies, About, the site map and the 404 never carry Google's code: `scripts/ads-check.mjs` fails the
 * build's pages if any does, held by tests/ads.test.ts. Consent in Europe is Google's own message, switched on in the
 * AdSense account, no code here (A4); the privacy page says so.
 */
import ADS from './ads.json';
import { adsSetting } from '../ads-setting.mjs';

const PUB = /^pub-\d{16}$/, UNIT = /^\d{10}$/;
// ADS_TEST=1 swaps in a test ID for a check build (site/ads-setting.mjs, ADS2), never on the live site.
const setting = adsSetting(ADS as { publisher: string | null; slot: string | null });
if (setting.publisher !== null && !PUB.test(setting.publisher)) throw new Error(`site/src/ads.json: publisher "${setting.publisher}" is not pub- and 16 digits`);
if (setting.slot !== null && !UNIT.test(setting.slot)) throw new Error(`site/src/ads.json: slot "${setting.slot}" is not 10 digits`);

/** Rahul's publisher ID, or null until he has one. */
export const PUBLISHER = setting.publisher;
/** Whether the guide pages carry Google's code (and the privacy page says ads show). */
export const ADS_ON = PUBLISHER !== null;
/** The ID as Google's code writes it. */
export const CLIENT = PUBLISHER && `ca-${PUBLISHER}`;
/** The one ad unit, or null until Rahul makes it in his account. */
export const AD_UNIT = ADS_ON ? setting.slot : null;
/** Google's script, as AdSense gives it for a site. */
export const ADS_SRC = CLIENT && `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${CLIENT}`;
