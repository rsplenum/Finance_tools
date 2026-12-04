/**
 * The estimate's library of worked examples (UX-8.5, Rahul 04-12-2026: "a plethora of worked out examples for the user to
 * load … 2 BHK, 3 BHK, 4 BHK, luxurious, ground plus 4"). Each a fictional home, every question answered and the paper's
 * two facts filled, so its planning estimate is whole; each case's totals pinned and worked a second way in
 * tests/estimate-examples.test.ts. The owners and addresses are made up. The tallest house is G+4: five floors
 * are counted with one lift and more steel, each from dated, sourced data (EST-G4, rule 13).
 * Never "architect" (rule 21).
 */
import type { ExampleCase } from '../LoadExample';
import { ESTIMATE_EXAMPLE } from './home-case';
import { EMPTY_PLAN, type PlanState } from './plan-state';
import { EXAMPLE } from './worked-words';

export interface EstimateExample { case: ExampleCase; make: () => PlanState }

const FLATS = 'Flats', HOUSES = 'Houses built new';

/** A 3 BHK flat's interiors at Premium in Bengaluru: the flat is finished; wardrobes, kitchen, ceilings, lights and paint go in. */
export const FLAT_3BHK: PlanState = {
  ...EMPTY_PLAN, kind: 'interiors', home: 'flat', city: 'bengaluru', area: '1,150', bhk: '3', level: 3,
  doc: { owner: 'Ananya Rao', property: 'Flat 702, Example Heights, Bengaluru', lender: '', preparedBy: '' },
};
/** A 4 BHK flat in Mumbai renovated at Luxury: natural stone, international brands, tiles to the ceiling. */
export const FLAT_LUXURY: PlanState = {
  ...EMPTY_PLAN, kind: 'renovate', home: 'flat', city: 'mumbai', area: '1,650', bhk: '4', level: 4,
  doc: { owner: 'Farhan Merchant', property: 'Flat 1801, Example Towers, Mumbai', lender: '', preparedBy: '' },
};
/** A 4 BHK house built new on its plot in Hyderabad, ground and one floor (G+1), at Premium. */
export const HOUSE_4BHK: PlanState = {
  ...EMPTY_PLAN, kind: 'build', floors: 2, city: 'hyderabad', area: '3,000', bhk: '4', level: 3,
  doc: { owner: 'Suresh Reddy', property: 'Plot 18, Example Layout, Hyderabad', lender: '', preparedBy: '' },
};
/** A house of ground and three floors (G+3), 5 BHK with a pooja room and a study, in Chennai, at Standard. */
export const HOUSE_G3: PlanState = {
  ...EMPTY_PLAN, kind: 'build', floors: 4, city: 'chennai', area: '3,600', bhk: '5', level: 2, extras: ['pooja', 'study'],
  doc: { owner: 'Lakshmi Iyer', property: 'Plot 7, Example Nagar, Chennai', lender: '', preparedBy: '' },
};
/** The tallest house the engine builds: ground and four floors (G+4), 4 BHK, in Delhi NCR, at Premium; counted with one lift (EST-G4). */
export const HOUSE_G4: PlanState = {
  ...EMPTY_PLAN, kind: 'build', floors: 5, city: 'delhi', area: '3,500', bhk: '4', level: 3,
  doc: { owner: 'Harpreet Singh', property: 'Plot 12, Example Enclave, Delhi', lender: '', preparedBy: '' },
};

export const ESTIMATE_EXAMPLES: EstimateExample[] = [
  { case: { ...EXAMPLE, id: 'pune-flat', group: FLATS }, make: () => ESTIMATE_EXAMPLE },
  {
    case: {
      id: 'flat-3bhk', group: FLATS, name: 'the Bengaluru 3 BHK',
      line: 'A fictional 3 BHK flat of 1,150 sq ft in Bengaluru, its interiors done at Premium',
      hints: {
        work: 'Interiors: the flat is handed over finished; wardrobes, kitchen, ceilings, lights and paint go in.',
        home: 'A flat: the rooms come from the flat’s plan in the sale agreement.',
        city: 'Bengaluru: where the flat is, from its address. The rates are that city’s.',
        area: 'The carpet area in the sale agreement, in sq ft: typed as 1,150.',
        bhk: '3 BHK: the bedrooms in the sale agreement. The rooms, doors and windows follow from it.',
        level: 'Premium: better finishes and more lighting. Each level is priced, so switch and compare.',
      },
    },
    make: () => FLAT_3BHK,
  },
  {
    case: {
      id: 'flat-luxury', group: FLATS, name: 'the Mumbai flat at Luxury',
      line: 'A fictional 4 BHK flat of 1,650 sq ft in Mumbai, renovated at Luxury',
      hints: {
        work: 'A renovation: the flat stands, and its floors, walls, bathrooms, kitchen, doors and wiring are redone.',
        home: 'A flat: the rooms come from the flat’s plan in the sale agreement.',
        city: 'Mumbai: where the flat is, from its address. The rates are that city’s.',
        area: 'The carpet area in the sale agreement, in sq ft: typed as 1,650.',
        bhk: '4 BHK: the bedrooms in the sale agreement. The rooms, doors and windows follow from it.',
        level: 'Luxury: natural stone, international brands, tiles to the ceiling. Switch levels to compare.',
      },
    },
    make: () => FLAT_LUXURY,
  },
  {
    case: {
      id: 'house-4bhk', group: HOUSES, name: 'the Hyderabad house',
      line: 'A fictional 4 BHK house of 3,000 sq ft built new in Hyderabad, ground and one floor, at Premium',
      hints: {
        work: 'A new house on the owner’s plot: the structure, the terrace and outside walls, and every finish inside.',
        floors: 'G+1: the ground floor and one above, from the drawing the plan approval is sought on.',
        city: 'Hyderabad: where the plot is, from its sale deed. The rates are that city’s.',
        area: 'The built-up area of both floors, in sq ft, from the drawing: typed as 3,000.',
        bhk: '4 BHK: the bedrooms the family wants. The rooms share out over the two floors.',
        level: 'Premium: better finishes and more lighting. Each level is priced, so switch and compare.',
      },
    },
    make: () => HOUSE_4BHK,
  },
  {
    case: {
      id: 'house-g3', group: HOUSES, name: 'the Chennai house on four floors',
      line: 'A fictional 5 BHK house of 3,600 sq ft built new in Chennai, ground and three floors (G+3), with a pooja room and a study, at Standard',
      hints: {
        work: 'A new house on the owner’s plot: the structure, the terrace and outside walls, and every finish inside.',
        floors: 'G+3: the ground floor and three above, from the drawing the plan approval is sought on.',
        city: 'Chennai: where the plot is, from its sale deed. The rates are that city’s.',
        area: 'The built-up area of all four floors, in sq ft, from the drawing: typed as 3,600.',
        bhk: '5 BHK: the bedrooms the family wants, with a pooja room and a study. The rooms share out over the four floors.',
        level: 'Standard: what most new homes are built with. Each level is priced, so switch and compare.',
      },
    },
    make: () => HOUSE_G3,
  },
  {
    case: {
      id: 'house-g4', group: HOUSES, name: 'the Delhi NCR house on five floors, with a lift',
      line: 'A fictional 4 BHK house of 3,500 sq ft built new in Delhi NCR, ground and four floors (G+4), with a lift, at Premium',
      hints: {
        work: 'A new house on the owner’s plot: the structure, the terrace and outside walls, the lift, and every finish inside.',
        floors: 'G+4: the ground floor and four above, from the drawing the plan approval is sought on. The most this estimate builds; five floors are counted with one lift.',
        city: 'Delhi NCR: where the plot is, from its sale deed. The rates are that city’s.',
        area: 'The built-up area of all five floors, in sq ft, from the drawing: typed as 3,500.',
        bhk: '4 BHK: the bedrooms the family wants. The rooms share out over the five floors.',
        level: 'Premium: better finishes and more lighting, and the lift from the cost guide’s premium range. Each level is priced, so switch and compare.',
      },
    },
    make: () => HOUSE_G4,
  },
];
