/**
 * Sales without GST from a figure that includes it (CMA2, Rahul's review C-1, point 1: "How does a user know sales
 * without GST?"). Under the CGST Act, 2017, s. 15, the value of a supply is its transaction value, and GST is charged on
 * it, so an invoice total is the value × (1 + rate). The value is that total ÷ (1 + rate). The rate is the borrower's
 * own, typed: never assumed, as one business may sell at several rates (rule 14). Worked a second way, by taking the GST
 * back out (total × rate ÷ (100 + rate)), and shown only when both agree to the rupee (rule 15).
 */
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

export interface WithoutGst { sales: number; gst: number; ratePct: number }
export type GstAnswer = WithoutGst | { needs: string[] } | { blocked: string };

export function withoutGst(withGst: number, ratePct: number): GstAnswer {
  const needs: string[] = [];
  if (!(isNum(withGst) && withGst > 0)) needs.push('The sales with GST, as a figure above 0');
  if (!(isNum(ratePct) && ratePct >= 0 && ratePct <= 100)) needs.push('The GST rate, from 0 to 100%');
  if (needs.length) return { needs };
  const sales = Math.round(withGst / (1 + ratePct / 100));
  // The second route: the GST in the total, taken out; the two must meet to the rupee.
  const gst = Math.round((withGst * ratePct) / (100 + ratePct)), check = withGst - gst;
  if (Math.abs(sales - check) > 1) return { blocked: 'The two computations disagree on the sales without GST, so no figure is shown. Please report this.' };
  return { sales, gst: withGst - sales, ratePct };
}
