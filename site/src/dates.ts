/**
 * The one way a date is written on the site and its papers (UXR1 A5): day, month, year with dashes, 13-12-2026, as an
 * Indian reader writes it. Before, the report's rail said "Prepared 2026-12-13" beside 13-12-2026 elsewhere.
 */
export const dmy = (iso: string): string => iso.split('-').reverse().join('-');
