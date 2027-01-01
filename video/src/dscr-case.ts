import data from './dscr-case.json';

/** The DSCR film's one set of figures, made by `scripts/dscr-case.mjs` from the site's engine. Nothing in the film is typed. */
export type Run = { rows: number[][]; low: number; year: string; average: number };
export const press = data as Omit<typeof data, 'tenures' | 'rates' | 'profits' | 'methods'> & { tenures: (Run & { months: number })[]; rates: (Run & { by: number })[]; profits: (Run & { by: number })[]; methods: { style: string; first: number; interest: number; low: number; meets: boolean; rows: number[][] }[] };
