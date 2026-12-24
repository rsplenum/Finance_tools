import PRICE from '../../engine/data/price.json';

/** Site name (Rahul, 23-11-2026, D-BIZ-31: Arthaganit, arthaganit.com; it replaced Project FinSight) and the tools, in build order
 * (docs/PROJECT.md). A tool gets `href` only once its page exists. */
export const SITE_NAME = 'Arthaganit';

/**
 * The notice wherever brand names show (D-BIZ-03, rule 4 of docs/TRADEMARKS.md, word for word), in the same type as the
 * rest, and only where a brand shows (D-BIZ-05): on the planning estimate where a line or an open drawer names one, and in
 * each download that names one. The site check holds both to the rule's text, on the page and in the six downloads.
 */
/** Its first two sentences: where brands show without our prices, as on the bill of quantities (D-BIZ-05). */
export const BRAND_NOTICE_SHORT = 'Brand names belong to their owners and are used here only to name their products. We are not linked to, paid by or endorsed by any of them.';
export const BRAND_NOTICE = `${BRAND_NOTICE_SHORT} Each price comes from the source and date shown; where brands are listed as examples, the price is for the level, not a quote for any one brand.`;

/**
 * `what`: what the tool is, in plain words for someone who has never met the term (about 15 words);
 * `gives`: what ours gives that a lender, DSA or accountant would want (about 15 words), only for a tool that works and
 * only what the engine does today (D-UX-65). `status`: Ready when the page works today; Soon for a tool Rahul set for
 * launch whose page is not built yet (D-BIZ-32, its row named in `row`), shown as coming and never linked; Later otherwise.
 */
export interface Tool { name: string; short?: string; what: string; gives?: string; status: 'Ready' | 'Soon' | 'Later'; href?: string; row?: string }

export const TOOLS: Tool[] = [
  { name: 'DSCR statement', short: 'DSCR', status: 'Ready', href: '/dscr/',
    what: 'How many times a business’s yearly earnings cover its loan repayments.',
    gives: 'The DSCR for each year, the lowest year and the largest loan that meets the benchmark, as PDF, Excel or Word.' },
  { name: 'Construction estimate', short: 'Estimate', status: 'Ready', href: '/estimate/',
    what: 'What your building, renovation or interior work should cost, before you collect contractors’ quotes.',
    gives: 'Room by room at five quality levels, a check of each quote against prevailing prices, and a bill of quantities.' },
  { name: 'Project report', short: 'Project report', status: 'Ready', href: '/project-report/',
    what: 'The report a lender asks for before a term loan: the cost of the project, the means of finance and the repayment capacity.',
    gives: 'Projected profit and loss, balance sheet and cash flow, every figure worked out twice, as PDF, Excel or Word.' },
  { name: 'CMA data', short: 'CMA data', status: 'Ready', href: '/cma/',
    what: 'The forms a bank uses to set a working-capital limit, such as cash credit, from a business’s figures.',
    gives: 'The bank’s full forms, I to VI, from five years of audited and planned figures: what a new limit or a large renewal needs.' },
  { name: 'Projections', short: 'Projections', status: 'Ready', href: '/projections/',
    what: 'A business’s next three years in figures, from last year’s books and one growth rate, for a cash-credit renewal.',
    gives: 'Three years ahead from one year’s books and one growth rate, the ratios against their benchmarks: a quick renewal, as PDF, Excel or Word.' },
  { name: 'Loan eligibility', short: 'Loan eligibility', status: 'Ready', href: '/eligibility/',
    what: 'The maximum loan your income supports, from every kind of income.',
    gives: 'Every income counted as a lender counts it, for up to four applicants, and the maximum loan four ways, including tiers as each applicant retires, as PDF, Excel or Word.' },
  { name: 'Home loan calculator', short: 'Home loan', status: 'Ready', href: '/home-loan/',
    what: 'The home loan your salary allows, its EMI and the down payment.',
    gives: 'The loan, EMI, down payment and total interest, with figures for common loans and salaries and a link to share your own.' },
  { name: 'Repayment schedule', short: 'Repayment schedule', status: 'Ready', href: '/repayment-schedule/',
    what: 'Every instalment, its interest and principal, for any repayment method: equal, stepped, balloon and more.',
    gives: 'Month by month, with a moratorium, prepayments and rate changes, as PDF, Excel or Word.' },
  { name: 'Home-loan project cost', status: 'Later', what: 'Free calculator for a home project’s total cost.' },
];

/** The tools Rahul set for launch (D-BIZ-32), with the projections (D-UX-399), as the footer lists them. */
export const LAUNCH = TOOLS.filter((t) => t.status !== 'Later');

/** The tools that work today, in build order: the top bar and the footer of the new look link each (D-UX-66). */
export const READY = TOOLS.filter((t): t is Tool & { href: string; short: string } => t.status === 'Ready' && Boolean(t.href && t.short));

/** Page <title>: the page name, then the site name. */
/** Home has no name of its own: its title says what the site makes, for a search result and an ad reviewer (REV1). */
export const pageTitle = (name?: string) =>
  name ? `${name} · ${SITE_NAME}` : `${SITE_NAME} · DSCR statements, CMA data, project reports and estimates`;

/**
 * The policy pages (LEGAL1, D-BIZ-07), linked from every footer and held there by the site check. Final since 29-11-2026
 * (Rahul, D-BIZ-37): LEGAL_DRAFT is false, and the site check fails on any draft mark or gap left. A fact only the owner
 * can give shows as a gap (policy.ts), never a guess; set LEGAL_DRAFT true again only to mark a page's words as not final.
 */
export const POLICIES = [
  { href: '/privacy/', name: 'Privacy' },
  { href: '/terms/', name: 'Terms of use' },
  { href: '/not-advice/', name: 'Not advice' },
  { href: '/pricing/', name: 'Prices' },
  { href: '/refunds/', name: 'Refunds and cancellation' },
  { href: '/delivery/', name: 'Delivery' },
  { href: '/contact/', name: 'Contact' },
  { href: '/about/', name: 'About' }, // who runs the site and why (ADS1, REV1's tradeoff 5): no draft mark, not a policy
] as const;
export const LEGAL_DRAFT = false;
/** Whether anything on the site has a price (PAY1): Rahul's "go live", `live` in engine/data/price.json. */
export const PAID = PRICE.live;
/**
 * The policies each footer links: all of them. Refunds was left out until a price went live (H-1 point 8); Razorpay's
 * website review looks for prices, refunds and cancellation, delivery, terms, privacy and contact in the footer before
 * it opens an account, so they show from now (Rahul, 13-12-2026, D-BIZ-53), each saying what holds until papers are paid.
 */
export const FOOTER_POLICIES = POLICIES;
/** The day the policies' words last changed; each page shows it. */
export const POLICY_DATE = '13-12-2026';
/**
 * The owner's details (18-10-2026, D-BIZ-07), each shown in as few places as the policies need, as the owner asked: the
 * email, the grievance officer and the town on the Contact page only, the courts' town in the terms only. The repo
 * is public, so the GSTIN (it holds the proprietor's PAN) and the full postal address stay out of it until payments (P1d);
 * the site check fails on a PAN or GSTIN on any page, and on the email or the officer's name off the Contact page.
 */
export const CONTACT_EMAIL = 'support@arthaganit.com'; // Rahul, 13-12-2026: the domain address, forwarded to the Gmail by Cloudflare Email Routing
export const GRIEVANCE_OFFICER = 'Gaurang Bhardwaj';
/** Where Arthaganit is run from, on Contact only. The site names no firm or proprietorship: the name is Arthaganit (Rahul, 13-12-2026). */
/** Who runs Arthaganit, on Contact and About: the Razorpay account holder, shown as its review asks (Rahul, 13-12-2026);
 *  named as the operator on About beside the reviewer (Rahul, 19-12-2026, D-BIZ-79). */
export const RUN_BY = 'Neeti Pathak';
/** The operator as Terms, Contact and About each say it, word for word: the name on the Razorpay account (Rahul, 24-12-2026, UX-83.5). */
export const OPERATOR = `${SITE_NAME}, run by ${RUN_BY}`;
/** The same two names as About's sentence (Rahul, 24-12-2026, UX-84.3). */
export const OPERATED_BY = `${SITE_NAME} is operated by ${RUN_BY}`;
export const TOWN = 'Moradabad, Uttar Pradesh';
/**
 * Who checks the figures on the answer pages, and why a reader can trust them (Rahul, 17-12-2026, SEO15b point 5: "with
 * my NIBM credit management course certification and 6 years work experience in credit management field, we can cross
 * the trust threshold"; D-BIZ-70). No employer named (D-BIZ-02); the name as Rahul gives it.
 */
/** Who makes the site, said on About alone (Rahul, 17-12-2026, SEO15c: "I created this website and I am the NIBM Credit
 *  Management Professional (Certificate is available)"). No employer is named (D-BIZ-02); no PAN (rule 19). */
/** `line`: the credential under the reviewer's name on the home loan calculator, in Rahul's words (HLP1, 18-12-2026, D-BIZ-73). */
/** Who reviews the engine's calculations (D-BIZ-71, HLP2): the name under a page's heading, linked to the bio on About
 * (`id` is its anchor and the Person's @id there); the credential in Rahul's exact words, on About alone; no bank or
 * employer anywhere (D-BIZ-07). */
export const MAKER = { name: 'Rahul Sharma', id: 'rahul-sharma', credential: 'NIBM certified Credit Management Professional', body: 'National Institute of Bank Management, Pune', bodyUrl: 'https://www.nibmindia.org/', years: '6+ years' } as const;
export const COURTS = 'Moradabad, Uttar Pradesh';
/**
 * The firm's full postal address and a customer-care phone (D-BIZ-53): the Consumer Protection (E-Commerce) Rules, 2020
 * (rule 4) and Razorpay's website review ask for both once the site takes payment. Rahul gives them; empty, Contact shows
 * the town and the email alone, never a guess (rule 14). On the Contact page only, as the email is (D-BIZ-07).
 */
export const POSTAL_ADDRESS = '16/17, Sambhali Gate, Bhatti Street, Moradabad, Uttar Pradesh 244001'; // Rahul, 13-12-2026
export const PHONE = '+91 82794 98579'; // Rahul, 13-12-2026: change it here any time

const GST_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
/**
 * Whether a GSTIN's last character is its check character (for P1d, when the GSTIN goes on the site and the invoices):
 * each of the first 14 characters' values (0-9, then A-Z as 10-35), times 1 and 2 in turn, with the product's base-36
 * digits added; the check is what takes the sum to a multiple of 36.
 */
export function gstinOk(gstin: string): boolean {
  if (!/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstin)) return false;
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const p = GST_CHARS.indexOf(gstin[i]) * (i % 2 ? 2 : 1);
    sum += Math.floor(p / 36) + (p % 36);
  }
  return GST_CHARS[(36 - (sum % 36)) % 36] === gstin[14];
}
/** Interaction data (UD1, D-TECH-37) is on once the Worker is live; the footer and the privacy page say so only then. */
export const COUNTING = Boolean(import.meta.env.PUBLIC_API_URL) || import.meta.env.PUBLIC_EVENTS === 'on';

