# ADS1: Google AdSense compliance, all of it (Rahul, 29-11-2026)

Rahul, 29-11-2026: "all google adsense compliance to be done". The findings and sources are in `docs/design-reviews/2026-10-21-rev1-site.md` ("AdSense: what the site lacks", A1 to A9, and the five tradeoffs); Rahul's word takes the five recommended ones (D-BIZ-35).

Build, each against the AdSense help page REV1 cites (rule 9: `npm run hosts` first; never a figure from WebFetch):
1. **The privacy page** (A3, C2): names Google and third-party vendors, their advertising cookies, and the opt-outs (Ads Settings, aboutads.info); the "We set no cookies" promise narrowed to the tools and documents, where no ad ever runs. The footer's "No cookies." reads the same way. Kept in `site/src/privacy.ts` with its test.
2. **Where ads may go** (A2, tradeoff 2): one slot per guide page, after its text and below the worked case; never on home, a tool, a document, a policy page or the 404. A site check fails a slot anywhere else.
3. **Consent in Europe** (A4, tradeoff 3): Google's own consent platform, switched on in the AdSense account (Rahul's), no code; the privacy page says so.
4. **ads.txt** (A6): `site/public/ads.txt`, one line, with Rahul's publisher ID (`pub-…`) once he has it; until then the row leaves it out rather than ship a placeholder.
5. **The AdSense code in `<head>`** (A1): only on pages allowed a slot, behind one setting, off until Rahul's account is approved.
6. **About page** (C6, tradeoff 5): who runs the site and why, short; in the footer.
7. **Robots and indexing** (A7): no `noindex` left on the live domain; the ads crawler not blocked.

Waiting on Rahul: the AdSense account, its publisher ID, and switching on Google's consent platform in it.
