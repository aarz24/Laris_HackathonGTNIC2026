import { useRef, useState } from "react";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { formatBusinessShortDate, formatBusinessTime } from "@/lib/business-time";
import { formatMoney, localeFor } from "@/lib/language";
import { getSaleItemName, type Product, type Sale } from "@/lib/laris-data";
import { overviewSales, type OverviewPeriod } from "@/lib/overview";
import { useLanguage } from "./language";
import s from "./transactions.module.css";

const pageSize = 12;
type Method = "all" | Sale["payment"];
type Dates = "all" | OverviewPeriod;
type Label = (name: string) => string;

function itemsText(sale: Sale, products: Product[], nameOf: Label) {
  return sale.items.map(line =>
    line.quantity + "× " + nameOf(getSaleItemName(line, products))
  ).join(", ");
}

export function TransactionLedger({ sales, products, today, nameOf, customerLabel, onReceipt }: {
  sales: Sale[];
  products: Product[];
  today: string;
  nameOf: Label;
  customerLabel: Label;
  onReceipt: (sale: Sale) => void;
}) {
  const { lang, t } = useLanguage();
  const locale = localeFor(lang);
  const [method, setMethod] = useState<Method>("all");
  const [period, setPeriod] = useState<Dates>("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const search = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLUListElement>(null);
  const money = (amount: number) => formatMoney(amount, lang);
  const labels = { all: t("Semua", "All"), Tunai: t("Tunai", "Cash"), QRIS: "QRIS", Transfer: "Transfer" };
  const ranges = {
    all: t("Semua tanggal", "All dates"), today: t("Hari ini", "Today"),
    week: t("7 hari terakhir", "Last 7 days"), month: t("30 hari terakhir", "Last 30 days"),
  };
  const range = period === "all" ? sales : overviewSales(sales, today, period).rangeSales;
  const needle = query.trim().replace(/^#/, "").toLowerCase();
  const found = needle ? range.filter(sale =>
    [sale.id, sale.customerName, customerLabel(sale.customerName)].some(value => value.toLowerCase().includes(needle))
  ) : range;
  const counts = { all: found.length, Tunai: 0, QRIS: 0, Transfer: 0 };
  for (const sale of found) counts[sale.payment]++;
  const matches = found.filter(sale => method === "all" || method === sale.payment)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const total = matches.reduce((sum, sale) => sum + sale.total, 0);
  const pages = Math.max(1, Math.ceil(matches.length / pageSize));
  const current = Math.min(page, pages - 1);
  const first = pageSize * current;
  const visible = matches.slice(first, first + pageSize);

  function paginate(next: number) {
    setPage(next);
    requestAnimationFrame(() => {
      results.current?.scrollIntoView({ block: "start" });
      results.current?.querySelector("button")?.focus({ preventScroll: true });
    });
  }

  return (
    <section className={s.ledger} aria-label={t("Riwayat transaksi", "Transaction history")}>
      <div className={s.summary}>
        <dl aria-live="polite" aria-atomic="true">
          <div><dt>{t("Total penjualan", "Total sales")}</dt><dd>{money(total)}</dd></div>
          <div><dt>{t("Transaksi lunas", "Paid orders")}</dt><dd>{matches.length.toLocaleString(locale)}</dd></div>
          <div><dt>{t("Rata-rata transaksi", "Average sale")}</dt><dd>{matches.length ? money(total / matches.length) : "—"}</dd></div>
        </dl>
        <label className={s.range}>
          <CalendarDays size={16} aria-hidden="true" />
          <select aria-label={t("Periode transaksi", "Transaction period")} value={period}
            onChange={event => { setPeriod(event.target.value as Dates); setPage(0); }}>
            {Object.entries(ranges).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <ChevronDown size={15} aria-hidden="true" />
        </label>
      </div>
      <div className={s.tools}>
        <div className={s.search}>
          <Search size={16} aria-hidden="true" />
          <input ref={search} value={query} type="search"
            aria-label={t("Cari nomor transaksi atau pelanggan", "Find a transaction ID or customer")}
            placeholder={t("Cari nomor struk atau pelanggan", "Search receipt or customer")}
            onChange={event => { setQuery(event.target.value); setPage(0); }} />
          {query && <button onClick={() => { setQuery(""); setPage(0); search.current?.focus(); }}
            aria-label={t("Hapus pencarian", "Clear search")}><X size={16}/></button>}
        </div>
        <div className={s.methods} role="group" aria-label={t("Metode pembayaran", "Payment method")}>
          {(["all", "QRIS", "Tunai", "Transfer"] as const).map(value =>
            <button key={value} type="button" aria-pressed={value === method}
              onClick={() => { setMethod(value); setPage(0); }}>
              {labels[value]} <span aria-hidden="true">{counts[value].toLocaleString(locale)}</span>
            </button>
          )}
        </div>
      </div>
      {visible.length ? <>
        <div className={s.columns} aria-hidden="true">
          <span>{t("Struk", "Receipt")}</span>
          <span>{t("Pelanggan", "Customer")}</span>
          <span>{t("Pesanan", "Order")}</span>
          <span>{t("Pembayaran", "Payment")}</span>
          <span>Total</span>
        </div>
        <ul className={s.results} ref={results}>
          {visible.map(sale => {
            const items = itemsText(sale, products, nameOf);
            return <li key={sale.id}>
              <button className={s.entry} onClick={() => onReceipt(sale)}>
                <span className={s.id} title={sale.id}>
                  <strong>#{sale.id.slice(-6).toUpperCase()}</strong>
                  <time dateTime={sale.createdAt}>{formatBusinessShortDate(sale.createdAt, locale)} · {formatBusinessTime(sale.createdAt, locale)}</time>
                </span>
                <span className={s.customer}>
                  <strong>{customerLabel(sale.customerName)}</strong>
                  <small>{sale.channel === "Kasir" ? t("Kasir", "Register") : t("Etalase", "Storefront")}</small>
                </span>
                <span className={s.items} title={items}>{items || "—"}</span>
                <span className={s.payment}>{labels[sale.payment]}</span>
                <span className={s.amount}>
                  <strong>{money(sale.total)}</strong>
                  {sale.discount > 0 && <small>{t("Hemat", "Saved")} {money(sale.discount)}</small>}
                </span>
                <ChevronRight size={16} aria-hidden="true"/>
              </button>
            </li>;
          })}
        </ul>
        <div className={s.pagination}>
          <span>{first + 1}–{first + visible.length} {t("dari", "of")} {matches.length.toLocaleString(locale)}</span>
          <button disabled={current === 0} onClick={() => paginate(current - 1)} aria-label={t("Sebelumnya", "Previous")}><ChevronLeft size={17}/></button>
          <span>{current + 1} / {pages}</span>
          <button disabled={current === pages - 1} onClick={() => paginate(current + 1)} aria-label={t("Berikutnya", "Next")}><ChevronRight size={17}/></button>
        </div>
      </> : <div className={s.empty}>
        {sales.length ? <>
          <p>{t("Tidak ada transaksi yang cocok.", "No transactions match these filters.")}</p>
          <button onClick={() => { setPeriod("all"); setMethod("all"); setQuery(""); setPage(0); }}>
            {t("Hapus filter", "Clear filters")}
          </button>
        </> : <p>{t("Belum ada transaksi.", "No transactions yet.")}</p>}
      </div>}
    </section>
  );
}
