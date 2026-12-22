import type { Sale } from "./laris-data.ts";

export type OverviewPeriod = "today" | "week" | "month";

const DAY_MS = 86_400_000;

export function overviewSales(sales: readonly Sale[], activeToday: string, period: OverviewPeriod) {
  const hourly = period === "today";
  const days = hourly ? 1 : period === "week" ? 7 : 30;
  // Use UTC arithmetic on date-only keys so the viewer's time zone never moves a business day.
  const end = Date.parse(activeToday);
  const dates = Array.from({ length: 2 * days }, (_, index) =>
    new Date(end - (2 * days - 1 - index) * DAY_MS).toISOString().slice(0, 10)
  );
  const dayIndex = new Map(dates.map((date, index) => [date, index]));
  const buckets = Array.from({ length: hourly ? 24 : days }, (_, index) => {
    const offset = hourly ? 0 : index;
    return {
      date: dates[days + offset],
      previousDate: dates[offset],
      hour: hourly ? index : null,
      value: 0,
      previous: 0,
    };
  });

  const rangeSales: Sale[] = [];
  const previousSales: Sale[] = [];
  for (const sale of sales) {
    // Both the demo and cloud repository supply Jakarta timestamps.
    const day = dayIndex.get(sale.createdAt.slice(0, 10));
    if (day === undefined) continue;
    const bucket = buckets[hourly ? Number(sale.createdAt.slice(11, 13)) : day % days];
    if (!bucket) continue;
    if (day < days) {
      previousSales.push(sale);
      bucket.previous += sale.total;
    } else {
      rangeSales.push(sale);
      bucket.value += sale.total;
    }
  }
  return { rangeSales, previousSales, buckets };
}

export function changePercent(value: number | null, previous: number | null): number | null {
  if (value === null || previous === null || previous <= 0 || !Number.isFinite(value) || !Number.isFinite(previous)) return null;
  return ((value - previous) * 100) / previous;
}
