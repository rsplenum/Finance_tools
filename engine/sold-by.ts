/**
 * What a product or service is sold by (OR6, D-UX-203): its unit, and the words "how many a month" and "the price" take
 * for it. A word only: the unit changes no sum. A line with no unit is sold by the piece. A service is sold by what it
 * does (a room night, a meal, a visit), never by the piece (Rahul, 23-12-2026, D-UX-455): the list holds the common ones,
 * and a word the list lacks is kept as it is, with a regular plural.
 */
export interface SoldBy { id: string; label: string; many: string; per: string; sold: string }

export const SOLD_BY: SoldBy[] = [
  { id: 'piece', label: 'Piece', many: 'pieces', per: 'a piece', sold: 'Pieces sold' },
  { id: 'kg', label: 'Kilogram (kg)', many: 'kg', per: 'a kg', sold: 'Kg sold' },
  { id: 'tonne', label: 'Tonne', many: 'tonnes', per: 'a tonne', sold: 'Tonnes sold' },
  { id: 'litre', label: 'Litre', many: 'litres', per: 'a litre', sold: 'Litres sold' },
  { id: 'metre', label: 'Metre', many: 'metres', per: 'a metre', sold: 'Metres sold' },
  { id: 'sqft', label: 'Square foot (sq ft)', many: 'sq ft', per: 'a sq ft', sold: 'Sq ft sold' },
  { id: 'hour', label: 'Hour', many: 'hours', per: 'an hour', sold: 'Hours sold' },
  { id: 'day', label: 'Day', many: 'days', per: 'a day', sold: 'Days sold' },
  { id: 'job', label: 'Job', many: 'jobs', per: 'a job', sold: 'Jobs done' },
  { id: 'month', label: 'Month (a monthly fee)', many: 'customers billed', per: 'a month', sold: 'Months billed' },
  { id: 'room night', label: 'Room night', many: 'room nights', per: 'a room night', sold: 'Room nights sold' },
  { id: 'meal', label: 'Meal', many: 'meals', per: 'a meal', sold: 'Meals served' },
  { id: 'visit', label: 'Visit', many: 'visits', per: 'a visit', sold: 'Visits' },
  { id: 'appointment', label: 'Appointment', many: 'appointments', per: 'an appointment', sold: 'Appointments' },
  { id: 'order', label: 'Order', many: 'orders', per: 'an order', sold: 'Orders' },
  { id: 'trip', label: 'Trip', many: 'trips', per: 'a trip', sold: 'Trips' },
];

const WORD = /^[a-z][a-z -]{0,23}$/;
const plural = (w: string) => (/(?:s|x|z|ch|sh)$/.test(w) ? `${w}es` : /[^aeiou]y$/.test(w) ? `${w.slice(0, -1)}ies` : `${w}s`);
const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);
/** A unit the list lacks, in its own word: "plate" is plates, a plate. */
const made = (w: string): SoldBy => ({ id: w, label: cap(w), many: plural(w), per: `${/^[aeiou]/.test(w) ? 'an' : 'a'} ${w}`, sold: `${cap(plural(w))} sold` });

/** A line's unit by its id; a word the list lacks as it is; the piece when none is given or it is no word. */
/** What a line sells in a month at full capacity: the quantity at its price; nothing until both are typed. */
export const lineMonth = (units?: number, price?: number) => (units !== undefined && price !== undefined && units > 0 && price > 0 ? units * price : undefined);
export const soldBy = (id?: string): SoldBy => {
  const w = id?.trim().toLowerCase();
  return SOLD_BY.find((u) => u.id === w) ?? (w && WORD.test(w) ? made(w) : SOLD_BY[0]);
};

/** A line's unit as an issued paper says it (Rahul, 24-12-2026, UX-80.1). A line billed by the room night that is not the
 *  rooms' own line (a hotel's restaurant, its laundry, its spa) is counted by the occupied room night: "494 room nights"
 *  under food reads as rooms let twice, and a banker must see the basis is spend per occupied room night. A word only. */
export const paperSoldBy = (q: { name?: string; unit?: string }): SoldBy => {
  const u = soldBy(q.unit), name = (q.name ?? '').trim().toLowerCase();
  return u.id === 'room night' && name !== u.many && name !== oneOf(u) ? made('occupied room night') : u;
};

/** One of the unit, without its article: "kg", "room night". */
export const oneOf = (u: SoldBy): string => u.per.replace(/^an? /, '');
