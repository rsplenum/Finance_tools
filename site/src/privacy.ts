/**
 * The privacy page's words (PRIV1, D-BIZ-07), in plain text for policy.ts. Each section names in `src` the code that
 * makes it true, and tests/privacy.test.ts holds each fact it states against that code: a change to what is kept, sent
 * or stored fails the test until these words change with it. The DPDP Act 2023 and its 2025 Rules ask for the notice,
 * consent, rights and grievance parts; a fact only the owner can give is a gap, never a guess.
 */
import type { Section } from './policy';
import PRICE from '../../engine/data/price.json';

/** The Worker's own numbers (worker/src/events.ts KEEP_DAYS, worker/src/caps.ts CAP_DAYS), copied here as the site does
 * not load the Worker's code; the test fails when they part. */
export const KEEP_DAYS = 400;
export const CAP_DAYS = 2;

/** The day these words last changed. */
export const PRIVACY_DATE = '29-11-2026';

/** What a draft of the report's words sends (engine/narrative.ts, NarrativeInput), in words. */
export const DRAFT_SENDS = 'the business’s name, address, activity, constitution, scheme and products, whether it is a new unit or a new line, the loan’s uses and sources, and your notes';

export interface PolicySection extends Section { src: string[] }

/** The days the grievance officer takes to answer (Rahul, 29-11-2026, D-BIZ-35; Rule 14(3) of the 2025 Rules allows 90 at most). */
export const ANSWER_DAYS = 30;

/** `ads`: whether the guide pages carry Google's ads (ADS_ON in ads.ts, Rahul's publisher ID set). */
export const privacySections = (counting: boolean, ads = false): PolicySection[] => [
  { h: 'What you type stays on your device', src: ['site/src/events.ts', 'site/src/download.ts', 'site/src/fields.tsx', 'site/src/ids.ts'], p: [
    'The figures, names and other details you type into a tool are worked out in your browser. They are not sent to us, and we cannot see them.',
    'Downloads (PDF, Excel and Word) are made in your browser too. Your answers stay on your device. On the project report they are saved in your browser until you press Clear all, and on the DSCR until you press Start over, so you can come back to them; on the other tools they last only for this tab.',
    'No tool asks for a PAN, GSTIN, Udyam or Aadhaar number. A box refuses one, no paper prints one, and one kept from before is removed when your answers are opened.',
  ] },
  { h: 'What we count, never what you type', src: ['worker/src/event-shape.ts', 'worker/src/events.ts', 'worker/migrations/0001_events.sql', 'worker/wrangler.jsonc'], p: [
    'To make the tools better, we count which steps are used:',
    ['the page, and where the visit came from (our own pages, a search or elsewhere)', 'which field changed, by its name, never what is in it', 'parts opened, buttons tapped, whether a result was ready, a download’s format and an error shown', 'the time since the page opened, and the screen size as phone, tablet or desktop'],
    `A random tag ties one page view’s steps together. Your browser forgets it when you close the tab, and it is tied to nothing that names you. We set no cookies of our own, use no outside analytics and never record your screen. The counts are kept for ${KEEP_DAYS} days, then deleted.`,
    'To stop floods, your internet address is counted for one minute, then forgotten; it is never stored with the counts.',
    counting ? 'This counting is on.' : 'This counting is not switched on yet; this page will say when it is.',
  ] },
  { h: 'When an AI reads a statement or drafts words for you', src: ['site/src/cma/Read.tsx', 'site/src/doc/xlsx-read.ts', 'engine/read-sheet.ts', 'worker/src/ai.ts', 'worker/src/read.ts', 'site/src/report/Words.tsx', 'worker/src/draft.ts', 'engine/narrative.ts', 'worker/src/caps.ts'], p: [
    'On the CMA page you may choose to have an AI find the figures in an audited statement’s PDF instead of typing them. Only then does the statement’s text leave your device: it goes to our server and on to the US company whose AI reads it, Google (Gemini) or Anthropic (Claude), so it is handled outside India. The AI says where each figure is printed; your browser copies the figures, and none counts until you tick it. A statement read from an Excel or CSV file is read in your browser alone, with no AI: nothing of it leaves your device.',
    `On the project report you may choose to have the same AI draft the report’s words. Only then does this go, by the same road. It sends ${DRAFT_SENDS}, but no figure.`,
    `We do not keep or log what is sent. That company handles it under its own terms; we use Google only on its paid terms, under which it does not use what is sent to improve its products. To limit how many reads and drafts a day, your internet address is counted for ${CAP_DAYS} days, then forgotten. If you would rather nothing left your device, type the figures and write the words yourself.`,
  ] },
  { h: 'Who else sees your visit', src: ['worker/wrangler.jsonc', 'site/src/theme.ts', 'site/src/report/Report.tsx', 'site/src/estimate/Drawn.tsx', 'site/src/fields.tsx', 'site/src/clients/store.ts', 'site/src/clients/ForClient.tsx', 'site/src/record.ts'], p: [
    'Cloudflare hosts this site and our server, and may hold the counts outside India. Like any host, it receives your internet address and browser details when a page loads. Its own privacy policy covers them. Our server’s error notes say only what kind of failure it was. We do not use Cloudflare Web Analytics; if we switch it on (it counts page views without cookies), this page will say so.',
    'Your browser remembers three choices on your device: light or dark, the project report’s simple or expert view, and the estimate’s plan in colour or plain. It also keeps your answers: the project report’s on your device until you press Clear all, with the step you were on; the other tools’ for this tab only, cleared when you close it. For each paper you download, from any tool, it also keeps the paper’s number and, for each version, its date and a short fingerprint of the answers it was made from: never the answers themselves, and the business’s name only as a fingerprint. The same paper again gives the same version, and a changed answer makes a new one. These stay after Clear all, so the next paper keeps its number. The clients you keep under Your clients stay on your device too, each with its name, who runs it, its trade, its place and its books; with each, what you type for it in each tool, and for each paper you download for it, a version: the answers it was made from and what the paper said, so you can open it again or compare two; and the latest clean PDF of each of its projects, so all its papers go out in one zip. Your firm’s look, its name, address line, colour and logo, is kept on your device too, for the top of every paper. They stay until you delete them; which client and which of its work a tool is on is kept for this tab only. Nothing of a client is sent to us. Once you pay for a paper, it also keeps the pass that opens its files (below). Uploaded documents and results are never kept.',
  ] },
  { h: 'Google’s ads, on our guide pages only', src: ['site/src/ads.ts', 'site/src/ads.json', 'site/src/AdSlot.astro', 'site/src/Base.astro', 'scripts/ads-check.mjs'], p: [
    ads
      ? 'Our guide pages, which explain a term or a method with a worked case, carry one ad from Google AdSense, after their text. The tools, their papers, the home page and these policies carry no ads.'
      : 'No page carries ads yet. When our guide pages do (pages that explain a term or a method with a worked case), each will carry one ad from Google AdSense, after its text, and this page will say so. The tools, their papers, the home page and these policies will never carry ads.',
    'Third-party vendors, Google among them, use cookies to show ads based on your earlier visits to this site or to other sites. Google’s advertising cookies let it and its partners show you ads based on your visits here and elsewhere on the internet. These cookies are theirs, not ours, and only the guide pages load them.',
    'You can turn off personalised ads from Google in its [Ads Settings](https://adssettings.google.com/), and from many other ad companies at [aboutads.info](https://www.aboutads.info/choices/). You will still see ads, but not ones based on your visits.',
    'If you visit from the European Economic Area, the United Kingdom or Switzerland, Google’s own consent message asks before any ad that uses your visits. We switch it on in our AdSense account; this site adds no code of its own for it.',
    'From the ads, Google tells us only totals, such as how many were seen, never who saw them.',
  ] },
  { h: 'What this means under India’s data law', src: ['site/src/privacy.ts'], p: [
    'The Digital Personal Data Protection Act, 2023 and its 2025 Rules cover personal data: anything that names you or could. What we may hold of it, and why:',
    ['your internet address, for one minute to stop floods, or two days to cap the AI’s reads and drafts', 'what an AI read or draft sends, only while it is worked, to give you the figures’ places or the draft', 'what Razorpay tells us of a payment (its amount, its number and the contact details you gave Razorpay), to open your files and keep our accounts as the tax law asks', 'what you write to us, to answer you'],
    'We ask nothing else, and the counts above name no one. Choosing an AI read or draft is your consent to send it. You may stop at any time by typing instead. Nothing of it is kept, so there is nothing to withdraw.',
  ] },
  { h: 'When you pay for a paper', src: ['site/src/pay.ts', 'worker/src/pay.ts', 'engine/data/price.json'], p: [
    'You do not sign up, and the answer on every page is free, as is a marked preview of every paper. The clean paper’s files (PDF, Excel, Word and Print) are paid on the DSCR, the project report and the CMA. When you pay, our server tells Razorpay only which tool’s paper it is (for the project report, its level) and its price; nothing you typed into the tool goes with it, not even the borrower’s name.',
    'You pay in Razorpay’s own window. Your phone number, email and UPI, card or bank details go to Razorpay, an Indian payment company, under its own privacy policy; we never see your card or bank details. Razorpay keeps a record of the payment, which we can see in our account with it; our own server keeps nothing of it.',
    `Your browser then keeps a pass on your device that opens that paper’s files for ${PRICE.days} days: the tool (and the project report’s level), the day it ends and the order’s number, with the borrower’s name beside it so it opens that borrower’s paper only. The name stays on your device: our server never sees it. Until our server has checked a payment, your browser also keeps Razorpay’s numbers for it, so a check that fails is tried again without a second payment. A private window forgets all of this when you close it.`,
  ] },
  { h: 'Your rights', src: ['site/src/site.ts', 'site/src/pages/contact.astro'], p: [
    `Write to us through the [Contact](/contact/) page to ask what we hold about you, or to have it corrected or deleted. You may also name someone to act for you if you die or cannot act, or complain. Our grievance officer is named there: the person who answers questions about your data. They will answer within ${ANSWER_DAYS} days.`,
    'If you are not satisfied with the answer, you may complain to the Data Protection Board of India. As we keep nothing that names you, most answers will be short.',
    'This site is meant for adults, 18 or over. When this page changes, the date at the top changes too.',
  ] },
];
