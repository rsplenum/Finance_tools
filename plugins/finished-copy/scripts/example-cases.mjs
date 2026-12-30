// An example: replace `notes` with the function in your code that returns the sentences a user reads.
import { sweep } from './copy-deck.mjs';

const money = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;
function notes({ cash, due, times }) {
  const need = due * times, short = need - cash;
  if (short <= 0) return [];
  const has = cash > 0 ? `You have ${money(cash)} to repay ${money(due)}.` : `You have no cash to repay ${money(due)}.`;
  return [`[cover] ${has} The bank asks for ${times} times that, ${money(need)}, so it is ${money(short)} short.`];
}

const base = { cash: 400000, due: 350000, times: 1.25 };
export const title = 'Example: every sentence, finished with its figures';
export const cases = () => ({ loan: { 'an ordinary case': notes(base) } });
export const swept = () => ({ loan: Object.fromEntries([...sweep(base)].map(([name, c]) => [name, notes(c)])) });
