import { describe, expect, it } from 'vitest';
import { DSCR_LINKS, dscrMisfits, taxBand } from '../engine/dscr-links';

// Linked fields on the DSCR (MODE2c, UX-39 as a class). Every expected figure is worked by hand from engine/data/tax.json
// (tax year 2026-27) and ratios.json (term.shortestMonths 12), never read back from the module under test:
//   firm: 30% slab, no surcharge to ₹1 Cr, 12% above, cess 4%: 30 × 1.04 = 31.2; 30 × 1.12 × 1.04 = 34.944
//   company (115BAA, s.200): 22% with 10% surcharge from the first rupee, cess 4%: 22 × 1.10 × 1.04 = 25.168 (one rate)
//   company at 25%: 25 × 1.04 = 26; 25 × 1.12 × 1.04 = 29.12. Company at 30%: 31.2 to 34.944, as the firm.
//   a company with no regime given: the lowest and highest of the three, 25.168 to 34.944
//   proprietor: first slab nil, 0; the new regime's top 30 × 1.25 × 1.04 = 39, the old regime's (tax.json highest) 30 × 1.37 × 1.04 = 42.744, the higher
const near = (got: { low: number; high: number } | undefined, low: number, high: number) => {
  expect(got?.low).toBeCloseTo(low, 9);
  expect(got?.high).toBeCloseTo(high, 9);
};

describe('the DSCR links', () => {
  it('names what follows each answer', () => {
    expect(DSCR_LINKS.borrower).toEqual(['tax']);
    expect(DSCR_LINKS.years).toEqual(['holiday', 'emi']);
    expect(DSCR_LINKS.rate).toEqual(['emi']);
  });

  it('gives the tax each borrower pays, surcharge and cess in', () => {
    near(taxBand('firm'), 31.2, 34.944);
    near(taxBand('company', 'company-25'), 26, 29.12);
    near(taxBand('company', 'company-30'), 31.2, 34.944);
    near(taxBand('company'), 25.168, 34.944);
    near(taxBand('proprietor'), 0, 42.744);
    expect(taxBand('nobody')).toBeUndefined();
  });
});

describe('the DSCR misfits', () => {
  it('says nothing for a case that fits, or one with nothing typed over the tax', () => {
    expect(dscrMisfits({ borrower: 'firm', taxTyped: [31.2], tenureMonths: 60, holidayMonths: 6 })).toEqual([]);
    expect(dscrMisfits({ borrower: 'proprietor', tenureMonths: 60, holidayMonths: 48 })).toEqual([]);
    expect(dscrMisfits({})).toEqual([]);
  });

  it('flags a flat rate typed for a firm that a company on the concessional rate pays', () => {
    const [m] = dscrMisfits({ borrower: 'firm', taxTyped: [25.17] });
    expect(m.field).toBe('tax');
    expect(m.take).toEqual({ tax: 'borrower' });
    expect(m.fits).toEqual({ low: 31.2, high: 34.94, unit: '%' });
    expect(m.why).toBe('25.17% is below what a partnership firm or LLP pays: 31.2% to 34.94%, including surcharge and cess.');
    expect(m.takeText).toBe('Tax it as a partnership firm or LLP');
  });

  it('flags any one of the yearly rates that falls outside, and a rate above a proprietor\'s top', () => {
    expect(dscrMisfits({ borrower: 'company', regime: 'company-25', taxTyped: [26, 29.12, 30] })[0].why).toMatch(/^30% is above what a company pays: 26% to 29\.12%/);
    expect(dscrMisfits({ borrower: 'proprietor', taxTyped: [40] })).toEqual([]);
    expect(dscrMisfits({ borrower: 'proprietor', taxTyped: [45] })[0].why).toMatch(/^45% is above what a proprietor pays: 0% to 42\.74%/);
  });

  it('lets a company with no regime given type any of the three regimes\' rates', () => {
    expect(dscrMisfits({ borrower: 'company', taxTyped: [34.944] })).toEqual([]);
    expect(dscrMisfits({ borrower: 'company', taxTyped: [25] })[0].fits).toEqual({ low: 25.17, high: 34.94, unit: '%' });
  });

  it('flags a moratorium that leaves less than a year of instalments, and offers the longest that fits', () => {
    // 36 months with a 30-month holiday leaves 6 to repay; 36 − 12 = 24 fits.
    const [m] = dscrMisfits({ tenureMonths: 36, holidayMonths: 30 });
    expect(m.field).toBe('holiday');
    expect(m.take).toEqual({ holiday: 24 });
    expect(m.fits).toEqual({ low: 0, high: 24, unit: 'months' });
    expect(m.takeText).toBe('Use 24 months');
    // Exactly a year left fits.
    expect(dscrMisfits({ tenureMonths: 36, holidayMonths: 24 })).toEqual([]);
    // A tenure of a year or less fits no holiday at all.
    const [none] = dscrMisfits({ tenureMonths: 12, holidayMonths: 12 });
    expect(none.take).toEqual({ holiday: 0 });
    expect(none.takeText).toBe('No moratorium');
    expect(none.why).toMatch(/leaves no months to repay/);
  });

  it('lists the tax before the moratorium, the order the walk asks them', () => {
    expect(dscrMisfits({ borrower: 'firm', taxTyped: [20], tenureMonths: 24, holidayMonths: 18 }).map((m) => m.field)).toEqual(['tax', 'holiday']);
  });
});

describe('on the page: the links read from the case, and each tap', async () => {
  const { frontDoor, misfitsOf, takeMisfit, changeLoan } = await import('../site/src/dscr/model');
  const { writeFact } = await import('../site/src/dscr/worked');
  const firm = writeFact(frontDoor('2026-10'), 'borrower', 'firm');
  const own = { ...firm, modes: { ...firm.modes, taxPct: 'same' as const }, cells: { ...firm.cells, taxPct: ['25'] } };

  it('flags a typed rate outside the band of who borrows; saying who borrows again sets the tax in one tap', () => {
    expect(firm.modes.taxPct).toBe('borrower');
    expect(misfitsOf(firm)).toEqual([]);
    // A firm pays 31.2% to 34.944% (30%, the 12% surcharge above ₹1 crore, 4% cess): 25% typed is below it.
    expect(misfitsOf(own)[0].why).toBe('25% is below what a partnership firm or LLP pays: 31.2% to 34.94%, including surcharge and cess.');
    const taken = takeMisfit(own, misfitsOf(own)[0]);
    expect(taken.modes.taxPct).toBe('borrower');
    expect(misfitsOf(taken)).toEqual([]);
    // Who borrows sets the tax for every year in one tap (the site check's rule): a change of borrower takes the band.
    const co = writeFact(own, 'borrower', 'company');
    expect(co.modes.taxPct).toBe('borrower');
    expect(misfitsOf(co)).toEqual([]);
  });

  it('flags a moratorium the tenure no longer holds, and the tap keeps the tenure', () => {
    // 36 months with a 30-month holiday: 6 months to repay; the tap gives 24, the tenure stays 36.
    const s = { ...firm, loan: changeLoan({ ...firm.loan, repayment: 'emi' as const }, { tenure: '36', moratoriumMonths: '30' }) };
    const [m] = misfitsOf(s);
    expect(m.field).toBe('holiday');
    const t = takeMisfit(s, m);
    expect(t.loan.moratoriumMonths).toBe('24');
    expect(t.loan.tenure).toBe('36');
    expect(misfitsOf(t)).toEqual([]);
  });
});
