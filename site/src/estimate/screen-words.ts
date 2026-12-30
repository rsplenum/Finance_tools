/** The engine's estimate words as the screen writes them: an area with its thousands apart, a rate per sq ft. The engine's own
 * text goes on the issued papers and stays as it is. */
import { inr } from '../../../engine/util';

export const groupedFlag = (t: string) => t.replace(/\byours is (\d{4,})\b/g, (_, n: string) => `yours is ${inr(Number(n))}`)
  .replace(/\b\d{4,}(?=(–\d+)? sq (ft|m)\b)/g, (n) => inr(Number(n))).replace(/–(\d{4,})(?= sq (ft|m)\b)/g, (_, n: string) => `–${inr(Number(n))}`).replace(/\ba sq ft\b/g, 'per sq ft')
  .replace(/^The rooms are planned floor by floor: each of the (\d+) floors has ([\d,]+ sq ft) of carpet area \((.+?)\), its rooms and its passage sharing it; the shared rooms on the (.+?), the main bedroom on the floor above\.$/,
    'Each of the $1 floors has $2 of carpet area for its rooms and its passage ($3). The shared rooms are on the $4, and the main bedroom is on the floor above.')
  .replace(/^At (.+?) this estimate comes to (.+), and dearer finishes cost more\.$/, 'At $1 this estimate comes to $2. $1 is a dearer finish, so it costs more.');
