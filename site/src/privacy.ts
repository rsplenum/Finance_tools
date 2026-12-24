/**
 * The privacy page's words (PRIV1, D-BIZ-07), in plain text for policy.ts. Each section names in `src` the code that
 * makes it true, and tests/privacy.test.ts holds each fact it states against that code: a change to what is kept, sent
 * or stored fails the test until these words change with it. The DPDP Act 2023 and its 2025 Rules ask for the notice,
 * consent, rights and grievance parts; a fact only the owner can give is a gap, never a guess.
 */
import type { Section } from './policy';
import PRICE from '../../engine/data/price.json';
import { FREE_SAID, PAID_FILES } from './prices';
import ACCOUNTS from '../../engine/data/accounts.json';

/** The Worker's own numbers (worker/src/events.ts KEEP_DAYS, worker/src/caps.ts CAP_DAYS), copied here as the site does
 * not load the Worker's code; the test fails when they part. */
export const KEEP_DAYS = 400;
export const CAP_DAYS = 2;

/** The day these words last changed. */
export const PRIVACY_DATE = '20-12-2026';

/**
 * What a draft of the report's words would send (engine/narrative.ts, NarrativeInput), in words. No page offers the
 * draft yet (site/src/report/Words.tsx is imported nowhere), so the page does not say it; tests/privacy.test.ts fails
 * once a page imports it and these words are not on the page (COPY6).
 */
export const DRAFT_SENDS = 'the business’s name, address, activity, constitution, scheme and products, whether it is a new unit or a new line, the loan’s uses and sources, and your notes';

export interface PolicySection extends Section { src: string[] }

/** The days the grievance officer takes to answer (Rahul, 29-11-2026, D-BIZ-35; Rule 14(3) of the 2025 Rules allows 90 at most). */
export const ANSWER_DAYS = 30;

/** `ads`: whether the guide pages carry Google's ads (ADS_ON in ads.ts, Rahul's publisher ID set); `accounts`: whether accounts are open on this site (engine/data/accounts.json, SUBS7). */
export const privacySections = (counting: boolean, ads = false, accounts = ACCOUNTS.live): PolicySection[] => [
  { h: 'What you type', src: ['site/src/events.ts', 'site/src/download.ts', 'site/src/fields.tsx', 'site/src/ids.ts'], p: [
    'The figures, names and other details you type into a tool are worked out in your browser. They are not sent to us, and we cannot see them. Only if you create an account do your clients leave your device, and then encrypted so that we still cannot read them (below).',
    'Downloads (PDF, Excel and Word) are made in your browser too. Your answers stay on your device. Every tool saves them in your browser, so you can come back to them, until you press Reset.',
    'No tool asks for a PAN, GSTIN, Udyam or Aadhaar number. A box refuses one, no document prints one, and one kept from before is removed when your answers are opened.',
  ] },
  { h: 'What we count', src: ['worker/src/event-shape.ts', 'worker/src/events.ts', 'worker/migrations/0001_events.sql', 'worker/wrangler.jsonc'], p: [
    'To make the tools better, we count which steps are used:',
    ['the page, and where the visit came from (our own pages, a search or elsewhere)', 'which field changed, by its name, never what is in it', 'parts opened, buttons tapped, whether a result was ready, a download’s format and an error shown', 'for a paid document, whether its free preview was opened and its files downloaded, noting only which tool it was', 'the time since the page opened, and the screen size as phone, tablet or desktop'],
    `A random tag ties one page view’s steps together. Your browser forgets it when you close the tab, and it is tied to nothing that names you. We set no cookies of our own, use no outside analytics and never record your screen. The counts are kept for ${KEEP_DAYS} days, then deleted.`,
    'A browser that sends Do Not Track or Global Privacy Control is left out of these counts. Orders for paid documents are still recorded, for every browser (Payments, below).',
    'To stop floods, your internet address is counted for one minute, then forgotten; it is never stored with the counts.',
    counting ? 'This counting is on.' : 'This counting is not switched on yet; this page will say when it is.',
  ] },
  { h: 'AI reading', src: ['site/src/cma/Read.tsx', 'site/src/projections/Projections.tsx', 'site/src/doc/xlsx-read.ts', 'engine/read-sheet.ts', 'worker/src/ai.ts', 'worker/src/read.ts', 'site/src/account/plan.ts', 'worker/src/caps.ts'], p: [
    'On the CMA and projections pages you may choose to have an AI find the figures in an audited statement’s PDF instead of typing them. Only then does the statement’s text leave your device: it goes to our server and on to the US company whose AI reads it, Google (Gemini) or Anthropic (Claude), so it is handled outside India. The AI says where each figure is printed; your browser copies the figures, and none counts until you tick it. A statement read from an Excel or CSV file is read in your browser alone, with no AI: nothing of it leaves your device.',
    `We do not keep or log what is sent. That company handles it under its own terms; we use Google only on its paid terms, under which it does not use what is sent to improve its products. To limit how many reads a day, your internet address is counted for ${CAP_DAYS} days, then forgotten. Signed in to an account, a read also carries your device’s session, so a plan counts it against its reads: a number, never what was read. If you would rather nothing left your device, type the figures yourself.`,
  ] },
  { h: 'Hosting and your browser', src: ['worker/wrangler.jsonc', 'site/src/theme.ts', 'site/src/report/Report.tsx', 'site/src/estimate/Drawn.tsx', 'site/src/fields.tsx', 'site/src/clients/store.ts', 'site/src/clients/ForClient.tsx', 'site/src/record.ts', 'site/src/worked/Stack.tsx'], p: [
    'Cloudflare hosts this site and our server, and can hold the counts outside India. Like any host, it receives your internet address and browser details when a page loads. Its own privacy policy covers them. Our server’s error notes say only what kind of failure it was. We do not use Cloudflare Web Analytics; if we switch it on (it counts page views without cookies), this page will say so.',
    'Kept in your browser, on your device:',
    [
      'Three choices: light or dark, a tool’s Simple or Expert view, and the estimate’s plan in colour or plain. It notes too that you have seen the project report’s pages gather into a pile, so they do not do it again.',
      'Your answers: every tool’s, on your device until you press Reset, and on the project report the step you were on.',
      'For each document you download, from any tool, it also keeps the document’s number and, for each version, its date and a short fingerprint of the answers it was made from: never the answers themselves, and the business’s name only as a fingerprint. The same document again gives the same version, and a changed answer makes a new one. These stay after Reset, so the next document keeps its number.',
      'The clients you keep under Your clients stay on your device too, each with its name, who runs it, its trade, its place and its books; with each, what you type for it in each tool, and for each document you download for it, a version: the answers it was made from and what the document said, so you can open it again or compare two; and the latest clean PDF of each of its projects, so all its documents go out in one zip.',
      'Your firm’s branding, its name, address line, colour and logo, is kept on your device too, for the top of every document. So is the cover you choose for a loan eligibility report, with the name, address, bank and preparer typed on it. They stay until you delete them; which client and which of its work a tool is on is kept for this tab only. Nothing of a client is sent to us.',
      'Once you pay for a document, it also keeps the pass that opens its files, and with a plan, which plan your account holds and its last day (below). Uploaded documents and results are never kept.',
    ],
  ] },
  { h: 'Google’s ads', src: ['site/src/ads.ts', 'site/src/ads.json', 'site/src/AdSlot.astro', 'site/src/Base.astro', 'scripts/ads-check.mjs'], p: [
    ads
      ? 'Our guide pages, which explain a term or a method with a worked case, carry one ad from Google AdSense, after their text. The tools, their documents, the home page and these policies carry no ads.'
      : 'No page carries ads yet. When our guide pages do (pages that explain a term or a method with a worked case), each will carry one ad from Google AdSense, after its text, and this page will say so. The tools, their documents, the home page and these policies will never carry ads.',
    'Third-party vendors, Google among them, use cookies to show ads based on your earlier visits to this site or to other sites. Google’s advertising cookies let it and its partners show you ads based on your visits here and elsewhere on the internet. These cookies are theirs, not ours, and only the guide pages load them.',
    'You can turn off personalised ads from Google in its [Ads Settings](https://adssettings.google.com/), and from many other ad companies at [aboutads.info](https://www.aboutads.info/choices/). You will still see ads, but not ones based on your visits.',
    'If you visit from the European Economic Area, the United Kingdom or Switzerland, Google’s own consent message asks before any ad that uses your visits. We switch it on in our AdSense account; this site adds no code of its own for it.',
    'From the ads, Google tells us only totals, such as how many were seen, never who saw them.',
  ] },
  { h: 'Accounts', id: 'accounts', src: ['site/src/account/seal.ts', 'site/src/account/sync.ts', 'site/src/account/account.ts', 'site/src/account/local.ts', 'worker/src/account.ts', 'worker/migrations-accounts/0001_accounts.sql', 'worker/migrations-accounts/0002_safety.sql', 'worker/migrations-accounts/0003_logs.sql', 'worker/src/log-seal.ts', 'engine/data/accounts.json'], p: [
    ...(accounts ? [] : ['Accounts are being tried and are not open on this site yet. This is what they will keep when they open.']),
    'An account is yours to choose: without one, nothing on this page changes. It keeps Your clients synced on your phone, your laptop and any device you sign in on. You make it with a passkey, your device’s own lock (your face, finger or screen PIN). We ask no email, name, phone or password.',
    'Your clients, their projects and documents, the latest PDF of each project and your firm’s branding are encrypted in your browser before they leave it, with a key made on your device. We keep them encrypted and cannot read them; we cannot even tell one from another by its name. The key reaches another of your devices only encrypted too: by your passkey, or by your recovery code, which we never see. Lose both and no one, not us either, can open what we hold.',
    'To sign you in we keep, for each passkey, its public key and the kind of device it was made on; for each device signed in, its kind in a few words (“Safari on Mac”) and when it was first and last used; and, for the device’s session and for your recovery code, only a fingerprint that cannot be turned back into either.',
    `We also keep a short log line for each thing done to the account (made, signed in, recovered, a passkey added or removed, a device signed out, a copy downloaded, deleted, a try refused): what it was, the minute, the device’s kind and, when it was made, the version of the words it was made under; and the internet address it came from, encrypted with a key kept apart from the database, so the database alone never shows it. We open an address only to look into misuse of an account or when the law requires it.`,
    `Never your browser’s full name or anything you typed. Each line, its address with it, is kept ${ACCOUNTS.logDays} days from its own event, then removed, as India’s data rules ask, so misuse can be traced.`,
    `An account holds up to ${ACCOUNTS.accountMB} MB, and a document up to ${ACCOUNTS.recordMB} MB; a larger document stays on the device it was made on. It is kept in Cloudflare’s database, which can be outside India. Our server keeps no log of what was sent.`,
    `Delete the account and everything we hold for it goes at once, except those short log lines, which are deleted at the end of their retention period; Cloudflare’s own backups of the database, which hold it only encrypted, lapse within 30 days. Each device keeps its own copy of your clients, which you remove in that browser. Sign out a device, from itself or from another, and it stops syncing; a device unused for ${ACCOUNTS.sessionDays} days is signed out by itself.`,
  ] },
  { h: 'India’s data law', src: ['site/src/privacy.ts'], p: [
    'The Digital Personal Data Protection Act, 2023 and its 2025 Rules cover personal data: anything that names you or could. What we may hold of it, and why:',
    ['your internet address, for one minute to stop floods, and as a fingerprint that cannot be turned back into it for two days, to cap the AI’s reads and new accounts; and, if you create an account, encrypted beside each line of its log for a year, to trace misuse', 'what an AI read sends, only while it is worked, to give you the figures’ places', 'what Razorpay tells us of a payment (its amount, its number and the contact details you gave Razorpay), to open your files and keep our accounts as the tax law asks', 'what you write to us, to answer you', 'if you create an account: your passkeys’ public keys and your devices’ kinds, to sign you in; and your clients’ details, encrypted so we cannot read them, to sync them on your devices', 'if you buy a plan: which plan, what was paid, Razorpay’s numbers for it, its days and each month’s counts of documents and AI reads, to open it for your account'],
    'We ask nothing else, and the counts above name no one. Choosing an AI read is your consent to send it. You may stop at any time by typing instead. Nothing of it is kept, so there is nothing to withdraw.',
  ] },
  { h: 'Payments', src: ['site/src/pay.ts', 'worker/src/pay.ts', 'worker/src/orders.ts', 'worker/migrations/0002_orders.sql', 'engine/data/price.json', 'site/src/account/plan.ts', 'worker/src/plan.ts', 'worker/migrations-accounts/0004_plans.sql'], p: [
    `${FREE_SAID} The final copy’s files (${PAID_FILES}) are paid on the DSCR, the project report and the CMA. When you pay, our server tells Razorpay only which tool’s document it is (for the project report, its level) and its price; nothing you typed into the tool goes with it, not even the borrower’s name. To move a project report up a level, your browser sends the pass for the level paid too, so our server charges only the difference.`,
    'You pay in Razorpay’s own window. Your phone number, email and UPI, card or bank details go to Razorpay, an Indian payment company, under its own privacy policy; we never see your card or bank details. Razorpay keeps a record of the payment, which we can see in our account with it.',
    `Our own server keeps one line for each order: Razorpay’s order number, the tool (and the project report’s level), the amount, the minute the order was opened and the minute it was paid. The line holds no name, phone number, email or payment details and nothing you typed, and it is not tied to the step counts above. It is how we count orders and payments, so we keep it for every order, including orders from a browser that sends Do Not Track or Global Privacy Control. It is deleted after ${KEEP_DAYS} days.`,
    `Your browser then keeps a pass on your device that opens that document’s files for ${PRICE.days} days: the tool (and the project report’s level), the day it ends and the order’s number, with the borrower’s name beside it so it opens that borrower’s document only. The name stays on your device: our server never sees it. Until our server has checked a payment, your browser also keeps Razorpay’s numbers for it, so a check that fails is tried again without a second payment. A private window forgets all of this when you close it.`,
    'A plan, Monthly, Pro or Enterprise, belongs to an account. When you buy one, our server tells Razorpay only which plan it is, its price and the account’s random number, never a name. Beside the account it keeps which plan, what was paid, Razorpay’s order and payment numbers, when it was paid and the days it runs; and for each month of it, how many documents were made and AI reads used under it: two counts, never what they were. All of it goes when you delete the account; Razorpay keeps its own record of the payment.',
    'On each device signed in, your browser keeps which plan the account holds and its last day, read again from our server at most once an hour, so a page knows at once that a document opens and shows no ad; signing out forgets it. Until our server has checked a plan’s payment, it also keeps Razorpay’s numbers for it, so the check is tried again without a second payment.',
  ] },
  { h: 'Your rights', src: ['site/src/site.ts', 'site/src/pages/contact.astro'], p: [
    `Write to us through the [Contact](/contact/) page to ask what we hold about you, or to have it corrected or deleted. You may also name someone to act for you if you die or cannot act, or complain to us. Our grievance officer is named there: the person who answers questions about your data. They will answer within ${ANSWER_DAYS} days.`,
    'If you are not satisfied with the answer, you may complain to the Data Protection Board of India. We keep little that names you (the list above), so most answers will be short.',
    'This site is meant for adults, 18 or over. When this page changes, the date at the top changes too.',
  ] },
];
