/**
 * CIBIL Fetching & Deterministic Repayment-History Excel Module — Cost, Compliance & ROI Model
 * Pure TypeScript, verified by an independent second computation (CLAUDE.md rule 15).
 * Run: node docs/studies/scripts/cibil-excel-model.ts
 */

const INR_PER_USD = 86;
const RAZORPAY_EFFECTIVE_RATE = 0.02 * 1.18; // 2% + 18% GST = 2.36% (razorpay.com/pricing, [READ])

// Empirical session averages from docs/BUDGETS.md (33 rows, [REPO])
const SESSION_BENCHMARKS = {
  S: { actualMeanSteps: 95.9, actualMeanAiHours: 0.43, estTokenCostUsd: 8 },
  M: { actualMeanSteps: 128.7, actualMeanAiHours: 0.57, estTokenCostUsd: 14 },
  L: { actualMeanSteps: 191.3, actualMeanAiHours: 0.84, estTokenCostUsd: 24 },
} as const;

type RowSize = keyof typeof SESSION_BENCHMARKS;

interface OptionSpec {
  id: '1' | '2' | '3';
  name: string;
  buildRows: Record<RowSize, number>;
  rahulHoursPerRow: number;
  externalLegalAuditBuildInr: number;
  upkeepRowsPerYr: Record<RowSize, number>;
  upkeepFounderHoursYr: number;
  fixedInfraAndAuditAnnualInr: number; // Cloud India VPC + CISA/VAPT + TSP base
  bureauPullCostPerPaidUnitYrInr: number; // API pull + retry/KYC per paid customer/yr
  freePreviewCostPerPaidUnitInr: number; // Zero for pure client-side Option 1!
}

const OPTIONS: OptionSpec[] = [
  {
    id: '1',
    name: 'Option 1: On-Device Deterministic CIBIL PDF -> 5-Sheet Excel (+ ELIG4 Bridge, Zero Fetch API)',
    buildRows: { S: 1, M: 3, L: 1 }, // PDF geom/pass, 36M DPD normalizer, xlsx.ts 5-sheet export, UI+ELIG4, fixtures
    rahulHoursPerRow: 2.0,
    externalLegalAuditBuildInr: 10_000, // Trademark notice / privacy text legal check; zero CISA/CICRA license
    upkeepRowsPerYr: { S: 2, M: 1, L: 0 }, // 2-3 annual CIBIL consumer/member PDF template tweaks
    upkeepFounderHoursYr: 24, // ~2 hrs/mo fixture triage & customer support
    fixedInfraAndAuditAnnualInr: 5_160, // Cloudflare Paid $5/mo shared; browser compute costs Rs 0
    bureauPullCostPerPaidUnitYrInr: 0, // Borrower/DSA brings FFCR or myCIBIL/Member PDF
    freePreviewCostPerPaidUnitInr: 0, // Deterministic client-side preview costs Rs 0 server tokens
  },
  {
    id: '2',
    name: 'Option 2: Consent-Based Live Fetch (RBI Para. 24 / DTC) + Mumbai Cloud + CISA Audit + Excel',
    buildRows: { S: 2, M: 5, L: 3 }, // Consent/OTP UI, PAN/KYC, Mumbai VPC DB, API/PDF normalizer, Excel, 6-mo purge
    rahulHoursPerRow: 2.5,
    externalLegalAuditBuildInr: 2_50_000, // Corporate/legal Para. 24 CIC due-diligence pack + pre-audit CISA prep
    upkeepRowsPerYr: { S: 2, M: 3, L: 1 }, // API schema drift, PDF fallback, consent/OTP edge cases, audit fixes
    upkeepFounderHoursYr: 120, // ~10 hrs/mo: CISA audit prep, "Consumer Not Found" tickets, API monitoring
    // CF Paid (5,160) + Mumbai RDS/Compute (48,000) + Annual CISA IS audit (1,50,000 [SEARCH]) + TSP base (60,000)
    fixedInfraAndAuditAnnualInr: 5_160 + 48_000 + 1_50_000 + 60_000,
    // Avg 2.5 pulls/yr incl. unpaid/failed retries at ~Rs 45/pull + PAN verification Rs 3/pull
    bureauPullCostPerPaidUnitYrInr: Math.round(2.5 * 45 + 3),
    freePreviewCostPerPaidUnitInr: 0, // Never give free live bureau pulls on backend!
  },
  {
    id: '3',
    name: 'Option 3: B2B Lender-Credential / BYO-API Multi-Bureau SaaS (TUEF/XML/JSON/PDF -> Excel/CAM)',
    buildRows: { S: 2, M: 7, L: 6 }, // Multi-tenant KMS, 4-bureau JSON/XML/TUEF + Commercial CCR parsers, batch queues, CAM
    rahulHoursPerRow: 3.0,
    externalLegalAuditBuildInr: 2_00_000, // B2B Outsourcing MSA, CERT-In VAPT setup, enterprise DPDP addendum
    upkeepRowsPerYr: { S: 3, M: 4, L: 2 }, // Multi-bureau TUEF/XML/Commercial schema changes + custom Excel formats
    upkeepFounderHoursYr: 240, // ~20 hrs/mo: NBFC/DSA onboarding, custom Excel columns, VAPT remediation
    // CF Paid (5,160) + Mumbai HA Postgres/Queues (90,000) + Annual CERT-In VAPT (80,000 [SEARCH])
    fixedInfraAndAuditAnnualInr: 5_160 + 90_000 + 80_000,
    bureauPullCostPerPaidUnitYrInr: 0, // Lender brings own CIC/TSP API credentials & pays bureau directly
    freePreviewCostPerPaidUnitInr: 20, // Sandboxed onboarding trials / support compute
  },
];

interface ScenarioSpec {
  label: 'Conservative' | 'Base' | 'Optimistic';
  // Paid customers/firms per year (Note: Opt 1 & 2 = individual/DSA/CA packs; Opt 3 = B2B NBFC/DSA seats)
  y1Users: Record<'1' | '2' | '3', number>;
  y2Users: Record<'1' | '2' | '3', number>;
  y3Users: Record<'1' | '2' | '3', number>;
  // Annual revenue ex-GST per paid customer/account (anchored to StatementIQ Rs 99-499/report & Precisa Rs 14k/yr)
  arpuExGstInr: Record<'1' | '2' | '3', number>;
}

const SCENARIOS: ScenarioSpec[] = [
  {
    label: 'Conservative',
    y1Users: { '1': 180, '2': 140, '3': 6 },
    y2Users: { '1': 450, '2': 320, '3': 14 },
    y3Users: { '1': 900, '2': 600, '3': 24 },
    arpuExGstInr: { '1': 650, '2': 900, '3': 24_000 },
  },
  {
    label: 'Base',
    y1Users: { '1': 450, '2': 300, '3': 12 },
    y2Users: { '1': 1_200, '2': 750, '3': 28 },
    y3Users: { '1': 2_500, '2': 1_500, '3': 50 },
    arpuExGstInr: { '1': 950, '2': 1_200, '3': 36_000 },
  },
  {
    label: 'Optimistic',
    y1Users: { '1': 950, '2': 650, '3': 22 },
    y2Users: { '1': 2_600, '2': 1_700, '3': 52 },
    y3Users: { '1': 5_200, '2': 3_400, '3': 95 },
    arpuExGstInr: { '1': 1_250, '2': 1_500, '3': 48_000 },
  },
];

function sumRows(rows: Record<RowSize, number>) {
  let steps = 0;
  let aiHours = 0;
  let tokenUsd = 0;
  let totalRows = 0;
  for (const s of ['S', 'M', 'L'] as RowSize[]) {
    const n = rows[s];
    totalRows += n;
    steps += n * SESSION_BENCHMARKS[s].actualMeanSteps;
    aiHours += n * SESSION_BENCHMARKS[s].actualMeanAiHours;
    tokenUsd += n * SESSION_BENCHMARKS[s].estTokenCostUsd;
  }
  return {
    totalRows,
    steps: Math.round(steps),
    aiHours: Math.round(aiHours * 10) / 10,
    tokenUsd,
    tokenInr: tokenUsd * INR_PER_USD,
  };
}

function buildProfile(opt: OptionSpec) {
  const b = sumRows(opt.buildRows);
  const u = sumRows(opt.upkeepRowsPerYr);
  const rahulBuildHours = Math.round(b.totalRows * opt.rahulHoursPerRow * 10) / 10;
  const totalBuildCashInr = b.tokenInr + opt.externalLegalAuditBuildInr;
  const totalUpkeepHoursYr = Math.round((u.aiHours + opt.upkeepFounderHoursYr) * 10) / 10;
  const totalUpkeepFixedInr = opt.fixedInfraAndAuditAnnualInr + u.tokenInr;
  return { b, u, rahulBuildHours, totalBuildCashInr, totalUpkeepHoursYr, totalUpkeepFixedInr };
}

function runScenario(opt: OptionSpec, sc: ScenarioSpec) {
  const bp = buildProfile(opt);
  const arpu = sc.arpuExGstInr[opt.id];
  const pgFeePerUser = arpu * 1.18 * RAZORPAY_EFFECTIVE_RATE;
  const varCostPerUser = pgFeePerUser + opt.bureauPullCostPerPaidUnitYrInr + opt.freePreviewCostPerPaidUnitInr;
  const contributionPerUser = arpu - varCostPerUser;
  const breakEvenUsers = contributionPerUser > 0 ? Math.ceil(bp.totalUpkeepFixedInr / contributionPerUser) : Infinity;

  const usersByYear = [sc.y1Users[opt.id], sc.y2Users[opt.id], sc.y3Users[opt.id]];
  const years = usersByYear.map((users, idx) => {
    const rev = users * arpu;
    const varCost = users * varCostPerUser;
    const ebitda = rev - varCost - bp.totalUpkeepFixedInr;
    return { year: idx + 1, users, rev, varCost, ebitda };
  });

  const rev3Y = years.reduce((s, y) => s + y.rev, 0);
  const ebitda3Y = years.reduce((s, y) => s + y.ebitda, 0);
  const netCash3Y = ebitda3Y - bp.totalBuildCashInr;
  const founderHours3Y = bp.rahulBuildHours + 3 * opt.upkeepFounderHoursYr;
  const returnPerFounderHour = Math.round(netCash3Y / founderHours3Y);
  const cum1 = years[0].ebitda;
  const cum2 = cum1 + years[1].ebitda;
  const cum3 = cum2 + years[2].ebitda;
  const paybackMonths =
    cum1 >= bp.totalBuildCashInr && years[0].ebitda > 0
      ? Math.round((bp.totalBuildCashInr / (years[0].ebitda / 12)) * 10) / 10
      : cum2 >= bp.totalBuildCashInr && years[1].ebitda > 0
        ? Math.round((12 + (bp.totalBuildCashInr - cum1) / (years[1].ebitda / 12)) * 10) / 10
        : cum3 >= bp.totalBuildCashInr && years[2].ebitda > 0
          ? Math.round((24 + (bp.totalBuildCashInr - cum2) / (years[2].ebitda / 12)) * 10) / 10
          : Infinity;

  return { bp, arpu, varCostPerUser, contributionPerUser, breakEvenUsers, years, rev3Y, ebitda3Y, netCash3Y, founderHours3Y, returnPerFounderHour, paybackMonths };
}

// Independent second calculation (CLAUDE.md rule 15)
function verifySecondWay() {
  for (const opt of OPTIONS) {
    const bp = buildProfile(opt);
    const checkBuildUsd =
      opt.buildRows.S * 8 + opt.buildRows.M * 14 + opt.buildRows.L * 24;
    if (checkBuildUsd !== bp.b.tokenUsd) {
      throw new Error(`Build token check failed for ${opt.id}`);
    }
    const checkFixedUpkeep =
      opt.fixedInfraAndAuditAnnualInr +
      (opt.upkeepRowsPerYr.S * 8 + opt.upkeepRowsPerYr.M * 14 + opt.upkeepRowsPerYr.L * 24) * 86;
    if (checkFixedUpkeep !== bp.totalUpkeepFixedInr) {
      throw new Error(`Fixed upkeep check failed for ${opt.id}`);
    }

    for (const sc of SCENARIOS) {
      const res = runScenario(opt, sc);
      const arpu = sc.arpuExGstInr[opt.id];
      const users3Y = sc.y1Users[opt.id] + sc.y2Users[opt.id] + sc.y3Users[opt.id];
      const pgTotal = users3Y * arpu * 1.18 * 0.02 * 1.18;
      const unitVarTotal = users3Y * (opt.bureauPullCostPerPaidUnitYrInr + opt.freePreviewCostPerPaidUnitInr);
      const directNetCash =
        users3Y * arpu - pgTotal - unitVarTotal - 3 * bp.totalUpkeepFixedInr - bp.totalBuildCashInr;
      if (Math.abs(directNetCash - res.netCash3Y) > 1e-6) {
        throw new Error(`3Y Net Cash mismatch for Option ${opt.id} / ${sc.label}: ${directNetCash} vs ${res.netCash3Y}`);
      }
    }
  }
}

verifySecondWay();

const fmt = (n: number) => (Number.isFinite(n) ? `₹${Math.round(n).toLocaleString('en-IN')}` : 'Never');

console.log('=== BUILD, COMPLIANCE & UPKEEP SUMMARY ===\n');
for (const opt of OPTIONS) {
  const bp = buildProfile(opt);
  console.log(opt.name);
  console.log(`  Rows: ${bp.b.totalRows} (${opt.buildRows.S}S/${opt.buildRows.M}M/${opt.buildRows.L}L) | Steps: ~${bp.b.steps} | AI: ${bp.b.aiHours}h | Founder: ${bp.rahulBuildHours}h`);
  console.log(`  Build Cash Outlay: Tokens $${bp.b.tokenUsd} (${fmt(bp.b.tokenInr)}) + Legal/Audit ${fmt(opt.externalLegalAuditBuildInr)} = ${fmt(bp.totalBuildCashInr)}`);
  console.log(`  Annual Upkeep: ${bp.totalUpkeepHoursYr} hrs/yr (${opt.upkeepFounderHoursYr}h founder) | Infra/Audit ${fmt(opt.fixedInfraAndAuditAnnualInr)} + Tokens ${fmt(bp.u.tokenInr)} = ${fmt(bp.totalUpkeepFixedInr)}/yr\n`);
}

console.log('=== 3-YEAR RETURNS BY SCENARIO ===');
for (const sc of SCENARIOS) {
  console.log(`\n--- ${sc.label} Scenario ---`);
  for (const opt of OPTIONS) {
    const r = runScenario(opt, sc);
    console.log(
      `  Opt ${opt.id} (ARPU ${fmt(r.arpu)} | CM ${fmt(r.contributionPerUser)}/u | BE ${r.breakEvenUsers}u | Payback ${Number.isFinite(r.paybackMonths) ? `${r.paybackMonths} mo` : '>36 mo'}):`
    );
    console.log(`    Y1 (${r.years[0].users}u): Rev ${fmt(r.years[0].rev)} | EBITDA ${fmt(r.years[0].ebitda)}`);
    console.log(`    Y3 (${r.years[2].users}u): Rev ${fmt(r.years[2].rev)} | EBITDA ${fmt(r.years[2].ebitda)}`);
    console.log(
      `    3Y Total: Rev ${fmt(r.rev3Y)} | Net Cash After Build ${fmt(r.netCash3Y)} | Founder ${r.founderHours3Y}h => ${fmt(r.returnPerFounderHour)}/hr`
    );
  }
}
console.log('\nAll independent cross-checks passed.');
