import { describe, it, expect } from 'vitest';
import { tools, bySlug, calculate, defaults } from '../src/lib/tools';
import { loanPayment, futureValue, cricketBalls, strictDate } from '../src/lib/math';
const first = (slug: string, values: Record<string, number | string>) =>
  calculate(bySlug.get(slug)!, { ...defaults(bySlug.get(slug)!), ...values }).metrics[0].value;
const cases: [string, Record<string, number | string>, number, number?][] = [
  ['compound-interest', { principal: 1000, monthly: 0, rate: 12, years: 1 }, 1126.82503013197],
  ['inflation-calculator', { amount: 1000, rate: 3, years: 10 }, 1343.91637934412],
  ['loan-calculator', { principal: 12000, rate: 0, years: 1 }, 1000],
  [
    'mortgage-calculator',
    { principal: 120000, rate: 0, years: 10, tax: 2400, insurance: 1200 },
    1300,
  ],
  ['interest-rate-impact', { principal: 200000, rate: 5, newRate: 6, years: 25 }, 119.42271995506],
  ['savings-goal', { principal: 0, target: 12000, rate: 0, years: 1 }, 1000],
  [
    'retirement-savings',
    { principal: 300000, monthly: 0, rate: 0, years: 1, withdrawal: 4 },
    300000,
  ],
  ['fuel-price-impact', { distance: 1000, consumption: 7, price: 1.7, newPrice: 1.9 }, 14],
  ['electricity-cost', { watts: 1000, hours: 4, days: 30, price: 0.25 }, 30],
  ['planet-weight', { mass: 70, planet: 'Mars' }, 259.7],
  ['space-travel-time', { distance: 384400, speed: 11 }, 9.70707070707],
  ['light-travel-time', { distance: 299792.458 }, 1],
  ['sound-travel-time', { distance: 343, speed: 343 }, 1],
  ['kinetic-energy', { mass: 1000, speed: 20 }, 200000],
  ['earth-rotation', { latitude: 90 }, 0, 6],
  ['screen-time', { hours: 4, years: 10 }, 14609.7],
  ['life-in-weeks', { age: 7, lifespan: 85 }, 365.2425],
  ['sleep-time', { hours: 8, years: 1 }, 2921.94],
  ['commute-time', { minutes: 30, days: 5, weeks: 48 }, 240],
  ['reading-time', { words: 5000, pace: 200 }, 25],
  ['study-planner', { hours: 80, days: 30 }, 160],
  ['water-use', { flow: 9, minutes: 8, uses: 2, days: 30 }, 4320],
  ['percentage', { value: 250, percent: 15 }, 37.5],
  ['percentage-change', { old: 80, new: 100 }, 25],
  ['discount', { price: 100, discount: 20, tax: 10 }, 88],
  ['temperature', { celsius: 20 }, 68],
  ['unit-converter', { value: 1, unit: 'mi' }, 1609.344],
  ['date-difference', { start: '2024-02-28', end: '2024-03-01' }, 2],
  ['age-calculator', { birth: '1996-06-15', asof: '2026-11-30' }, 30],
  ['speed-distance-time', { distance: 300, speed: 80 }, 3.75],
  ['fuel-efficiency', { distance: 500, litres: 35 }, 7],
  ['rectangle-area', { length: 5, width: 3 }, 15],
  ['cylinder-volume', { radius: 1, height: 2 }, 6.283185307179586],
  ['weighted-grade', { course: 80, exam: 70, weight: 60 }, 74],
  ['work-time', { hours: 8, break: 30, days: 20, rate: 15 }, 150],
  ['cricket-net-run-rate', { runsFor: 180, oversFor: 20, runsAgainst: 160, oversAgainst: 20 }, 1],
];
describe('independent reference examples', () => {
  it.each(cases)('%s agrees with a hand-worked reference', (slug, values, answer, precision) =>
    expect(first(slug, values)).toBeCloseTo(answer, precision ?? 7),
  );
  it('covers every published tool exactly once', () =>
    expect(new Set(cases.map((c) => c[0]))).toEqual(new Set(tools.map((t) => t.slug))));
});
describe('validation across all tools', () => {
  it.each(tools)('$slug has finite default output', (t) =>
    expect(calculate(t, defaults(t)).metrics.every((m) => Number.isFinite(m.value))).toBe(true),
  );
  it.each(tools)('$slug rejects a missing field', (t) => {
    const v = defaults(t);
    delete v[t.fields[0].key];
    expect(() => calculate(t, v)).toThrow();
  });
  it.each(tools)('$slug rejects non-finite numeric inputs', (t) => {
    const f = t.fields.find((f) => !f.type || f.type === 'number');
    if (f) {
      expect(() => calculate(t, { ...defaults(t), [f.key]: Infinity })).toThrow();
      expect(() => calculate(t, { ...defaults(t), [f.key]: 'abc' })).toThrow();
    }
  });
});
describe('important edge conditions', () => {
  it('zero interest and deposits at month end', () => {
    expect(futureValue(100, 10, 0, 12)).toBe(220);
    expect(futureValue(0, 100, 12, 1)).toBeCloseTo(100, 10);
  });
  it('amortization closes the balance independently', () => {
    let balance = 200000;
    const payment = loanPayment(balance, 5, 300);
    for (let month = 0; month < 300; month++) balance = balance * (1 + 0.05 / 12) - payment;
    expect(Math.abs(balance)).toBeLessThan(1e-6);
  });
  it('higher rates increase payment', () => {
    for (const rate of [0, 1, 3, 5, 9, 20])
      expect(loanPayment(100000, rate + 1, 120)).toBeGreaterThan(loanPayment(100000, rate, 120));
  });
  it('zero target needs no saving', () => expect(first('savings-goal', { target: 0 })).toBe(0));
  it('no fractional calendar years in loan term', () =>
    expect(() => first('loan-calculator', { years: 1.5 })).toThrow());
  it('calendar dates reject overflow', () => expect(() => strictDate('2025-02-29')).toThrow());
  it('leap-day birthday follows documented March anniversary', () =>
    expect(first('age-calculator', { birth: '2000-02-29', asof: '2025-02-28' })).toBe(24));
  it('negative date intervals rejected', () =>
    expect(() => first('date-difference', { start: '2026-02-02', end: '2026-02-01' })).toThrow());
  it('over notation uses balls', () => {
    expect(cricketBalls(19.3)).toBe(117);
    expect(() => cricketBalls(19.6)).toThrow();
    expect(() => cricketBalls(19.33)).toThrow();
  });
  it('breaks cannot exceed shift', () =>
    expect(() => first('work-time', { hours: 1, break: 90 })).toThrow());
  it('absolute zero bounds', () =>
    expect(() => first('temperature', { celsius: -273.16 })).toThrow());
  it('zero percentage baseline rejected', () =>
    expect(() => first('percentage-change', { old: 0 })).toThrow());
  it('invalid planet rejected', () =>
    expect(() => first('planet-weight', { planet: 'Pluto' })).toThrow());
  it('lifespan is not extrapolated backwards', () =>
    expect(() => first('life-in-weeks', { age: 90, lifespan: 80 })).toThrow());
});
