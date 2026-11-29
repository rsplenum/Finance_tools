# ADS1: Google AdSense compliance, all of it (Rahul, 29-11-2026)

Rahul, 29-11-2026: "all google adsense compliance to be done". The findings and sources are in `docs/design-reviews/2026-10-21-rev1-site.md` ("AdSense: what the site lacks", A1 to A9, and the five tradeoffs); Rahul's word takes the five recommended ones (D-BIZ-35).

Build, each against the AdSense help page REV1 cites (rule 9: `npm run hosts` first; never a figure from WebFetch):
1. **The privacy page** (A3, C2): names Google and third-party vendors, their advertising cookies, and the opt-outs (Ads Settings, aboutads.info); the "We set no cookies" promise narrowed to the tools and documents, where no ad ever runs. The footer's "No cookies." reads the same way. Kept in `site/src/privacy.ts` with its test.
2. **Where ads may go** (A2, tradeoff 2): one slot per guide page, after its text and below the worked case; never on home, a tool, a document, a policy page or the 404. A site check fails a slot anywhere else.
3. **Consent in Europe** (A4, tradeoff 3): Google's own consent platform, switched on in the AdSense account (Rahul's), no code; the privacy page says so.
4. **ads.txt** (A6): `site/public/ads.txt`, one line, with Rahul's publisher ID (`pub-…`) once he has it; until then the row leaves it out rather than ship a placeholder.
5. **The AdSense code in `<head>`** (A1): only on pages allowed a slot, behind one setting, off until Rahul's account is approved.
6. **About page** (C6, tradeoff 5): who runs the site and why, short; in the footer.
7. **Robots and indexing** (A7): no `noindex` left on the live domain; the ads crawler not blocked. *Moved to LEGAL2 (Rahul, 29-11-2026, D-BIZ-36): noindex stays until then.*

Waiting on Rahul: the AdSense account, its publisher ID, and switching on Google's consent platform in it.

## Done (29-11-2026, branch `ads1-adsense`, D-TECH-124)

1. Privacy: a section "Google’s ads, on our guide pages only" (vendors, advertising cookies, Ads Settings, aboutads.info, consent in Europe, what Google tells us); "We set no cookies of our own"; the footer's "The tools set no cookies."; the officer answers within 30 days (D-BIZ-35). Present or future tense by the setting.
2. Where ads go: `<Base guide>` marks a guide page; `AdSlot.astro` is its one slot; `scripts/ads-check.mjs` fails any other place. No slot is placed: no guide page exists until SEO2.
3. Consent in Europe: Rahul's switch in AdSense; the privacy page says so.
4. ads.txt: built from the setting once it holds the ID; none today.
5. The code in `<head>`: guide pages only, once the ID is set.
6. About: `/about/`, in every footer and the site map.
7. Indexing: left as it is, noindex on every address (Rahul, 29-11-2026, D-BIZ-36). Lifting it on arthaganit.com and www, with pages.dev and the previews kept noindex by host rules in `site/public/_headers` (`https://:project.pages.dev/*`, `https://:version.:project.pages.dev/*`), is LEGAL2's step; AdSense's review needs it lifted.

## For Rahul

- When your AdSense account gives you a publisher ID (`pub-` and 16 digits), a session puts it in `site/src/ads.json`; the site then carries the ownership tag and ads.txt for Google's review. Once approved, make one display ad unit and give its 10-digit ID for `slot`.
- In AdSense: switch on Google's consent message for Europe, the UK and Switzerland (Privacy & messaging), and leave Auto ads off: the guide pages carry one placed slot each.
- Apply once SEO2 to SEO4's guide pages are live (REV1's tradeoff 4): AdSense refuses a site with no pages of content to carry ads.
