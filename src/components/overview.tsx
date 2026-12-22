import Image from "next/image";
import { useState, type ReactNode } from "react";
import { ArrowRight, ChartColumn, ChevronRight, Pencil, Plus, Table2 } from "lucide-react";
import { formatBusinessShortDate, formatBusinessTime } from "@/lib/business-time";
import { getStock, type BusinessState, type InventoryItem, type Product, type Sale, type getProductSales, type getSalesFinancials } from "@/lib/laris-data";
import { formatMoney, localeFor } from "@/lib/language";
import { changePercent, type OverviewPeriod, type overviewSales } from "@/lib/overview";
import { useLanguage } from "./language";
import s from "./overview.module.css";

type SalesWindow = ReturnType<typeof overviewSales>;
type Totals = ReturnType<typeof getSalesFinancials>;
type Label = (name: string) => string;

function Change({ value }: { value: number | null }) {
  const { lang } = useLanguage();
  if (value === null) return null;
  return (
    <span className={value > 0 ? s.up : value < 0 ? s.down : s.flat}>
      {(value / 100).toLocaleString(localeFor(lang), {
        style: "percent", maximumFractionDigits: 1, signDisplay: "exceptZero",
      })}
    </span>
  );
}

// A zero-based scale with four readable intervals, even for the smallest sale.
function axisStep(max: number) {
  const raw = Math.max(1, max / 4);
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  return ([1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find(n => n * magnitude >= raw) ?? 10) * magnitude;
}

function SalesChart({ buckets, period }: { buckets: SalesWindow["buckets"]; period: OverviewPeriod }) {
  const { lang, t } = useLanguage();
  const locale = localeFor(lang);
  const [selected, select] = useState<number | null>(null);
  const active = buckets.filter(point => point.value || point.previous);
  // Keep one hour of context around trading hours. Include hours from both days.
  const points = period === "today" && active.length
    ? buckets.slice(Math.max(0, active[0].hour! - 1), active[active.length - 1].hour! + 2)
    : buckets;
  const step = axisStep(Math.max(...points.map(p => Math.max(p.value, p.previous))));
  const max = 4 * step;
  const axis = new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 2 });
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" });
  const shortDate = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "UTC" });
  const time = (hour: number) => String(hour).padStart(2, "0") + ":00";
  const labels = points.map(point => point.hour !== null ? time(point.hour)
    : period === "week" ? weekday.format(Date.parse(point.date)) : shortDate.format(Date.parse(point.date)));
  const ticks = period === "week" ? 7 : Math.min(points.length, 5);
  const labelIndexes = new Set(Array.from({ length: ticks }, (_, i) => Math.round(i * (points.length - 1) / (ticks - 1))));
  const current = selected === null ? null : points[selected];
  const stamp = (date: string, hour: number | null) => shortDate.format(Date.parse(date)) + (hour === null ? "" : " · " + time(hour));

  return (
    <div className={s.chart} role="group" aria-label={t("Grafik penjualan dalam rupiah", "Sales chart in rupiah")}>
      <div className={s.axis} aria-hidden="true">
        {[4, 3, 2, 1, 0].map(n => <span key={n}>{axis.format(n * step)}</span>)}
      </div>
      <div className={s.plot} onMouseLeave={() => select(null)} onBlur={() => select(null)}>
        <div className={s.rules} aria-hidden="true"><i/><i/><i/><i/><i/></div>
        {points.map((point, index) => (
          <button type="button" key={index} className={s.column}
            aria-label={stamp(point.date, point.hour) + ", " + formatMoney(point.value, lang) + ". " +
              stamp(point.previousDate, point.hour) + ", " + formatMoney(point.previous, lang)}
            tabIndex={index === (current ? selected : 0) ? 0 : -1}
            aria-pressed={selected === index}
            onFocus={() => select(index)} onMouseEnter={() => select(index)}
            onClick={() => select(index)}
            onKeyDown={event => {
              if (event.key === "Escape") select(null);
              if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
                const button = event.currentTarget;
                const next = event.key === "ArrowRight" ? button.nextElementSibling : button.previousElementSibling;
                if (next instanceof HTMLButtonElement) { event.preventDefault(); next.focus(); }
              }
            }}>
            <i style={{ height: point.value / max * 100 + "%" }}/>
            <i style={{ height: point.previous / max * 100 + "%" }}/>
            {labelIndexes.has(index) && <span>{labels[index]}</span>}
          </button>
        ))}
        {current && selected !== null && (
          <div className={s.tooltip} aria-hidden="true"
            style={{ left: "clamp(50px, " + (selected + 0.5) / points.length * 100 + "%, 100% - 85px)" }}>
            {current.hour !== null && <strong>{time(current.hour)} – {time(current.hour + 1)}</strong>}
            <span>{shortDate.format(Date.parse(current.date))}<b>{formatMoney(current.value, lang)}</b></span>
            <span>{shortDate.format(Date.parse(current.previousDate))}<b>{formatMoney(current.previous, lang)}</b></span>
          </div>
        )}
      </div>
    </div>
  );
}

export function SalesSummary({ sales, current, previous, period, setPeriod }: {
  sales: SalesWindow; current: Totals; previous: Totals; period: OverviewPeriod;
  setPeriod: (value: OverviewPeriod) => void;
}) {
  const { lang, t } = useLanguage();
  const [details, setDetails] = useState(false);
  const locale = localeFor(lang);
  const count = sales.rangeSales.length;
  const previousCount = sales.previousSales.length;
  const average = count ? current.revenue / count : null;
  const previousAverage = previousCount ? previous.revenue / previousCount : null;
  const money = (amount: number | null) => amount === null ? "—" : formatMoney(amount, lang);
  const margin = ({ revenue, grossProfit }: Totals) => !revenue || grossProfit === null ? "—"
    : (grossProfit / revenue).toLocaleString(locale, { style: "percent", maximumFractionDigits: 1 });
  const dates = (key: "date" | "previousDate") => {
    const format = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "UTC" });
    return format.formatRange(Date.parse(sales.buckets[0][key]), Date.parse(sales.buckets[sales.buckets.length - 1][key]));
  };
  const periods = {
    today: [t("Hari ini", "Today"), t("Kemarin", "Yesterday")],
    week: [t("7 hari", "7 days"), t("7 hari sebelumnya", "Previous 7 days")],
    month: [t("30 hari", "30 days"), t("30 hari sebelumnya", "Previous 30 days")],
  };
  const transactions = {
    label: t("Transaksi", "Transactions"), value: count.toLocaleString(locale),
    prior: previousCount.toLocaleString(locale), change: changePercent(count, previousCount),
  };
  const averageSale = {
    label: t("Rata-rata transaksi", "Average sale"), value: money(average),
    prior: money(previousAverage), change: changePercent(average, previousAverage),
  };
  const profit = {
    label: t("Laba kotor", "Gross profit"), value: money(current.grossProfit),
    prior: money(previous.grossProfit), change: changePercent(current.grossProfit, previous.grossProfit),
  };
  const breakdown = [
    transactions, averageSale,
    { label: t("Penjualan", "Sales"), value: money(current.revenue), prior: money(previous.revenue) },
    { label: t("HPP", "Cost of goods sold"), value: money(current.cost), prior: money(previous.cost) },
    profit,
    { label: t("Margin kotor", "Gross margin"), value: margin(current), prior: margin(previous) },
  ];
  const empty = !count && !previousCount;
  return (
    <>
      <div className={s.row}>
        <h2>{t("Penjualan", "Sales")}</h2>
        <div className={s.ranges} role="group" aria-label={t("Periode ringkasan", "Overview period")}>
          {(["today", "week", "month"] as const).map(key => (
            <button type="button" key={key} value={key} aria-pressed={period === key}
              onClick={() => setPeriod(key)}>{periods[key][0]}</button>
          ))}
        </div>
      </div>
      <div className={s.total} aria-live="polite" aria-atomic="true">
        <strong>{money(current.revenue)}</strong>
        <Change value={changePercent(current.revenue, previous.revenue)} />
      </div>
      {empty ? (
        <p className={s.noSales}>{t("Belum ada penjualan pada periode ini.", "No sales in this period yet.")}</p>
      ) : (
        <div className={s.chartMeta}>
          {details ? <span>{t("Perbandingan penjualan", "Sales comparison")}</span> : <div className={s.legend}>
            <span>{period === "today" ? periods.today[0] : t("Periode ini", "Selected period")}</span>
            <span>{periods[period][1]}</span>
          </div>}
          <button className={s.link} onClick={() => setDetails(!details)}>
            {details ? <><ChartColumn size={14}/>{t("Grafik", "Chart")}</> : <><Table2 size={14}/>{t("Rincian", "Details")}</>}
          </button>
        </div>
      )}
      {details && !empty ? (
        <table className={s.breakdown} aria-label={t("Perbandingan penjualan", "Sales comparison")}>
          <thead><tr>
            <th scope="col">{t("Periode", "Period")}</th>
            <th scope="col">{dates("date")}</th>
            <th scope="col">{dates("previousDate")}</th>
          </tr></thead>
          <tbody>{breakdown.map(row => <tr key={row.label}>
            <th scope="row">{row.label}</th>
            <td>{row.value}</td>
            <td>{row.prior}</td>
          </tr>)}</tbody>
        </table>
      ) : <>
        {!empty && <SalesChart key={period} buckets={sales.buckets} period={period}/>}
        <dl className={s.metrics}>
          {[transactions, averageSale, profit].map(metric => <div key={metric.label}>
            <dt>{metric.label}</dt>
            <dd>{metric.value}<Change value={metric.change}/></dd>
          </div>)}
        </dl>
      </>}
      {(current.grossProfit === null || (details && previous.grossProfit === null)) && <small className={s.message}>
        {t("Laba belum tersedia karena HPP historis tidak lengkap.", "Gross profit is unavailable because some historical costs are missing.")}
      </small>}
    </>
  );
}

export function DailyStatus({ state, products, todayTotal, lowStock, nameOf, onInventory, onPurchase, onSettings }: {
  state: BusinessState; products: Product[]; todayTotal: number; lowStock: InventoryItem[]; nameOf: Label;
  onInventory: () => void; onPurchase?: (itemId: string) => void; onSettings?: () => void;
}) {
  const { lang, t } = useLanguage();
  const goal = state.dayTarget;
  const share = goal > 0 ? todayTotal / goal : 0;
  const remaining = goal - todayTotal;
  const money = (value: number) => formatMoney(value, lang);
  const stock = lowStock.map(item => ({ item, amount: getStock(state, item.id) }))
    .sort((a,b) => a.amount / Math.max(a.item.reorderPoint, 1) - b.amount / Math.max(b.item.reorderPoint, 1));
  const ingredient = stock.length === 1 ? stock[0].item : null;
  const recipes = ingredient ? products.filter(product => product.active !== false &&
    product.recipe.some(line => line.itemId === ingredient.id && line.quantity > 0)) : [];
  return (
    <div className={s.status}>
      <section className={s.goal}>
        <div className={s.row}>
          <h2>{t("Target hari ini", "Today’s target")}</h2>
          {onSettings && <button onClick={onSettings} aria-label={t("Ubah target harian", "Edit daily target")}><Pencil size={16}/></button>}
        </div>
        {goal > 0 ? <>
          <div className={s.percent}>
            <strong>{Math.floor(todayTotal * 100 / goal).toLocaleString(localeFor(lang))}%</strong>
            <span>{t("dari", "of")} {money(goal)}</span>
          </div>
          <div className={s.progress} role="progressbar" aria-label={t("Penjualan hari ini", "Today’s sales")}
            aria-valuenow={Math.min(goal, todayTotal)} aria-valuemax={goal} aria-valuetext={money(todayTotal)}>
            <span style={{ width: Math.min(100, share * 100) + "%" }}/>
          </div>
          <p>{remaining === 0 ? t("Target tercapai", "Target reached")
            : remaining > 0 ? t("Kurang " + money(remaining) + " lagi", money(remaining) + " to go")
            : t("Melampaui target " + money(-remaining), money(-remaining) + " above target")}</p>
        </> : <p>{t("Belum ada target harian.", "No daily target set.")}</p>}
      </section>
      <section className={s.stock}>
        <div className={s.row}>
          <h2>{t("Stok menipis", "Low stock")}{stock.length > 0 && <span> ({stock.length})</span>}</h2>
          <button className={s.link} onClick={onInventory}>{t("Cek stok", "Check inventory")}<ArrowRight size={14}/></button>
        </div>
        {stock.length === 0 ? <p className={s.message}>{state.inventory?.length === 0
          ? t("Tambahkan bahan untuk memantau stok.", "Add ingredients to track stock.")
          : t("Semua bahan di atas batas minimum.", "All ingredients are above their minimums.")}</p>
          : stock.slice(0, 3).map(({ item, amount }) => (
            <div key={item.id} className={s.stockItem}>
              <div>
                <strong>{nameOf(item.name)}</strong>
                <p>{amount.toLocaleString(localeFor(lang))} {nameOf(item.unit)} {t("tersisa", "left")}</p>
                <small>{t("Minimum", "Minimum")} {item.reorderPoint.toLocaleString(localeFor(lang))} {nameOf(item.unit)}</small>
              </div>
              {onPurchase && <button type="button" onClick={() => onPurchase(item.id)}
                aria-label={t("Beli ", "Restock ") + nameOf(item.name)}>
                <Plus size={15}/>{t("Beli", "Restock")}
              </button>}
            </div>
          ))}
        {ingredient && (ingredient.supplier || recipes.length > 0) && (
          <dl className={s.sources}>
            {ingredient.supplier && <><dt>{t("Pemasok", "Supplier")}</dt><dd>{ingredient.supplier}</dd></>}
            {recipes.length > 0 && <>
              <dt>{t("Dipakai di", "Used in")}</dt>
              <dd>{recipes.slice(0, 4).map(product => nameOf(product.name)).join(", ")}
                {recipes.length > 4 && " +" + (recipes.length - 4)}
              </dd>
            </>}
          </dl>
        )}
      </section>
    </div>
  );
}

export function BestSellers({ products, nameOf, onProducts, children }: {
  products: ReturnType<typeof getProductSales>; nameOf: Label; onProducts: () => void; children: ReactNode;
}) {
  const { lang, t } = useLanguage();
  const total = products.reduce((sum, product) => sum + product.count, 0);
  return (
    <section className={s.best}>
      <div className={s.row}>
        <h2>{t("Menu terlaris", "Best sellers")}</h2>
        <button className={s.link} onClick={onProducts}>{t("Semua menu", "All items")}<ArrowRight size={14}/></button>
      </div>
      {!products.length && <p className={s.message}>{t("Belum ada menu terjual.", "No items sold in this period.")}</p>}
      <ol>
        {products.slice(0, 4).map(product => (
          <li key={product.id}>
            {product.image ? <Image src={product.image} alt="" width={42} height={42}/> : <span className={s.fallback}/>}
            <div>
              <strong>{nameOf(product.name)}</strong>
              <small>{product.count.toLocaleString(localeFor(lang))} {t("terjual", "sold")} · {Math.round(product.count * 100 / total)}% {t("dari total", "of items")}</small>
            </div>
            <span>{product.revenue === null ? "—" : formatMoney(product.revenue, lang)}</span>
          </li>
        ))}
      </ol>
      {products.length > 0 && children}
    </section>
  );
}

export function RecentSales({ sales, customerLabel, paymentLabel, onReceipt, onAll }: {
  sales: Sale[]; customerLabel: Label; paymentLabel: Label; onReceipt: (sale: Sale) => void; onAll: () => void;
}) {
  const { lang, t } = useLanguage();
  const locale = localeFor(lang);
  const latest = [...sales].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);
  return (
    <section className={s.latest}>
      <div className={s.row}>
        <h2>{t("Transaksi terbaru", "Recent transactions")}</h2>
        <button className={s.link} onClick={onAll}>{t("Lihat semua", "View all")}<ArrowRight size={14}/></button>
      </div>
      {!latest.length && <p className={s.message}>{t("Belum ada transaksi pada periode ini.", "No transactions in this period.")}</p>}
      {latest.map(sale => (
        <button key={sale.id} className={s.receipt} onClick={() => onReceipt(sale)}>
          <span>
            <strong>{customerLabel(sale.customerName)}</strong>
            <small>#{sale.id.slice(-6).toUpperCase()} · {formatBusinessShortDate(sale.createdAt, locale)} · {formatBusinessTime(sale.createdAt, locale)}</small>
          </span>
          <span className={s.method}>{paymentLabel(sale.payment)}</span>
          <span className={s.amount}>{formatMoney(sale.total, lang)}<ChevronRight size={16}/></span>
        </button>
      ))}
    </section>
  );
}
