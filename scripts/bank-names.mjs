/**
 * The banks and lenders no file and no page may name (Rahul, 29-11-2026: "Don't use any bank name at all"; D-BIZ-01), shared by
 * tests/no-bank-name.test.ts (every tracked file) and scripts/seo-guard.mjs (every built page). The Reserve Bank of India is
 * the one exception. This file is skipped by that test, as it must spell the names to ban them.
 */
// Indian public, private, small-finance and foreign banks, and the large housing-finance and non-bank lenders.
export const NAMES = String.raw`Indian Bank|State Bank|SBI|Canara|Punjab National|PNB|Bank of Baroda|Baroda|(?<!Reserve )Bank of India|Bank of Maharashtra|Union Bank|Central Bank of India|UCO Bank|Indian Overseas|IOB|Punjab & Sind|Punjab and Sind|HDFC|ICICI|Axis Bank|Kotak|IDBI|IDFC|Yes Bank|IndusInd|Federal Bank|Bandhan|Karnataka Bank|Karur Vysya|South Indian Bank|City Union|RBL|Dhanlaxmi|CSB Bank|J&K Bank|Jammu & Kashmir Bank|Tamilnad Mercantile|DCB Bank|AU Small Finance|Equitas|Ujjivan|Suryoday|ESAF|Utkarsh|Citibank|HSBC|Standard Chartered|Deutsche Bank|DBS Bank|Barclays|Saraswat|Allahabad Bank|Andhra Bank|Corporation Bank|Syndicate Bank|Vijaya Bank|Dena Bank|Oriental Bank|United Bank|Lakshmi Vilas|Bank of America|JPMorgan|Bajaj Finance|Bajaj Finserv|Tata Capital|LIC Housing`;
export const BANK = new RegExp(`\\b(${NAMES})\\b`, 'i');
