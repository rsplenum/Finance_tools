/** The loan routes' names, pages and conditions, read by the calculator (RouteBench.tsx) and the MSME loan page's tables. */
import type { RouteId } from '../../../engine/scheme-bench';

export const ROUTES: Record<RouteId, { name: string; href: string; yes: string; if: string }> = {
  mudra: { name: 'Mudra loan', href: '/project-report/mudra/', yes: 'For a micro enterprise outside farming, up to ₹20,00,000, with no collateral.', if: 'Above ₹10,00,000 only after an earlier Tarun loan is repaid.' },
  bankfree: { name: 'Bank’s own loan, no collateral', href: '#routes', yes: 'Up to ₹20,00,000 a bank may not take collateral from a micro or small enterprise.', if: '' },
  cgtmse: { name: 'Loan under CGTMSE', href: '/project-report/cgtmse/', yes: 'The guarantee replaces collateral, up to ₹10,00,00,000 at a commercial bank, for an annual fee.', if: 'The bank may take this guarantee on its own books; it can also cover the part collateral does not.' },
  secured: { name: 'Term loan on collateral', href: '#routes', yes: 'The property is mortgaged, and there is no guarantee fee.', if: 'Above ₹10,00,00,000 a bank asks for collateral on the part no guarantee covers.' },
  pmegp: { name: 'PMEGP subsidy', href: '/project-report/pmegp/', yes: '', if: 'New units only. Check that the portal is taking applications before counting on the subsidy.' },
};
