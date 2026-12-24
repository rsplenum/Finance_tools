/** DSCR8c, DSCR8f (D-POL-30): a company's tax regime, the concessional rate of section 200 unless a regular rate is picked;
 * one part on every tool that taxes a company (the DSCR, the report, the CMA and the projections). The engines tax by the
 * id picked (`taxByWho`, engine/tax.ts); the concessional one is the stated assumption (defaults.json `companyTax`). */
import { Choice } from './fields';
import { COMPANY_REGULAR } from '../../engine/tax';

export const REGIME_WORDS = {
  legend: 'The company’s tax regime',
  concessional: 'Concessional, section 200', concessionalHint: 'About 25.17% in total, with no deductions; assumed when not chosen.',
};

/** The choice, shown only while the borrower is a company; `value` undefined is the concessional regime. */
export function CompanyRegime({ id, company, value, onChange, class: cls = 'mt-3' }: { id: string; company: boolean; value?: string; onChange: (regime: string | undefined) => void; class?: string }) {
  if (!company) return null;
  return <div class={cls}><Choice name={id} legend={REGIME_WORDS.legend} value={value ?? 'concessional'} columns
    onChange={(v) => onChange(v === 'concessional' ? undefined : v)}
    options={[{ value: 'concessional', label: REGIME_WORDS.concessional, hint: REGIME_WORDS.concessionalHint }, ...COMPANY_REGULAR.map((b) => ({ value: b.id, label: b.label, hint: b.who }))]} /></div>;
}
