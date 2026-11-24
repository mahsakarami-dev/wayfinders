// Tests for the helper functions (no database needed).
const { calculateTotals, nightCost, selfDrivingCost, taxiCost, addDays } = require('../src/utils/costs');
const { toCsv } = require('../src/utils/exportFormats');

test('totals add every cost and round to cents', () => {
  const days = [
    { transportation: { cost: 0.1 }, lunch: { cost: 0.2 } },
    { accommodation: { cost: 19.99 * 3 } },
  ];
  expect(calculateTotals(days)).toEqual({ transportation: 0.1, meals: 0.2, accommodation: 59.97, total: 60.27 });
});

test('group costs follow the official rules', () => {
  expect(nightCost(100, 5, 2)).toBe(300); // 5 guests, 2 per place -> 3 places
  expect(selfDrivingCost(650, 6)).toBe(64); // $32 per car, 2 cars
  expect(taxiCost(650, 4)).toBe(650); // 1 taxi
});

test('addDays goes into the next month', () => {
  expect(addDays('2022-03-30', 3)).toBe('2022-04-02');
});

test('CSV puts commas inside quotes and blocks Excel formulas', () => {
  const plan = {
    totals: { total: 10 },
    days: [{ day: 1, currentCity: 'Denver', lunch: { name: '=HYPERLINK("http://evil")', city: 'Denver', cost: 10 }, attractions: [] }],
  };
  const secondLine = toCsv(plan).split('\n')[1];
  expect(secondLine).toContain(`"'=HYPERLINK(""http://evil""), Denver"`);
});
