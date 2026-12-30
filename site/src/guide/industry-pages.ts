/**
 * The answer, the reference tables, the questions and the sources of the poultry, hotel and restaurant pages (AIO2, Rahul,
 * 29-12-2026; docs/AI-OVERVIEW-TEMPLATE.md), wrapped round their workbenches by IndustryWorkbench.astro. Each figure is the
 * project report's own row or the page's starting figures; each rule comes from engine/data/scheme-rules.json, where its
 * source and the day it was read stand. tests/industry-pages.test.ts works the figures a second time.
 */
import { SCHEME_RULES as R } from '../../../engine/scheme-bench';
import { PMEGP } from '../../../engine/report';
import { HOTEL_START, breakEvenOf as hotelEven, capitalOf as hotelKit } from '../../../engine/hotel';
import { RESTAURANT_FACTS, RESTAURANT_START, breakEvenOf as seatEven, capitalOf as seatKit, dayOf } from '../../../engine/restaurant';
import { POULTRY_FACTS, layerRearing } from '../../../engine/poultry';
import { inr } from '../../../engine/util';
import { GUIDE_MONTH } from './cases';
import { roomRows } from '../report/hotel-page';
import { POULTRY_START, flockRows } from '../report/poultry-page';
import { DAIRY_START, dairyView, herdRows } from '../report/dairy-page';
import { seatRows } from '../report/restaurant-page';
import type { Faq } from '../seo';
import type { RuleTable } from './rule-pages';

export interface IndustryAnswers {
  path: string;
  /** 50 to 75 words under the title. */
  answer: string;
  /** The calculator's heading, on the page and in its data. */
  calc: string;
  tables: RuleTable[];
  faqs: Faq[];
  source: string;
  cites: { text: string; href: string }[];
  siblings: { text: string; href: string }[];
}

const [gy, gm] = GUIDE_MONTH.split('-').map(Number);
const FROM = new Date(Date.UTC(gy, gm - 1, 1));
const rs = (n: number) => `₹${inr(Math.round(n))}`;
const fig = (n: number) => inr(Math.round(n));
/** ₹47.32 lakh or ₹4.39 crore, two places where it is not whole. */
const big = (n: number) => { const c = n >= 1e7, x = n / (c ? 1e7 : 1e5); return `₹${Number.isInteger(x) ? x : x.toFixed(2).replace(/0$/, '')} ${c ? 'crore' : 'lakh'}`; };
const num = (s: string) => Number(s.replace(/[₹,]/g, ''));
const must = <T>(x: T | undefined, what: string): T => { if (x === undefined) throw new Error(`${what} did not work out`); return x; };
const pick = <T>(rows: T[], test: (r: T) => boolean, what: string) => must(rows.find(test), what);

/** PMEGP's pause (PR #711's reading), said of each page's own business. */
export const pmegpPause = (unit: string, without: string) => `PMEGP was not taking new applications for any unit, ${unit} included, when checked in late December 2026. Look at pmegp.msme.gov.in and kviconline.gov.in first, and until it reopens ${without}`;
const PMEGP_CITE = { text: 'MSME Ministry: PMEGP portal', href: 'https://pmegp.msme.gov.in/' };
const FREE = R.collateralFree.ceiling, CAPS = R.cgtmseLenders.rows, bankCap = CAPS.find((r) => r.id === 'bank')!.cap, smallCap = CAPS.find((r) => r.id === 'small')!.cap;
/** What a loan past the collateral-free limit can lean on, for the two pages whose business CGTMSE covers. */
export const GUARANTEE = `A bank may not take collateral on a loan of up to ${big(FREE)} to a micro or small enterprise (RBI, from 01-04-2026). Above that, CGTMSE can guarantee the loan: up to ${big(bankCap)} at a commercial bank, and up to ${big(smallCap)} at a small finance bank, regional rural bank or co-operative bank. The business needs a Udyam registration as a micro or small enterprise; a medium enterprise is not covered.`;
const MSE_CITES = [{ text: 'RBI: Lending to MSME Sector (Amendment) Directions, 2026', href: 'https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=13290' }, { text: 'CGTMSE: guarantee cover for micro and small enterprises', href: 'https://www.cgtmse.in/' }];
const GST_CITE = { text: 'PIB, 03-09-2025: 56th GST Council, rates from 22-09-2025', href: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2163555' };
const ROOM_CITE = { text: 'CBIC: Notification No. 15/2025-Central Tax (Rate)', href: 'https://taxinformation.cbic.gov.in/view-pdf/1010453/ENG/Notifications' };
const RENT_CITE = { text: 'CBIC: Notification No. 11/2017-Central Tax (Rate), GST on services', href: 'https://cbic-gst.gov.in/hindi/pdf/central-tax-rate/Notification11-CGST.pdf' };
const PREMISES_CITE = { text: 'GST Council: Notification No. 05/2025-Central Tax (Rate)', href: 'https://gstcouncil.gov.in/sites/default/files/2025-01/ctr05-2025.pdf' };
const std = R.gstRate.standardPct;

/* Poultry ----------------------------------------------------------------------------------------------------------- */
/** The dairy's page (AIO3): its workbench, herd picture, table and steps stay as they were; these are the answers around them. */
function dairy(): IndustryAnswers {
  const S = DAIRY_START, herds = herdRows(FROM), one = pick(herds, (r) => r.herd === S.herd, 'the dairy farm'), two = pick(herds, (r) => r.herd === 2, 'the two-buffalo dairy'), farm = R.farmCollateral, A = R.ahidf;
  const at = (c: Partial<typeof S>) => { const v = dairyView({ ...S, ...c }, FROM); if ('reason' in v || !v.lowest) throw new Error('the dairy at another price did not work out'); return v.lowest.dscr; };
  const prices = [0, 3, 6, 9].map((off) => S.milkPrice - off), less = S.litresDay - 1;
  return {
    path: '/project-report/dairy-farm/',
    answer: 'A dairy farm project report must show that the farm can pay its EMIs even when some animals are dry. An animal gives no milk for a few months before each calving but must still be fed. Animals bought together usually calve, and so go dry, at about the same time. Sales then stop while feed and EMIs continue. Buying the herd in two batches, six months apart, keeps some animals in milk all year.\n\nThe bank then checks whether cash still covers the EMIs in the dry months and in the weakest year. Milk price matters just as much, because your feed bill and EMI stay the same when the buyer pays less. Use the lowest price your buyer pays during the year, not the average.',
    calc: 'Dairy farm loan and DSCR calculator',
    tables: [
      { id: 'milk-price', head: 'Milk price and the loan', caption: `Lowest DSCR of the ${S.herd}-buffalo farm as the milk price and yield fall`, cols: ['Milk price (₹ per litre)', `DSCR at ${S.litresDay} litres per day`, `DSCR at ${less} litres per day`],
        text: `Feed, labour and the EMI stay the same whatever price the dairy pays for milk. So a lower price reduces the cash left for the EMI. Test your buyer’s lowest price of the year, not the average.`,
        rows: prices.map((p, i) => ({ cells: [String(p), at({ milkPrice: p }), at({ milkPrice: p, litresDay: less })], ...(i ? {} : { kind: 'mark' as const }) })),
        note: 'The litres are the average a buffalo gives on each day it is in milk. All other figures are the calculator’s starting figures.' },
      { id: 'ahidf', head: 'AHIDF loans for milk processing', caption: 'Which dairy projects the Animal Husbandry Infrastructure Development Fund covers', words: true, cols: ['Project', 'AHIDF', 'Loan to apply for'],
        text: `The Animal Husbandry Infrastructure Development Fund (AHIDF) lowers the interest rate by ${A.subventionPct} percentage points on loans for dairy infrastructure: processing, value addition and cold chain. It does not pay for buying milch animals for a small shed.`,
        rows: [
          { cells: ['Buying buffaloes or cows, with a shed', 'Not covered', 'A bank’s agricultural term loan or a Mudra loan'] },
          { cells: ['Milk processing or packing plant, paneer, ghee or curd unit', `${A.subventionPct}% interest subvention`, 'A term loan under AHIDF, from a bank'] },
          { cells: ['Chilling and cold storage for milk', `${A.subventionPct}% interest subvention, as cold-chain infrastructure`, 'A term loan under AHIDF, from a bank'] },
          { cells: ['Cattle feed plant', `${A.subventionPct}% interest subvention`, 'A term loan under AHIDF, from a bank'] }] },
      { id: 'collateral', head: 'Collateral for a dairy loan', caption: 'Security a bank may take on a dairy loan, by size and type', words: true, cols: ['Loan', 'Collateral'],
        text: 'Dairy farming is an activity allied to agriculture in RBI’s priority sector rules. That brings a dairy loan under the farm-loan limit, not the higher one for micro and small enterprises.',
        rows: [
          { cells: [`Farm loan up to ${big(farm.ceiling)}`, 'No collateral and no margin money, by RBI’s circular of 06-12-2024.'] },
          { cells: [`Kisan Credit Card up to ${big(farm.ceiling)}`, 'None. RBI’s 2026 Directions keep the same limit for cards sanctioned from 01-01-2027.'] },
          { cells: [`Farm loan above ${big(farm.ceiling)}`, 'As per the bank’s policy, usually the land and the shed. The herd bought with the loan is hypothecated to the bank.'] },
          { cells: [`Mudra loan up to ${big(2000000)}`, 'None. Dairying qualifies as an allied activity, and the loan has its own guarantee fund, CGFMU.'] },
          { cells: ['Loan under CGTMSE', 'Not available. CGTMSE leaves out farm loans, dairying included.'] }],
        links: [{ text: 'Mudra loan levels', href: '/project-report/mudra/' }] },
    ],
    faqs: [
      { q: `How much does a ${S.herd}-buffalo dairy farm cost?`, a: `About ${one.cost} at the prices the calculator opens with, before land. The loan is ${one.loan} and the EMI ${one.emi}. A two-buffalo unit costs about ${two.cost}, with a loan of ${two.loan}.` },
      { q: 'Can I get a dairy loan without collateral?', a: `Up to ${big(farm.ceiling)} as a farm loan, yes: RBI bars both collateral and margin money at that size. A Mudra loan goes up to ${big(2000000)} without collateral. Beyond that the bank usually asks for land or another property.` },
      { q: 'Does AHIDF give a loan to buy cows or buffaloes?', a: `No. AHIDF gives a ${A.subventionPct}% interest subvention on dairy processing, value addition, cold-chain and animal feed projects. To buy animals, ask a bank for an agricultural term loan or a Mudra loan.` },
      { q: 'Is a dairy loan priority sector lending?', a: 'Yes. RBI lists dairy among the activities allied to agriculture, so a bank counts the loan towards its agriculture target. That gives the bank a reason to lend, but the farm must still show it can repay.' },
      { q: 'What DSCR does a dairy farm need?', a: `RBI sets no minimum, so each bank fixes its own, commonly 1.25 in the lowest year. At 2026 illustrative prices, a ${S.herd}-buffalo farm has a DSCR of ${one.lowest} in its lowest year. If the milk price drops by ₹${S.milkPrice - prices[2]} a litre, that falls to ${at({ milkPrice: prices[2] })}.` },
    ],
    source: 'Priority sector: RBI’s Directions of 24-03-2025, updated as on 11-09-2026, para 4.1. Collateral on farm loans: RBI/2024-2025/96 of 06-12-2024; on Kisan Credit Cards, RBI/FIDD/2026-27/402 of 19-06-2026, para 23. AHIDF: the ministry’s release of 12-08-2026 and the Cabinet’s of 01-02-2024. Buffalo prices, yields and feed costs are 2026 example figures, to be replaced with local quotations. Rules read on 29-12-2026.',
    cites: [
      { text: 'RBI: Priority Sector Lending – Targets and Classification, Directions of 2025', href: 'https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12799' },
      { text: 'RBI: credit flow to agriculture, collateral-free agricultural loans', href: 'https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12755' },
      { text: 'RBI: Kisan Credit Card Scheme Directions, 2026', href: 'https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=13522' },
      { text: 'PIB, 12-08-2026: dairy infrastructure and AHIDF', href: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2298197' },
      { text: 'PIB, 01-02-2024: Cabinet approval of AHIDF', href: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2001054' },
      PMEGP_CITE,
    ],
    siblings: [{ text: 'Poultry farm project report', href: '/project-report/poultry-farm/' }, { text: 'Mudra loan project report', href: '/project-report/mudra/' }, { text: 'PMEGP project report', href: '/project-report/pmegp/' }, { text: 'Break-even calculator', href: '/break-even/' }],
  };
}

function poultry(): IndustryAnswers {
  const hens = flockRows(FROM, 'layer'), meat = flockRows(FROM, 'broiler'), n = POULTRY_START.birds, five = pick(hens, (r) => r.birds === n, 'the layer farm'), b5 = pick(meat, (r) => r.birds === n, 'the broiler farm');
  const L = POULTRY_FACTS.layer, rear = layerRearing(POULTRY_START), P = R.poultryBreed, farm = R.farmCollateral, sub = (c: number) => Math.min((c * P.subsidyPct) / 100, P.ceiling), top = P.ceiling / (P.subsidyPct / 100), r = PMEGP.subsidyPct;
  return {
    path: '/project-report/poultry-farm/',
    answer: 'Feed is the largest cost on a poultry farm, and the birds eat for weeks or months before anything is sold. A new layer flock is fed for about five months before its first egg. Broilers are sold in about six weeks, but each batch’s chicks and feed are also paid for first. In both, cash goes out while no sales come in.\n\nSo a poultry farm project report must arrange money for the first flock’s feed, usually through a cash credit limit, as well as a term loan for the sheds and cages. Without it, the farm runs out of cash before its first sale. Banks also check that the number of eggs or birds sold and their price are realistic, because those sales pay the EMIs.',
    calc: 'Poultry farm loan and DSCR calculator',
    tables: [
      { id: 'kinds', head: 'Layer and broiler farms compared', caption: 'Project cost and lowest DSCR of a layer farm and a broiler farm by flock size', cols: ['Flock size (birds)', 'Layer cost (₹)', 'Layer DSCR', 'Broiler cost (₹)', 'Broiler DSCR'],
        text: `A layer farm costs more because it needs cages and a grower shed, and it feeds each flock for ${L.rearMonths} months before the first egg. A broiler farm sells its first batch about six weeks after the chicks arrive, but each bird earns less.`,
        rows: hens.map((h) => { const m = pick(meat, (x) => x.birds === h.birds, 'the broiler row'); return { cells: [inr(h.birds), h.cost.replace('₹', ''), h.lowest, m.cost.replace('₹', ''), m.lowest] }; }),
        note: 'The DSCR is for the lowest year, at the egg, live bird and feed prices the calculator opens with.' },
      { id: 'subsidy', head: 'Poultry farm subsidy', caption: 'Government subsidy open to each kind of poultry farm', words: true, cols: ['Farm', 'Scheme', 'Subsidy'],
        text: `The National Livestock Mission pays for breeding stock in rural areas, not for a commercial farm. On an approved cost of ${big(4000000)} the subsidy is ${big(sub(4000000))}. It reaches its maximum of ${big(P.ceiling)} at a cost of ${big(top)}. You apply at nlm.udyamimitra.in.`,
        rows: [
          { cells: ['Rural breeding farm with a hatchery and mother unit', 'National Livestock Mission, for low-input birds (kept free-range)', `${P.subsidyPct}% of the cost, up to ${big(P.ceiling)}. Own contribution at least ${P.ownPct}%.`] },
          { cells: ['Commercial farm of hybrid layers or broilers', 'PMEGP, for a new unit', `${r.general.urban}% to ${r.special.rural}% of the project cost. No new applications accepted when checked in late December 2026.`] }],
        links: [{ text: 'PMEGP subsidy calculator', href: '/project-report/pmegp/' }] },
      { id: 'collateral', head: 'Collateral for a poultry loan', caption: 'Collateral a bank may ask for on a poultry loan', words: true, cols: ['Loan', 'Collateral'],
        text: 'RBI counts poultry as an activity allied to agriculture, so its collateral-free limit for farm loans applies to poultry.',
        rows: [
          { cells: [`Farm loan up to ${big(farm.ceiling)}`, 'None. The bank also asks for no margin money.'] },
          { cells: [`Farm loan above ${big(farm.ceiling)}`, 'The bank decides. It usually takes a mortgage of the land and sheds, because CGTMSE does not guarantee farm loans.'] },
          { cells: [`Mudra loan up to ${big(2000000)}`, 'None. The Credit Guarantee Fund for Micro Units (CGFMU) guarantees Mudra loans, poultry included.'] }],
        links: [{ text: 'Mudra loan levels', href: '/project-report/mudra/' }] },
    ],
    faqs: [
      { q: 'How much does a 5,000-bird poultry farm cost?', a: `About ${five.cost} for layers and ${b5.cost} for broilers at 2026 illustrative prices, before the price of land. The term loan is ${five.loan} for layers, with an EMI of ${five.emi}, and ${b5.loan} for broilers, with an EMI of ${b5.emi}.` },
      { q: 'Is there a subsidy for a broiler or layer farm?', a: `Not from the National Livestock Mission, whose ${P.subsidyPct}% subsidy is for rural breeding farms of birds that can be kept free-range. PMEGP allows broiler and layer farms, but it was not accepting new applications when checked in late December 2026.` },
      { q: 'Can I get a poultry loan without collateral?', a: `Up to ${big(farm.ceiling)}, yes: RBI has told banks to take neither collateral nor margin money on farm loans of that size. A Mudra loan of up to ${big(2000000)} also needs none. A larger loan is usually secured on the land and sheds.` },
      { q: 'How long does a layer farm take to earn?', a: `The hens start laying in month ${L.rearMonths + 1}. Raising ${inr(n)} chicks until then costs ${rs(rear.total)}: ${rs(rear.chicks)} for chicks, ${rs(rear.feed)} for feed and ${rs(rear.care)} for medicine and care. Ask the bank for a moratorium that covers these months.` },
      { q: 'What DSCR does a bank want for a poultry farm?', a: `RBI sets no minimum for a farm loan; each bank sets its own. At 2026 illustrative prices, a ${inr(n)}-bird layer farm has a lowest DSCR of ${five.lowest}, which means ${rs(Number(five.lowest) * 100)} of cash for every ₹100 of loan instalments in its weakest year. A fall in the egg price reduces it, so test a lower price before you borrow.` },
    ],
    source: 'Subsidy: Department of Animal Husbandry and Dairying, release of 23-07-2025 (PIB PRID 2147236) and the National Livestock Mission guidelines. Farm loan collateral: RBI/2024-2025/96 of 06-12-2024. Priority sector: RBI’s Priority Sector Lending Directions, 2025, as updated on 11-09-2026. PMEGP: MSME Ministry O.M. of 07-12-2023. Read on 29-12-2026.',
    cites: [
      { text: 'PIB, 23-07-2025: National Livestock Mission support for poultry', href: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2147236' },
      { text: 'Department of Animal Husbandry: National Livestock Mission guidelines', href: 'https://www.dahd.gov.in/static/uploads/2026/04/646d8392917491a43e1ce4686613d661.pdf' },
      { text: 'RBI: collateral-free agricultural loans up to ₹2 lakh', href: 'https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12755' },
      { text: 'RBI: Priority Sector Lending Directions, 2025', href: 'https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12799' },
      PMEGP_CITE,
    ],
    siblings: [{ text: 'Dairy farm project report', href: '/project-report/dairy-farm/' }, { text: 'Mudra loan project report', href: '/project-report/mudra/' }, { text: 'PMEGP project report', href: '/project-report/pmegp/' }, { text: 'DSCR formula', href: '/dscr/formula/' }],
  };
}

/* Hotel ------------------------------------------------------------------------------------------------------------- */
function hotel(): IndustryAnswers {
  const S = HOTEL_START, G = R.hotelGst, row = pick(roomRows(FROM), (r) => r.rooms === S.rooms, 'the hotel'), even = must(hotelEven(S), 'the break-even'), loan = R.starClass;
  const kit = hotelKit(S), ac = pick(kit, (x) => x.line.startsWith('Air conditioners'), 'the air conditioners').amount, gst = (ac * std) / 100;
  const total = kit.reduce((t, x) => t + x.amount, 0), borrowed = total * (1 - S.marginPct / 100), low = (G.lowPct * S.adr) / 100;
  return {
    path: '/project-report/hotel/',
    answer: `A hotel repays its loan from the rooms it sells, so a bank looks first at occupancy, the share of rooms sold. Staff, upkeep and EMIs cost about the same in a full month and an empty one, so every unsold room takes away income but saves very little cost. A hotel project report should show that the busy months leave enough cash to pay the EMIs in the slow ones.\n\nGST can also raise the loan a hotel needs. Rooms priced up to ${rs(G.dayRate)} per night carry ${G.lowPct}% GST, and at this rate the hotel cannot claim back the GST it pays on its interiors, furniture and equipment. That GST is a real cost, so it belongs in the project cost. If the report leaves it out, the loan will be too small.`,
    calc: 'Hotel loan and DSCR calculator',
    tables: [
      { id: 'gst', head: 'GST on hotel rooms', caption: `Cost of ${rs(ac)} of air conditioners to the hotel, by room tariff`, cols: ['Room tariff per night', 'GST on the room (%)', 'GST paid on ACs (₹)', 'GST claimed back (₹)', 'Cost to the hotel (₹)'],
        text: `A room sold at up to ${rs(G.dayRate)} per night carries ${G.lowPct}% GST, and the hotel cannot claim back the GST on what it buys for those rooms. At ${rs(S.adr)} per night the guest pays ${rs(low)} of GST. Any GST on the furniture and equipment stays in the project cost, so the loan and your margin money must cover it.`,
        rows: [
          { cells: [`Up to ${rs(G.dayRate)}`, String(G.lowPct), fig(gst), '0', fig(ac + gst)] },
          { cells: [`Above ${rs(G.dayRate)}`, String(G.highPct), fig(gst), fig(gst), fig(ac)] }],
        note: `Air conditioners for ${S.rooms} rooms, quoted before GST and taxed at ${std}%. GST on constructing the building cannot be claimed at either tariff (CGST Act, section 17(5)). A hotel with some rooms above ${rs(G.dayRate)} and some at or below it can claim back only part of the GST.` },
      { id: 'dining', head: 'GST on the hotel’s restaurant', caption: 'GST rate on a restaurant inside a hotel', words: true, cols: ['Hotel', 'GST on food'],
        text: 'The rate depends on the hotel’s room tariffs in the previous financial year.',
        rows: [
          { cells: [`No room sold above ${rs(G.dayRate)} per night`, `${R.restaurantGst.standalonePct}%, without input tax credit.`] },
          { cells: [`Any room sold above ${rs(G.dayRate)} per night`, `${R.restaurantGst.specifiedPct}%, with input tax credit.`] },
          { cells: ['Hotel that opts in', `${R.restaurantGst.specifiedPct}%, with input tax credit, for the next financial year. The declaration is filed between 1 January and 31 March; a new hotel files it within 15 days of its GST application.`] }] },
      { id: 'stars', head: 'Star classification', caption: 'Ministry of Tourism approval of a hotel project and its star rating', words: true, cols: ['Stage', 'Timing and validity'],
        text: 'Classification by the Ministry of Tourism is voluntary. A project report should say whether the hotel will apply, because the star level decides room sizes and facilities, and so the cost.',
        rows: [
          { cells: ['Project approval', `Before the hotel opens. Valid for ${loan.projectYears} years.`] },
          { cells: ['Star rating', `Apply within ${loan.applyMonths} months of opening. Valid for ${loan.classYears} years.`] }] },
    ],
    faqs: [
      { q: 'How much does a 25-room hotel cost to build?', a: `A ${S.rooms}-room hotel costs about ${row.ownedCost} at 2026 illustrative prices, on land the owner already holds. In a leased building the same ${S.rooms} rooms cost ${row.leasedCost}, because the owner pays for the interiors and equipment but not the construction.` },
      { q: 'What occupancy does a hotel need to repay its loan?', a: `At 2026 illustrative prices, a ${S.rooms}-room hotel on the owner’s land must fill ${even.running.toFixed(1)}% of its rooms to cover the running costs, and ${even.withLoan.toFixed(1)}% to pay the EMI of ${rs(even.emi)} too. The calculator assumes ${S.occupancyPct}% occupancy through the year, though the monsoon months fall below that.` },
      { q: 'Can a hotel claim GST on furniture and equipment?', a: `Only for rooms sold above ${rs(G.dayRate)} per night, which carry ${G.highPct}% GST. Rooms at or below that carry ${G.lowPct}% GST with no input tax credit, and the hotel cannot choose the ${G.highPct}% rate for them. This has applied since 22-09-2025.` },
      { q: 'Can a hotel loan be taken without collateral?', a: `A bank may not take collateral on a loan of up to ${big(FREE)} to a micro or small enterprise. For a larger loan, CGTMSE can guarantee up to ${big(bankCap)} at a commercial bank and less at other institutions. A medium enterprise is not covered.` },
      { q: 'Does a hotel need a star rating to get a bank loan?', a: 'No. A star rating is voluntary. A bank looks at the approvals the hotel must hold, the cost and the occupancy it can expect. If your projections assume a star hotel’s tariff, state your plan to apply for the rating.' },
    ],
    source: 'Room GST: 56th GST Council, release of 03-09-2025 (PIB PRID 2163555) and its FAQs (PIB PRID 2167151); Notification No. 15/2025-Central Tax (Rate) of 17-09-2025, in force from 22-09-2025. Restaurant GST: Notification No. 05/2025-Central Tax (Rate) of 16-01-2025. Credit on construction: CGST Act, 2017, section 17(5)(c) and (d). Star classification: Ministry of Tourism guidelines for hotels. Collateral: RBI/2025-26/206 of 09-02-2026, para 4.1. Read on 29-12-2026.',
    cites: [GST_CITE, { text: 'PIB: questions on the 56th GST Council’s hotel and restaurant rates', href: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2167151' }, ROOM_CITE, PREMISES_CITE, { text: 'CGST Act, 2017, updated text', href: 'https://cbic-gst.gov.in/pdf/CGST-Act-Updated-30092020.pdf' }, { text: 'Ministry of Tourism: hotel classification guidelines', href: 'https://cdnbbsr.s3waas.gov.in/s371e09b16e21f7b6919bbfc43f6a5b2f0/uploads/2022/12/2022122196.pdf' }, ...MSE_CITES, PMEGP_CITE],
    siblings: [{ text: 'Restaurant project report', href: '/project-report/restaurant/' }, { text: 'MSME loan project report', href: '/project-report/msme-loan/' }, { text: 'CGTMSE project report', href: '/project-report/cgtmse/' }, { text: 'Term loan EMI calculator', href: '/repayment-schedule/term-loan-emi/' }],
  };
}

/* Restaurant -------------------------------------------------------------------------------------------------------- */
function restaurant(): IndustryAnswers {
  const S = RESTAURANT_START, rows = seatRows(FROM), row = pick(rows, (r) => r.seats === S.seats, 'the restaurant'), even = must(seatEven(S), 'the break-even'), F = R.fssai, five = R.restaurantGst.standalonePct;
  const d = dayOf(S), days = RESTAURANT_FACTS.openDays, year = d.sales * days, over = S.seats + 20, more = dayOf({ ...S, seats: over }).sales * days;
  const ac = pick(seatKit(S.seats), (x) => x.line === 'Air conditioning', 'the air conditioning').amount, tax = (n: number) => (n * std) / 100, small = pick(rows, (r) => r.seats === 20, 'the small restaurant');
  const lakh1 = big(100000);
  const need = more > F.registration.upTo && year <= F.registration.upTo;
  if (!need) throw new Error('the FSSAI example no longer crosses the registration limit');
  return {
    path: '/project-report/restaurant/',
    answer: `A bank checks three things in a restaurant project report: the cost of the fit-out and kitchen, the number of guests (covers) needed each day to pay for food, rent, staff and EMIs, and whether the cash left after tax covers the EMIs every year. Rent and most wages are due even on a quiet day, so a small fall in guests can turn a profit into a loss.\n\nGST also affects how much you need to borrow. A standalone restaurant, one outside a hotel, charges ${five}% GST and cannot claim input tax credit, so the GST it pays on its own purchases is a real cost. GST on kitchen equipment and interiors adds to the project cost. GST on commercial rent adds to every month’s expenses. A report that leaves out this GST asks for too small a loan.`,
    calc: 'Restaurant loan and DSCR calculator',
    tables: [
      { id: 'gst', head: 'GST in a restaurant’s costs', caption: `GST a ${S.seats}-seat restaurant pays and cannot claim back`, cols: ['Cost', 'Before GST (₹)', `GST at ${std}% (₹)`, 'Cost to the restaurant (₹)'],
        text: `Most businesses set off the GST they pay on purchases against the GST they collect. This is input tax credit. A standalone restaurant collects ${five}% GST on its bills without this credit, so the GST on its purchases stays a cost. Equipment priced at ${lakh1} costs ${rs(100000 + tax(100000))} with ${std}% GST, and the loan and margin money must cover the full amount. Enter the project cost and the monthly rent with GST included.`,
        rows: [{ cells: ['Air conditioning (one-time)', fig(ac), fig(tax(ac)), fig(ac + tax(ac))] }, { cells: ['Monthly rent', fig(d.rentMonth), fig(tax(d.rentMonth)), fig(d.rentMonth + tax(d.rentMonth))] }],
        note: `Over a year the GST on this rent alone is ${rs(tax(d.rentMonth) * 12)}. GST on commercial rent is ${R.rentGst.pct}% (SAC ${R.rentGst.sac}); for the rest, use the rates on your own quotations. The calculator adds no GST to the prices you enter.` },
      { id: 'fssai', head: 'FSSAI registration and licence', caption: 'FSSAI approval a food business needs by annual turnover, and its fee', cols: ['Annual turnover', 'Approval', 'Annual fee (₹)'],
        text: `The ${S.seats}-seat restaurant above sells ${rs(year)} per year, so a registration is enough. With ${over} seats, sales of ${rs(more)} would need a State licence.`,
        rows: [
          { cells: [`Up to ${big(F.registration.upTo)}`, 'Registration', fig(F.registration.fee)] },
          { cells: [`Above that, up to ${big(F.state.upTo)}`, 'State licence', fig(F.state.fee)] },
          { cells: [`Above ${big(F.state.upTo)}`, 'Central licence', fig(F.central.fee)] }],
        note: 'These limits apply from 01-04-2026. Before that a registration covered turnover of up to ₹12 lakh, and a State licence up to ₹20 crore. Registrations and licences issued from 01-04-2026 carry perpetual validity, and the annual fee can be paid for any number of years at once.' },
    ],
    faqs: [
      { q: 'How much does it cost to open a 60-seat restaurant?', a: `About ${row.cost} at 2026 illustrative prices, including the interiors, the kitchen and working capital to start. The bank lends ${row.loan} and the owner puts in ${row.own}. The rent deposit of ${rs(d.deposit)} is extra. A 20-seat place costs ${small.cost}.` },
      { q: 'How many guests a day does a restaurant need to break even?', a: `At ${S.seats} seats and a bill of ${rs(S.bill)}, ${even.running.toFixed(1)} guests a day cover the kitchen, rent and staff. To pay the EMI too, the restaurant needs ${even.withLoan.toFixed(1)}. The restaurant in the calculator above serves ${d.guests}.` },
      { q: 'Can a restaurant claim GST credit?', a: `Not at the ${five}% rate that applies to a restaurant outside a hotel. The GST on kitchen equipment, air conditioning and rent is a cost. A restaurant inside a hotel charges ${R.restaurantGst.specifiedPct}% and claims input tax credit only if the hotel sold a room above ${rs(R.hotelGst.dayRate)} a night in the previous financial year, or opted in.` },
      { q: 'Which FSSAI licence does a restaurant need?', a: `A registration at ${rs(F.registration.fee)} per year for turnover of up to ${big(F.registration.upTo)}, a State licence at ${rs(F.state.fee)} up to ${big(F.state.upTo)}, and a Central licence above that. Apply on the FoSCoS portal before you open.` },
      { q: 'Can a restaurant loan be taken without collateral?', a: `Yes, up to ${big(FREE)} from a bank, for a micro or small enterprise. The ${S.seats}-seat restaurant borrows more than that, so the bank can ask for security, or cover the loan with a CGTMSE guarantee: up to ${big(bankCap)} at a commercial bank.` },
    ],
    source: 'GST on restaurants: Notification No. 05/2025-Central Tax (Rate) of 16-01-2025; the standard rate: 56th GST Council, release of 03-09-2025 (PIB PRID 2163555). GST on commercial rent: Notification No. 11/2017-Central Tax (Rate), S. No. 16(iii), Heading 9972 (SAC 997212). FSSAI limits: FSSAI order of 13-03-2026; validity: FSSAI FAQ of 27-03-2026; fees: the licensing regulations, Schedule 3. Collateral: RBI/2025-26/206 of 09-02-2026, para 4.1. Read on 29-12-2026.',
    cites: [PREMISES_CITE, GST_CITE, RENT_CITE, { text: 'FSSAI: order of 13-03-2026 on turnover limits', href: 'https://fssai.gov.in/docs/food-law/advisory/69b4054bb6cd6Order%20dated%2013thMarch2026_Revised%20Turnover%20threshold.pdf' }, { text: 'FSSAI: questions on perpetual validity and fees, 27-03-2026', href: 'https://www.fssai.gov.in/upload/advisories/2026/03/69c6a23234827order_27032026.pdf' }, { text: 'FSSAI: licensing and registration regulations, with fees', href: 'https://www.fssai.gov.in/docs/food-law/regulations/Comp_Licensing_Registration_Version_III_04_12_2026.pdf' }, { text: 'FSSAI: FoSCoS portal to apply', href: 'https://foscos.fssai.gov.in/' }, ...MSE_CITES, PMEGP_CITE],
    siblings: [{ text: 'Hotel project report', href: '/project-report/hotel/' }, { text: 'Mudra loan project report', href: '/project-report/mudra/' }, { text: 'MSME loan project report', href: '/project-report/msme-loan/' }, { text: 'Business loan EMI calculator', href: '/repayment-schedule/business-loan-emi/' }],
  };
}

export const industryPages = (): IndustryAnswers[] => [dairy(), poultry(), hotel(), restaurant()];
export const industryPage = (path: string): IndustryAnswers => must(industryPages().find((p) => p.path === path), path);
