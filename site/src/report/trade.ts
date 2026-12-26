/** The trade the owner's own words name, for the cover's drawing: what the business does, then what it sells. */
import { tradeOf, type Trade } from '../doc/cover-art';
import { factsOf, type ReportState } from './model';

export const tradeIn = (s: ReportState): Trade => tradeOf([factsOf(s).activity, ...s.products.map((p) => p.name)].map((t) => t.trim()).filter(Boolean)) ?? 'general';
