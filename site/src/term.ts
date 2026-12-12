/** A span of months said in years and months, "7 years 6 months": the DSCR's tenure with its holiday inside it, and the schedule's (SCHED3). */
export function termWords(months: number): string {
  const y = Math.floor(months / 12), m = months % 12;
  return [y && `${y} year${y === 1 ? '' : 's'}`, m && `${m} month${m === 1 ? '' : 's'}`].filter(Boolean).join(' ') || '0 months';
}
