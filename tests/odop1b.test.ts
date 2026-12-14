/**
 * ODOP1b: each district's One District One Product from the ministry's list (engine/data/odop.json, from MoFPI's "ODOP
 * list of 713 districts in 35 States/ UTs", docs/inbox/odop-pmfme-713-districts-mofpi.pdf). The totals below are the
 * list's own printed "TOTAL" under each state, typed from the PDF, a second count beside the rows the data file holds;
 * the honey districts were counted in the PDF's raw text (pdftotext -raw), not from the data file.
 */
import { describe, it, expect } from 'vitest';
import { ODOP_DISTRICTS, ODOP_LIST, ODOP_STATES, districtsOf, findOdop, odopOf } from '../engine/odop';
import DATA from '../engine/data/odop.json';
import { answerRows } from '../site/src/report/answers';
import { EMPTY, inputOf, type ReportState } from '../site/src/report/model';

const TOTALS = [3, 13, 26, 33, 38, 1, 28, 3, 11, 33, 2, 22, 12, 20, 24, 30, 14, 2, 1, 52, 36, 16, 11, 11, 11, 30, 2, 23, 33, 6, 37, 33, 8, 75, 13];

describe('the ODOP list', () => {
  it('holds 713 districts in 35 states and UTs, each state as many as its printed total', () => {
    expect(ODOP_STATES.length).toBe(35);
    expect(ODOP_DISTRICTS.length).toBe(713);
    expect(DATA.states.map((s) => s.districts.length)).toEqual(TOTALS);
    expect(TOTALS.reduce((a, b) => a + b, 0)).toBe(713);
  });
  it('is dated and sourced, and every row has a district and a product, no district twice in a state', () => {
    expect(ODOP_LIST.source).toMatch(/Ministry of Food Processing Industries/);
    expect(ODOP_LIST.date).toBe('2026-12-14');
    for (const s of DATA.states) {
      const names = s.districts.map((d) => d.district);
      expect(new Set(names).size).toBe(names.length);
      for (const d of s.districts) { expect(d.district.trim()).toBe(d.district); expect(d.product.trim().length).toBeGreaterThan(2); }
    }
  });
  it('keeps the six rows the PDF wraps across lines whole', () => {
    expect(odopOf('Bihar', 'Bhojpur')?.product).toBe('Indian traditional Sweets and Confectionary (Khurma/ Belgrami)');
    expect(odopOf('Ladakh', 'Leh')?.product).toBe('Sea Buckthorn based Products');
    expect(odopOf('Maharashtra', 'Washim')?.product).toBe('Oil-seed based products (Soyabean, Flax Seed, Sesamum etc.)');
    expect(odopOf('Manipur', 'Tengnoupal')?.product).toBe('Bamboo Shoot based Products');
    expect(odopOf('Mizoram', 'Champhai')?.product).toBe('Passion Fruit based Products');
    expect(odopOf('Andaman and Nicobar Islands', 'Middle & North Andaman')?.product).toBe('Coconut based Products');
  });
});

describe('three ways in: the state, the district, the product', () => {
  it('a state gives only its districts, A to Z', () => {
    expect(districtsOf('Ladakh').map((d) => d.district)).toEqual(['Kargil', 'Leh']);
    expect(districtsOf('Uttar Pradesh').length).toBe(75);
    expect(districtsOf('Nowhere')).toEqual([]);
  });
  it('a district is found without regard to case or stops', () => {
    expect(odopOf('uttar pradesh', 'MORADABAD')).toEqual({ state: 'Uttar Pradesh', district: 'Moradabad', product: 'Honey' });
    expect(odopOf('Uttar Pradesh', 'Agra')?.product).toBe('Petha');
    expect(odopOf('Maharashtra', 'Nashik')?.product).toBe('Onion based Products');
    expect(odopOf('Maharashtra', undefined)).toBeUndefined();
  });
  it('"honey" finds the ten districts the PDF lists with honey', () => {
    const h = findOdop('honey');
    expect(h.map((d) => d.district)).toEqual(['Baksa', 'Vaishali', 'Ramban', 'Lohardaga', 'Gadchiroli', 'South West Khasi Hills', 'Mayurbhanj', 'Bathinda', 'Moradabad', 'Saharanpur']);
  });
  it('products first, then districts, then states; every word must match', () => {
    expect(findOdop('nashik').map((d) => d.district)).toEqual(['Nashik']);
    expect(findOdop('mango agra')).toEqual([]);
    expect(findOdop('petha agra').map((d) => d.district)).toEqual(['Agra']);
    expect(findOdop('ladakh').map((d) => d.district)).toEqual(['Leh', 'Kargil']);
    expect(findOdop(' ')).toEqual([]);
  });
});

describe('the report takes the picked district', () => {
  const base: ReportState = { ...EMPTY, scheme: 'pmfme', kind: 'making', state: 'Uttar Pradesh', district: 'Moradabad', odopProduct: 'Honey', odop: true, pmfmeConfirmed: true };
  it('carries the state to the engine and reads the district back with its state', () => {
    expect(inputOf(base).scheme).toEqual({ id: 'pmfme', state: 'Uttar Pradesh', district: 'Moradabad', odopProduct: 'Honey', odop: true, confirmed: true });
    const rows = Object.values(answerRows(base)).flat();
    expect(rows.find((r) => r[0] === 'District')?.slice(1)).toEqual(['Moradabad, Uttar Pradesh', 'fld-odop-state']);
    expect(rows.find((r) => r[0] === 'Its ODOP product')?.[1]).toBe('Honey');
  });
});
