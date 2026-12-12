# Mobile apps (Android & iOS) feasibility, and repo cost records & reuse

As of 12 December 2026. Marks: **[READ]** = read directly on the primary page/PDF in this session; **[SEARCH]** = secondary or search summary only; **[REPO]** = verified in this repository (`docs/BUDGETS.md`, `docs/TODO.md`, `engine/`, `worker/`, `site/`).

## (a) Turning the website into Android and iOS apps ("pursue only if the upkeep is light")

### Takeaway
**Do NOT build native Android/iOS or React Native/Flutter apps, and do NOT wrap the current site into Apple App Store yet.**
- **For iOS:** Apple **App Review Guideline 4.2 (Minimum Functionality)** explicitly rejects websites repackaged into a WebView without genuinely app-like native utility, and every iOS submission requires **Xcode 26+** on macOS + **$99/year** Apple Developer membership + Apple Privacy Manifests (`PrivacyInfo.xcprivacy`). Furthermore, iOS WebView/Safari `IndexedDB` and `localStorage` **are evicted by iOS under low storage** unless migrated to native SQLite (`@capacitor-community/sqlite`). That is **not** light upkeep.
- **For Android:** A **PWA + Trusted Web Activity (TWA)** (wrapping `https://arthaganit.com` via Google's Bubblewrap for the Play Store, **$25 one-time fee**) is the **only** truly light-upkeep path (~2–4 days setup, ~1–2 days/year for Google Play's mandatory annual `targetSdkVersion` bumps — **API 36 / Android 16 required from 31 Aug 2026**). Even TWA should wait until the web product has recurring mobile retention (e.g., monthly stock statements or daily cash tracking), because Play Store now requires **20-tester / 14-day closed testing** on personal developer accounts before publishing!

### Cited Findings & Comparison

1. **Platform & Store Requirements (Verified Primary Pages)**
   - **[READ]** **Google Play Target API Level:** Starting **August 31, 2026**, all new apps and app updates must target **Android 16 (API level 36) or higher**; existing apps below **Android 15 (API level 35)** lose visibility to new users on newer Android devices. — [Android Developers Target SDK Guide](https://developer.android.com/google/play/requirements/target-sdk).
   - **[READ]** **Google Play Registration & Testing Gate:** **$25 USD one-time fee**; personal developer accounts must complete mandatory app testing requirements and Play Console mobile app device verification before publishing (organization accounts require DUNS/business registration). — [Google Play Console Registration](https://support.google.com/googleplay/android-developer/answer/6112435?hl=en).
   - **[READ]** **Apple Developer Program Fee:** **$99 USD/year** annual membership (`$299/yr` Enterprise). — [Apple Developer Program](https://developer.apple.com/programs/).
   - **[READ]** **Apple Guideline 4.2 (Minimum Functionality):** *"Your app should include features, content, and UI that elevate it beyond a repackaged website. If your app is not particularly useful, unique, or 'app-like,' it doesn’t belong on the App Store."* — [Apple App Store Review Guidelines](https://developer.apple.com/app-store/review/guidelines/).
   - **[SEARCH]** **Apple Xcode SDK Mandate:** Submissions to App Store Connect must be compiled with **Xcode 26 or later** (`developer.apple.com/news/upcoming-requirements/`).
   - **[READ]** **Capacitor Local Storage & iOS Eviction:** Official Capacitor docs warn: *"Local Storage... must be considered transient, meaning your app needs to expect that the data will be lost eventually. This is because the OS will reclaim local storage from Web Views if a device is running low on space. The same can be said for IndexedDB at least on iOS."* Heavy or durable offline books require `@capacitor-community/sqlite` (native C/SQLite plugin) plus native `@capacitor/filesystem` (which requires Apple `PrivacyInfo.xcprivacy` declarations) and `@capacitor/share` (requiring Android `FileProvider` XML). — [Capacitor Storage Guide](https://capacitorjs.com/docs/guides/storage) & search links to Capacitor APIs.

2. **Four Mobile Architecture Options Compared**

| Option | Build Effort (AI + Rahul) | Ongoing Annual Upkeep | Store Approval Risk | Offline & Hardware Fit | Verdict for Light Upkeep |
|---|---|---|---|---|---|
| **1. Installable PWA (Web only)** | **S** (1–2 sessions: `manifest.webmanifest`, service worker cache of `site/dist` + offline IndexedDB queue) | **Near zero** (0 store releases, instant Cloudflare Pages deploys) | **Zero** (bypasses Play & App Store) | Works well on Android Chrome; iOS Safari lacks reliable background sync & evicts unpinned storage | **Best default now.** Costs almost nothing to maintain. |
| **2. Android TWA (Play Store) + iOS PWA** | **S–M** (2–3 sessions: Digital Asset Links `/.well-known/assetlinks.json`, Bubblewrap `.aab`, Play Store listing & 14-day test if personal account) | **Light** (~1–2 days/yr: bump `targetSdk` to API 36/37 each Aug, Play policy data-safety forms) | **Low** (Play allows verified TWAs when PWA meets Lighthouse installability & offline fallback) | Native Play Store discovery + home-screen icon; still runs Chrome engine | **Only store wrapper worth considering**, and only *after* a daily/monthly habit exists. |
| **3. Capacitor (Android + iOS native shells around `site/dist`)** | **M–L** (6–10 sessions: Capacitor plugins for SQLite, Camera, Filesystem, Share, Biometrics, `PrivacyInfo.xcprivacy`, Xcode signing, Play & App Store review) | **Medium–Heavy** (~6–12 days/yr: annual Xcode/iOS SDK + Android API 36 bumps, plugin breaking changes, Apple 4.2 rejections, native crash debugging) | **High on iOS** (Guideline 4.2 rejects thin WebView wrappers without clear native functionality) | True native SQLite (no iOS eviction), camera receipt scan, native WhatsApp file share | **Fails Rahul's "light upkeep" filter** unless bookkeeping becomes FinSight's primary product with recurring revenue. |
| **4. React Native / Expo or Flutter** | **XL** (25+ sessions: rewrite 46,606 lines of Preact/Astro UI in RN/Dart; only `engine/` TS shares in RN) | **Heavy** (2× UI surface, permanent dual codebases) | **Low** (fully native UI passes 4.2) | Best performance & offline DB | **Reject.** Destroys FinSight's solo-founder speed advantage. |

---

## (b) This repo's own cost records (`docs/BUDGETS.md`) and reusable assets

### Takeaway
FinSight already has an unusually clean, deterministic TypeScript codebase (**22,662 lines in `engine/`**, **30,936 lines in `tests/`**, **46,606 lines in `site/src/`**, **1,077 lines in `worker/src/`**) and **33 logged sessions** in `docs/BUDGETS.md` showing exact real-world AI build throughput. **About 60–70% of the calculation, validation, PDF/Excel/Word export, auth, and sync plumbing needed for a "Banker's-Eye Book Reader" already exists.** By contrast, a full GST/TDS bookkeeping module requires building an entirely new transactional core (journals, party sub-ledgers, inventory, invoicing, GST/TDS engines, server-side SQLite/Postgres + India backup residency) that **costs 5–7× more** to build and demands perpetual annual tax/GST maintenance.

### Cited Findings from the Repository (`[REPO]`)

1. **Empirical Session Cost & Velocity from `docs/BUDGETS.md` (33 rows, 29-11-2026 to 05-12-2026)**
   - **S rows (planned ~60 steps, 12 rows):** Actual mean **95.9 steps** (min 50, max 158; 1.60× planned), mean **0.43 working hours** (~26 min).
   - **M rows (planned ~120 steps, 10 rows):** Actual mean **128.7 steps** (min 60, max 170; 1.07× planned), mean **0.57 working hours** (~34 min).
   - **L rows (planned ~200 steps, 8 rows):** Actual mean **191.3 steps** (min 135, max 255; 0.96× planned), mean **0.84 working hours** (~50 min).
   - **Why sessions run over budget (`docs/BUDGETS.md` & `.claude/skills/lessons/scripts/session-cost.mjs`):**
     - `session-cost.mjs` prices tokens in fresh-input units (`cache_read = 0.1×`, `5m_write = 1.25×`, `1h_write = 2×`, `output = 5×`), and shows that **re-reading context across long sessions drives ~70–85% of token cost**; compacting at ~192k tokens costs ~2 min per compaction and 15k–30k re-read tokens (`docs/OWNER.md` line 39).
     - Major overruns in `docs/BUDGETS.md`: long site-check/proving runs (`CHK2`, `ANSWER2a`), reading large external/engine files repeatedly after compaction (`EST-G4`), and multi-agent research (`SIM1p`, `ANSWER2`).
     - Operational reference cost (`docs/OWNER.md` line 84): a full Opus 5.5 statement read costs **~₹10/call**, Sonnet **~₹5/call**, Haiku **< ₹1/call**; a report narrative draft on Opus low effort costs **~₹5/call**. Therefore, a typical **M-row coding session (~129 steps, 1–2 compactions, 170k avg context)** runs roughly **\$8–\$18 (₹700–₹1,550)** on Sonnet/Opus mix, and an **L-row (~191 steps, 3–4 compactions)** runs **\$15–\$35 (₹1,300–₹3,000)** in API token terms (or consumes significant Claude Max/Pro quota + ~0.5–1.0 hr of Rahul's active review/steering per row, plus his browser walk-through time).

2. **Exact Reuse Inventory in `Finance_tools`**

| Existing Asset (`[REPO]`) | Lines / Scope | Reusable for Bookkeeping / Book Reader? | Key Gap / Adaptation Needed |
|---|---|---|---|
| **Financial & Tax Engines** (`engine/report.ts`, `engine/dscr.ts`, `engine/cma.ts`, `engine/projections.ts`, `engine/tax.ts`, `engine/gst.ts`, `engine/ratios.ts`, `engine/schedule.ts`, `engine/lender.ts`) | ~22,662 lines total in `engine/` | **Yes — 100% reusable for reporting, ratios, tax, DSCR, CMA, working-capital & lender checks.** Already handles 2025 IT Act slabs, partner limits (s. 35(e)), 43B(h) awareness, proprietor drawings, `withoutGst()`. | No transactional ledger, no voucher/party/item tables, no inventory FIFO/weighted-average, no multi-rate GST line engine, no TDS section 393 deduction register. |
| **Double-Check & Footing Guards** (`engine/cast.ts`, `engine/prove/footing.ts`, `engine/report-check.ts`, `engine/cma-check.ts`) | Pure TS + `npm run prove` | **Yes — ideal foundation for Trial Balance / P&L / BS footing invariants.** | Needs extension to double-entry `Dr == Cr` and sub-ledger reconciliation (`AR/AP control == sum of party balances`). |
| **Excel/CSV & PDF Statement Readers** (`engine/read-sheet.ts`, `engine/read.ts`, `site/src/doc/xlsx-read.ts`, `worker/src/read.ts`) | ~1,800+ lines | **Yes — directly reads Tally/Zoho Excel/CSV exports and PDF financials into CMA heads**, with cell/page+line provenance and human tick confirmation. | Does not yet parse raw **bank statements** (debit/credit/narration/balance running check) or GST portal **GSTR-2B/GSTR-1 JSON**. |
| **PDF, Excel, Word Exporters** (`site/src/doc/pdf.ts`, `xlsx.ts`, `docx.ts`, `layout.ts`, `glance.ts`) | ~7,500+ lines | **Yes — zero-dependency browser-side PDF, XLSX, DOCX generation** with calm A4 styling (`INK1`) and `castToTotal`. | Needs invoice/voucher/ledger-statement templates (or Tally XML exporter). |
| **Auth, Sync & Payments** (`worker/src/account.ts`, `passkey.ts`, `pay.ts`, `engine/data/accounts.json`, `price.json`) | 1,077 lines in `worker/src/` | **Partially reusable.** Passkeys + sessions + Razorpay `/pay/order` & `/pay/done` work immediately. | **E2EE sealed blob sync cannot enforce server-side ledger/audit-trail invariants or multi-user CA access**; and D1 has no India backup pinning (see Note 2). |
| **Opportunity Cost Queue (`docs/TODO.md`, `docs/HANDOFF.md`)** | **28 open polish/fix rows + Paid Tier (`SUBS8–10`) + Homes 3D + SEO (`86 pages`) + ISCR** | **Critical strategic trade-off:** `SUBS8` (Razorpay revenue), `SEO2–4` (organic traffic), and `TWIN-AG` / `CONV2–3` / `PROVE1–4` are **already designed and waiting before launch**. | Diverting into full bookkeeping (18–25 L/M rows) delays monetising FinSight's core loan-prep tools by **3–6+ months**. |

## (c) Gaps
- Token dollar costs per session are estimated from `docs/BUDGETS.md` step counts and `session-cost.mjs` context/compaction formulas rather than exported Anthropic billing invoices (which are private to Rahul's account).
- Actual Play Store 20-tester review turnaround and Apple 4.2 review response for a FinSight TWA/Capacitor wrapper can only be known on submission.
