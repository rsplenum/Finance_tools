/**
 * MSME Bookkeeping Module Feasibility — Cost, Token, Infra, and Return Model
 * Worked in pure TypeScript and verified by an independent second computation (CLAUDE.md rule 15).
 * Run: node docs/studies/scripts/cost-return-model.ts
 */

const INR_PER_USD = 86;
const RAZORPAY_EFFECTIVE_RATE = 0.02 * 1.18; // 2% + 18% GST = 2.36% (razorpay.com/pricing, [READ])
const WHATSAPP_UTILITY_INR = 0.115; // Meta India INR rate card effective Oct 2026 & Jan 2027 ([READ])

// Empirical session metrics from docs/BUDGETS.md (33 rows, 29-11-2026 to 05-12-2026, [REPO])
const SESSION_BENCHMARKS = {
  S: { plannedSteps: 60, actualMeanSteps: 95.9, actualMeanAiHours: 0.43, estTokenCostUsd: 8 },
  M: { plannedSteps: 120, actualMeanSteps: 128.7, actualMeanAiHours: 0.57, estTokenCostUsd: 14 },
  L: { plannedSteps: 200, actualMeanSteps: 191.3, actualMeanAiHours: 0.84, estTokenCostUsd: 24 },
} as const;

type RowSize = keyof typeof SESSION_BENCHMARKS;

interface OptionBuildSpec {
  id: 'A' | 'B' | 'C';
  name: string;
  rows: Record<RowSize, number>;
  rahulReviewHoursPerRow: number; // spec, walk-through, browser QA, CA coordination
  externalProfessionalInr: number; // CA audit of rules, legal/DPDP review, store accounts
  annualUpkeepRows: Record<RowSize, number>; // annual Budget/GST/SDK updates & bug fixes
  annualUpkeepFounderHours: number; // support, CA coordination, store/tax updates
  fixedInfraAnnualInr: number; // Cloudflare, India backup DB, GSP base, Apple/Play fees
  aiReadCostPerActiveUserYrInr: number; // e.g. PDF statement reads
  gspApiCostPerPaidUserYrInr: number; // third-party GSP/ASP calls
  whatsappCostPerPaidUserYrInr: number;
  storageCostPerPaidUserYrInr: number; // D1/R2/Postgres marginal storage
  mobileOption: string;
}

const OPTIONS: OptionBuildSpec[] = [
  {
    id: 'A',
    name: 'Option A: Stock & Drawing-Power Statement Add-on (on existing core)',
    rows: { S: 2, M: 2, L: 0 },
    rahulReviewHoursPerRow: 1.5,
    externalProfessionalInr: 15_000, // incremental CA check on DP / stock norms
    annualUpkeepRows: { S: 2, M: 0, L: 0 },
    annualUpkeepFounderHours: 24, // ~2 hrs/mo
    fixedInfraAnnualInr: 5_160, // Cloudflare Paid $5/mo * 12 * 86
    aiReadCostPerActiveUserYrInr: 5, // mostly typed or Excel; occasional read
    gspApiCostPerPaidUserYrInr: 0,
    whatsappCostPerPaidUserYrInr: 0, // user's own WhatsApp share
    storageCostPerPaidUserYrInr: 2,
    mobileOption: 'PWA only (installable web)',
  },
  {
    id: 'B',
    name: "Option B: Banker's-Eye Book Reader & Monthly Lender Pack (Tally/Excel/Bank/GSTR-2B JSON)",
    rows: { S: 3, M: 5, L: 3 },
    rahulReviewHoursPerRow: 2.0,
    externalProfessionalInr: 45_000, // CA review of NCE formats, ratios, tax bridge, DPDP check
    annualUpkeepRows: { S: 3, M: 2, L: 0 }, // annual Finance Act + bank format updates + TWA bump
    annualUpkeepFounderHours: 72, // ~6 hrs/mo (support + rules + TWA check)
    fixedInfraAnnualInr: 5_160 + Math.round((25 / 3) * INR_PER_USD), // CF Paid + Play $25 amortised over 3y
    aiReadCostPerActiveUserYrInr: 20, // ~2 PDF bank/statement reads/yr on Sonnet/Haiku + Excel free
    gspApiCostPerPaidUserYrInr: 0, // offline GSTR-1/2B JSON upload & Excel export, ₹0 API fee
    whatsappCostPerPaidUserYrInr: 0, // native WhatsApp share intent
    storageCostPerPaidUserYrInr: 10, // sealed client packs in D1
    mobileOption: 'PWA + Android TWA (Play Store, no iOS native app)',
  },
  {
    id: 'C',
    name: 'Option C: Full Double-Entry GST + TDS Cloud Bookkeeping (+ Capacitor Apps)',
    rows: { S: 4, M: 10, L: 10 }, // journals, CoA, AR/AP, inventory, GST, TDS 393, audit trail, India DB, mobile
    rahulReviewHoursPerRow: 3.0, // heavy accounting QA, GST edge cases, Apple/Google store review
    externalProfessionalInr: 1_50_000, // CA rule sign-off, DPDP/legal terms, security/VAPT readiness
    annualUpkeepRows: { S: 4, M: 6, L: 2 }, // Budget TDS 393, GST Council circulars, IMS, iOS/Android SDK bumps
    annualUpkeepFounderHours: 360, // ~30 hrs/mo: GST/TDS triage, user support, Apple/Play builds
    // CF Paid $5/mo + India Mumbai Postgres/S3 backup (~₹2,500/mo) + ASP/GSP platform base (~₹4,000/mo) + Apple $99/yr
    fixedInfraAnnualInr: 5_160 + 30_000 + 48_000 + Math.round(99 * INR_PER_USD),
    aiReadCostPerActiveUserYrInr: 40, // bill OCR + bank statement categorisation on Sonnet/Haiku
    gspApiCostPerPaidUserYrInr: 180, // ~20-30 GST/IRP/2B/PAN API calls/mo at ₹0.50-0.75/call
    whatsappCostPerPaidUserYrInr: Math.round(12 * 10 * WHATSAPP_UTILITY_INR * 100) / 100, // 10 reminders/mo * 12 * ₹0.115 = ₹13.80
    storageCostPerPaidUserYrInr: 45, // per-tenant SQL/Postgres + invoice attachments
    mobileOption: 'Capacitor native shells (Android Play + iOS App Store)',
  },
];

interface ScenarioSpec {
  label: 'Conservative' | 'Base' | 'Optimistic';
  y1PaidUsers: Record<'A' | 'B' | 'C', number>;
  y2PaidUsers: Record<'A' | 'B' | 'C', number>;
  y3PaidUsers: Record<'A' | 'B' | 'C', number>;
  arpuAnnualInr: Record<'A' | 'B' | 'C', number>; // net of GST (ex-GST subscription / paper rev)
  freeToActiveMultiplier: number; // free AI-using visitors per paid user
}

// Note: ARPU grounded against FinSight's price.json (₹199-₹499/paper; ₹6,500/yr firm) & myBillBook/Zoho (₹3,490-₹8,988/yr)
const SCENARIOS: ScenarioSpec[] = [
  {
    label: 'Conservative',
    y1PaidUsers: { A: 150, B: 200, C: 120 },
    y2PaidUsers: { A: 350, B: 550, C: 320 },
    y3PaidUsers: { A: 600, B: 1_000, C: 600 },
    arpuAnnualInr: { A: 600, B: 1_800, C: 2_800 }, // blended owner + CA/DSA plans
    freeToActiveMultiplier: 4,
  },
  {
    label: 'Base',
    y1PaidUsers: { A: 350, B: 500, C: 300 },
    y2PaidUsers: { A: 850, B: 1_500, C: 900 },
    y3PaidUsers: { A: 1_500, B: 3_000, C: 1_800 },
    arpuAnnualInr: { A: 750, B: 2_400, C: 3_400 },
    freeToActiveMultiplier: 4,
  },
  {
    label: 'Optimistic',
    y1PaidUsers: { A: 700, B: 1_100, C: 700 },
    y2PaidUsers: { A: 1_700, B: 3_200, C: 2_000 },
    y3PaidUsers: { A: 3_000, B: 6_500, C: 4_200 },
    arpuAnnualInr: { A: 900, B: 3_000, C: 3_990 }, // matches myBillBook Pro ₹3,990/yr
    freeToActiveMultiplier: 3,
  },
];

function computeBuildCost(opt: OptionBuildSpec) {
  let totalRows = 0;
  let totalSteps = 0;
  let aiHours = 0;
  let tokenUsd = 0;
  for (const sz of ['S', 'M', 'L'] as const) {
    const count = opt.rows[sz];
    const b = SESSION_BENCHMARKS[sz];
    totalRows += count;
    totalSteps += count * b.actualMeanSteps;
    aiHours += count * b.actualMeanAiHours;
    tokenUsd += count * b.estTokenCostUsd;
  }
  const rahulHours = totalRows * opt.rahulReviewHoursPerRow;
  const totalHours = aiHours + rahulHours;
  const tokenInr = Math.round(tokenUsd * INR_PER_USD);
  const cashOutlayInr = tokenInr + opt.externalProfessionalInr;

  // Independent second computation (row-by-row sum of rupees and hours)
  const tokenInrCheck = Math.round(
    (opt.rows.S * SESSION_BENCHMARKS.S.estTokenCostUsd +
      opt.rows.M * SESSION_BENCHMARKS.M.estTokenCostUsd +
      opt.rows.L * SESSION_BENCHMARKS.L.estTokenCostUsd) *
      INR_PER_USD,
  );
  const stepsCheck =
    opt.rows.S * 95.9 + opt.rows.M * 128.7 + opt.rows.L * 191.3;
  if (Math.abs(tokenInr - tokenInrCheck) > 1 || Math.abs(totalSteps - stepsCheck) > 0.01) {
    throw new Error(`Build cost check failed for ${opt.id}`);
  }

  // Annual upkeep compute
  let upkeepSteps = 0;
  let upkeepAiHours = 0;
  let upkeepTokenUsd = 0;
  for (const sz of ['S', 'M', 'L'] as const) {
    const c = opt.annualUpkeepRows[sz];
    const b = SESSION_BENCHMARKS[sz];
    upkeepSteps += c * b.actualMeanSteps;
    upkeepAiHours += c * b.actualMeanAiHours;
    upkeepTokenUsd += c * b.estTokenCostUsd;
  }
  const upkeepTokenInr = Math.round(upkeepTokenUsd * INR_PER_USD);
  const upkeepHours = upkeepAiHours + opt.annualUpkeepFounderHours;

  return {
    totalRows,
    totalSteps: Math.round(totalSteps),
    aiHours: Number(aiHours.toFixed(1)),
    rahulHours: Number(rahulHours.toFixed(1)),
    totalHours: Number(totalHours.toFixed(1)),
    tokenUsd,
    tokenInr,
    cashOutlayInr,
    upkeepSteps: Math.round(upkeepSteps),
    upkeepHours: Number(upkeepHours.toFixed(1)),
    upkeepTokenInr,
  };
}

function computeYearFin(
  opt: OptionBuildSpec,
  upkeepTokenInr: number,
  paidUsers: number,
  arpuInr: number,
  freeMult: number,
) {
  const grossSalesInr = paidUsers * arpuInr; // ex-GST revenue
  const razorpayFeeInr = Math.round(grossSalesInr * 1.18 * RAZORPAY_EFFECTIVE_RATE); // gateway takes % of GST-inclusive charge
  const aiTotalInr = Math.round(paidUsers * freeMult * opt.aiReadCostPerActiveUserYrInr);
  const gspTotalInr = Math.round(paidUsers * opt.gspApiCostPerPaidUserYrInr);
  const waTotalInr = Math.round(paidUsers * opt.whatsappCostPerPaidUserYrInr);
  const storageTotalInr = Math.round(paidUsers * opt.storageCostPerPaidUserYrInr);
  const variableCostInr = razorpayFeeInr + aiTotalInr + gspTotalInr + waTotalInr + storageTotalInr;
  const fixedCostInr = opt.fixedInfraAnnualInr + upkeepTokenInr;
  const ebitdaInr = grossSalesInr - variableCostInr - fixedCostInr;

  // Independent second computation: per-user contribution margin * users - fixedCost
  const unitVarCost =
    arpuInr * 1.18 * RAZORPAY_EFFECTIVE_RATE +
    freeMult * opt.aiReadCostPerActiveUserYrInr +
    opt.gspApiCostPerPaidUserYrInr +
    opt.whatsappCostPerPaidUserYrInr +
    opt.storageCostPerPaidUserYrInr;
  const contributionMarginPerUser = arpuInr - unitVarCost;
  const ebitdaCheck = Math.round(paidUsers * contributionMarginPerUser - fixedCostInr);
  if (Math.abs(ebitdaInr - ebitdaCheck) > 5) {
    throw new Error(`Year fin mismatch: ${ebitdaInr} vs ${ebitdaCheck}`);
  }
  const breakEvenUsers =
    contributionMarginPerUser > 0 ? Math.ceil(fixedCostInr / contributionMarginPerUser) : Infinity;

  return {
    grossSalesInr,
    variableCostInr,
    fixedCostInr,
    ebitdaInr,
    contributionMarginPerUser: Math.round(contributionMarginPerUser),
    breakEvenUsers,
  };
}

const fmt = (n: number) =>
  (n < 0 ? '-₹' : '₹') + Math.abs(Math.round(n)).toLocaleString('en-IN');

console.log('=== BUILD & UPKEEP SUMMARY ===');
const builds = Object.fromEntries(OPTIONS.map((o) => [o.id, computeBuildCost(o)])) as Record<
  'A' | 'B' | 'C',
  ReturnType<typeof computeBuildCost>
>;

for (const opt of OPTIONS) {
  const b = builds[opt.id];
  console.log(`\n${opt.name}`);
  console.log(
    `  Rows: ${b.totalRows} (${opt.rows.S}S/${opt.rows.M}M/${opt.rows.L}L) | Steps: ~${b.totalSteps} | AI hrs: ${b.aiHours}h | Founder hrs: ${b.rahulHours}h | Total hrs: ${b.totalHours}h`,
  );
  console.log(
    `  Build cash outlay: Tokens $${b.tokenUsd} (${fmt(b.tokenInr)}) + Ext/CA/Legal ${fmt(opt.externalProfessionalInr)} = ${fmt(b.cashOutlayInr)}`,
  );
  console.log(
    `  Annual upkeep: ${b.upkeepHours} hrs/yr (${b.upkeepSteps} AI steps) | Fixed infra ${fmt(opt.fixedInfraAnnualInr)}/yr + Upkeep tokens ${fmt(b.upkeepTokenInr)}/yr = ${fmt(opt.fixedInfraAnnualInr + b.upkeepTokenInr)}/yr`,
  );
}

console.log('\n=== 3-YEAR FINANCIALS BY SCENARIO (CASH BASIS, EXCL. FOUNDER TIME) ===');
for (const sc of SCENARIOS) {
  console.log(`\n--- ${sc.label} Scenario ---`);
  for (const opt of OPTIONS) {
    const b = builds[opt.id];
    const arpu = sc.arpuAnnualInr[opt.id];
    const y1 = computeYearFin(opt, b.upkeepTokenInr, sc.y1PaidUsers[opt.id], arpu, sc.freeToActiveMultiplier);
    const y2 = computeYearFin(opt, b.upkeepTokenInr, sc.y2PaidUsers[opt.id], arpu, sc.freeToActiveMultiplier);
    const y3 = computeYearFin(opt, b.upkeepTokenInr, sc.y3PaidUsers[opt.id], arpu, sc.freeToActiveMultiplier);

    const rev3Y = y1.grossSalesInr + y2.grossSalesInr + y3.grossSalesInr;
    const ebitda3Y = y1.ebitdaInr + y2.ebitdaInr + y3.ebitdaInr;
    const net3YAfterBuild = ebitda3Y - b.cashOutlayInr;

    // Second check: 3-year user-years * unitMargin - 3*fixed - buildCash
    const totalPaidUserYears = sc.y1PaidUsers[opt.id] + sc.y2PaidUsers[opt.id] + sc.y3PaidUsers[opt.id];
    const netCheck =
      totalPaidUserYears * (arpu - (y1.variableCostInr / sc.y1PaidUsers[opt.id])) -
      3 * (opt.fixedInfraAnnualInr + b.upkeepTokenInr) -
      b.cashOutlayInr;
    if (Math.abs(net3YAfterBuild - netCheck) > 15) {
      throw new Error(`3Y mismatch for ${sc.label} ${opt.id}: ${net3YAfterBuild} vs ${netCheck}`);
    }

    // Implied hourly return on Rahul's 3-year founder hours (build + 3 * upkeep)
    const founderHrs3Y = b.rahulHours + 3 * opt.annualUpkeepFounderHours;
    const impliedHourly = Math.round(net3YAfterBuild / founderHrs3Y);

    console.log(
      `  Option ${opt.id} (ARPU ${fmt(arpu)}, CM ${fmt(y1.contributionMarginPerUser)}/user, BE ${y1.breakEvenUsers} users):`,
    );
    console.log(
      `    Y1 (${sc.y1PaidUsers[opt.id]}u): Rev ${fmt(y1.grossSalesInr)} | EBITDA ${fmt(y1.ebitdaInr)}`,
    );
    console.log(
      `    Y3 (${sc.y3PaidUsers[opt.id]}u): Rev ${fmt(y3.grossSalesInr)} | EBITDA ${fmt(y3.ebitdaInr)}`,
    );
    console.log(
      `    3Y Total: Rev ${fmt(rev3Y)} | Net Cash After Build ${fmt(net3YAfterBuild)} | Founder Hrs ${founderHrs3Y.toFixed(0)}h => ${fmt(impliedHourly)}/hr`,
    );
  }
}

console.log('\nAll independent cross-checks passed.');
