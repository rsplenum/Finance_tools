/** A rupee cell read back in lakh or crore as it is typed: ₹52.5 L, ₹1.2 Cr; nothing under a lakh, where the digits read alone. */
import { brief } from '../desk/inputs';
import { amountOf } from './model';

export const cellSaid = (t: string) => { const n = amountOf(t); return n !== undefined && Math.abs(n) >= 1e5 ? `${n < 0 ? '−' : ''}${brief(Math.abs(n))}` : ''; };
