import assert from "node:assert/strict";
import test from "node:test";
import { createInitialState, DEMO_DATE, getSalesFinancials, type Sale } from "./laris-data.ts";
import { changePercent, overviewSales } from "./overview.ts";

function sale(time: string, total: number): Sale {
  return {
    id: time, createdAt: `${time}+07:00`, total, subtotal: total + 100, discount: 100, tax: 0,
    items: [], customerName: "", cashReceived: total, payment: "Tunai", channel: "Kasir", status: "Lunas",
  };
}

test("today compares each Jakarta hour with yesterday and uses paid totals in input order", () => {
  const midnight = sale("2026-01-01T00:00:00", 300);
  const end = sale("2026-01-01T23:59:59", 600);
  const later = sale("2026-01-01T00:59:59", 250);
  const prior = sale("2025-12-31T00:15:00", 700);
  const input = Object.freeze([end, prior, midnight, sale("2026-01-02T00:00:00", 900), later]);
  const { rangeSales, previousSales, buckets } = overviewSales(input, "2026-01-01", "today");
  assert.deepEqual(rangeSales, [end, midnight, later]);
  assert.deepEqual(previousSales, [prior]);
  assert.deepEqual(buckets.map(bucket => bucket.hour), Array.from({ length: 24 }, (_, i) => i));
  assert.deepEqual(buckets[0], { date: "2026-01-01", previousDate: "2025-12-31", hour: 0, value: 550, previous: 700 });
  assert.equal(buckets[23].value, 600);
  assert.ok(buckets.slice(1, 23).every(bucket => !bucket.value && !bucket.previous));
});

test("a rolling week compares seven matching weekdays across the year boundary", () => {
  const { buckets } = overviewSales([], "2026-01-03", "week");
  assert.equal(buckets.length, 7);
  assert.deepEqual(buckets[0], { date: "2025-12-28", previousDate: "2025-12-21", hour: null, value: 0, previous: 0 });
  assert.deepEqual(buckets[6], { date: "2026-01-03", previousDate: "2025-12-27", hour: null, value: 0, previous: 0 });
  assert.ok(buckets.every(bucket => bucket.hour === null && bucket.value === 0 && bucket.previous === 0));
});

test("rolling 30-day windows include leap day with no overlap or extra dates", () => {
  const sales = [
    sale("2024-01-01T23:59:59", 100), sale("2024-01-02T00:00:00", 200),
    sale("2024-01-31T23:59:59", 300), sale("2024-02-01T00:00:00", 400),
    sale("2024-02-29T23:59:59", 500), sale("2024-03-01T23:59:59", 600),
    sale("2024-03-02T00:00:00", 700),
  ];
  const { rangeSales, previousSales, buckets } = overviewSales(sales, "2024-03-01", "month");
  assert.deepEqual(rangeSales, sales.slice(3, 6));
  assert.deepEqual(previousSales, sales.slice(1, 3));
  assert.equal(buckets.length, 30);
  assert.deepEqual(buckets[0], { date: "2024-02-01", previousDate: "2024-01-02", hour: null, value: 400, previous: 200 });
  assert.equal(buckets[28].value, 500);
  assert.deepEqual(buckets[29], { date: "2024-03-01", previousDate: "2024-01-31", hour: null, value: 600, previous: 300 });
});

test("demo charts and headline financials count the same sales for both periods", () => {
  const { sales } = createInitialState();
  for (const [period, count, priorCount, revenue, priorRevenue] of [
    ["today", 86, 16, 3_189_300, 570_200],
    ["week", 194, 154, 6_933_200, 5_779_400],
    ["month", 726, 678, 26_918_800, 25_289_400],
  ] as const) {
    const { rangeSales, previousSales, buckets } = overviewSales(sales, DEMO_DATE, period);
    assert.equal(rangeSales.length, count);
    assert.equal(previousSales.length, priorCount);
    assert.equal(getSalesFinancials(rangeSales).revenue, revenue);
    assert.equal(getSalesFinancials(previousSales).revenue, priorRevenue);
    assert.equal(buckets.reduce((sum, bucket) => sum + bucket.value, 0), revenue);
    assert.equal(buckets.reduce((sum, bucket) => sum + bucket.previous, 0), priorRevenue);
  }
});

test("a missing or nonpositive baseline differs from zero growth", () => {
  assert.equal(changePercent(125, 100), 25);
  assert.equal(changePercent(100, 100), 0);
  assert.equal(changePercent(0, 100), -100);
  assert.equal(changePercent(-10, 100), -110);
  assert.equal(changePercent(null, 100), null);
  for (const baseline of [0, -500, null, NaN]) assert.equal(changePercent(20, baseline), null);
});
