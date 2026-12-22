import { useState } from "react";
import { ArrowDownWideNarrow, Pencil, Printer, Search, Trash2, X } from "lucide-react";
import type { BusinessState, Customer, Expense, TeamMember, getSalesFinancials } from "@/lib/laris-data";
import { formatBusinessShortDate, formatBusinessTime } from "@/lib/business-time";
import { formatMoney, localeFor } from "@/lib/language";
import { workspaceText } from "@/lib/workspace-i18n";
import { EmptyState } from "./laris-visuals";
import { useLanguage } from "./language";

type MemberRole = TeamMember["role"];
type AssignedRole = Exclude<MemberRole, "owner">;
type LabelSetter = (value: string) => void;
type Label = (value: string) => string;

function useBusinessLabels() {
  const { lang, t } = useLanguage();
  const locale = localeFor(lang);
  return {
    t, locale,
    ui: (text: string) => workspaceText(text, lang),
    money: (value: number) => formatMoney(value, lang),
    date: (value: string) => formatBusinessShortDate(value, locale),
    number: (value: number) => value.toLocaleString(locale),
  };
}

export function CustomerDirectory({ customers, today, demo, query, onQuery, segment, onSegment, initials, edit, remove }: {
  customers: Customer[]; today: string; demo: boolean;
  query: string; onQuery: LabelSetter; segment: string; onSegment: LabelSetter;
  initials: Label; edit?: (customer: Customer) => void; remove?: (customer: Customer) => void;
}) {
  const { t, ui, locale, number, date, money } = useBusinessLabels();
  const [sort, setSort] = useState("default");
  const search = query.trim().toLowerCase();
  const matches = customers.filter(person => (segment === "Semua" || person.segment === segment)
    && (person.name + " " + person.phone).toLowerCase().includes(search));
  const sortKeys = [
    { key: "name", label: t("Nama", "Name") },
    { key: "lastVisit", label: ui("Kunjungan terakhir") },
    { key: "visits", label: ui("Kunjungan") },
    { key: "totalSpent", label: ui("Total belanja") },
    { key: "points", label: ui("Poin") },
  ];
  if (sort === "name") matches.sort((a, b) => a.name.localeCompare(b.name, locale));
  if (sort === "lastVisit") matches.sort((a, b) => (b.visits ? b.lastVisit : "").localeCompare(a.visits ? a.lastVisit : ""));
  if (sort === "visits" || sort === "totalSpent" || sort === "points") matches.sort((a, b) => b[sort] - a[sort]);

  const summary = [
    { label: t("Pelanggan terdaftar", "Registered customers"), value: customers.length },
    { label: t("Pelanggan berulang", "Repeat customers"), value: customers.filter(c => c.visits > 1).length },
    { label: t("Berkunjung hari ini", "Visited today"), value: customers.filter(c => c.visits > 0 && c.lastVisit?.startsWith(today)).length },
    { label: t("Poin loyalitas", "Loyalty points"), value: customers.reduce((sum, c) => sum + c.points, 0) },
  ];
  const segments = ["Semua", "Juara", "Setia", "Potensial", "Berisiko", "Hilang"];
  const sortLabel = t("Urutkan", "Sort by");
  const segmentLabel = ui("Segmen");
  const actions = Boolean(edit || remove);
  return (
    <div className="biz people-book">
      <dl className="panel people-totals" data-tour="customer-activity">
        {summary.map(item => <div key={item.label}><dt>{item.label}</dt><dd>{number(item.value)}</dd></div>)}
      </dl>
      <section className="panel biz-paper" aria-label={ui("Daftar pelanggan")}>
        <div className="people-tools">
          <label className="people-search">
            <Search size={17}/>
            <input type="search" aria-label={ui("Cari pelanggan berdasarkan nama atau telepon")}
              value={query} onChange={event => onQuery(event.target.value)}
              placeholder={t("Cari nama atau nomor telepon", "Search by name or phone")}/>
          </label>
          <div className="people-segments" role="group" aria-label={segmentLabel}>
            {segments.map(key => (
              <button key={key} aria-pressed={segment === key} onClick={() => onSegment(key)}>{ui(key)}</button>
            ))}
          </div>
          <select className="people-filter" aria-label={segmentLabel} value={segment} onChange={event => onSegment(event.target.value)}>
            {segments.map(key => <option key={key} value={key}>{key === "Semua" ? t("Semua segmen", "All segments") : ui(key)}</option>)}
          </select>
          <label className="people-sort">
            <ArrowDownWideNarrow size={16}/>
            <select aria-label={sortLabel} value={sort} onChange={event => setSort(event.target.value)}>
              <option value="default">{sortLabel}</option>
              {sortKeys.map(item => <option key={item.key} value={item.key}>{item.label}</option>)}
            </select>
          </label>
        </div>
        {matches.length ? (
          <table className="biz-table people-table" aria-label={ui("Daftar pelanggan")}>
            <thead><tr>
              <th>{t("Pelanggan", "Customer")}</th><th>{segmentLabel}</th>
              <th>{ui("Kunjungan")}</th><th>{ui("Total belanja")}</th>
              <th>{ui("Poin")}</th><th>{ui("Kunjungan terakhir")}</th>
              {actions && <th aria-label={t("Tindakan", "Actions")}/>}
            </tr></thead>
            <tbody>{matches.map(person => (
              <tr key={person.id}>
                <td className="people-person">
                  <div className="biz-identity">
                    <span className="biz-monogram" aria-hidden="true">{initials(person.name)}</span>
                    <div><strong>{person.name}</strong><small>{person.phone}</small></div>
                  </div>
                </td>
                <td className="people-type"><span data-group={person.segment}>{ui(person.segment)}</span></td>
                <td data-title={ui("Kunjungan")}>{number(person.visits)}</td>
                <td data-title={ui("Total belanja")}><strong>{money(person.totalSpent)}</strong></td>
                <td data-title={ui("Poin")}>{number(person.points)}</td>
                <td className="people-last" data-title={ui("Kunjungan terakhir")}>{person.visits && person.lastVisit ? date(person.lastVisit) : "—"}</td>
                {actions && <td className="biz-controls">
                  {edit && <button onClick={() => edit(person)} title={ui("Ubah")} aria-label={ui("Ubah") + " " + person.name}><Pencil size={15}/></button>}
                  {remove && <button className="biz-remove" onClick={() => remove(person)} title={ui("Hapus")} aria-label={ui("Hapus") + " " + person.name}><Trash2 size={15}/></button>}
                </td>}
              </tr>
            ))}</tbody>
          </table>
        ) : (
          <EmptyState title={customers.length ? ui("Belum ada pelanggan di sini") : t("Belum ada pelanggan", "No customers yet")}
            description={customers.length ? ui("Coba segmen atau kata kunci lainnya.") : t("Tambahkan pelanggan untuk mencatat kunjungan dan poin.", "Add a customer to track visits and points.")}/>
        )}
      </section>
      <p className="biz-note">{demo && ui("Data pelanggan fiktif untuk demo. ")}{ui("Segmen dihitung dari kunjungan dan waktu kunjungan terakhir, bukan skor kredit atau rekomendasi pemasaran.")}</p>
    </div>
  );
}

export function DailyFinances({ today, totals, expenses, spent, target, menuCount, recipeCount, inventoryCount, lowCount, nameOf, remove }: {
  today: string; totals: ReturnType<typeof getSalesFinancials>; expenses: Expense[]; spent: number;
  target: number; menuCount: number; recipeCount: number; inventoryCount: number; lowCount: number;
  nameOf: Label; remove?: (expense: Expense) => void;
}) {
  const { t, ui, locale, date, money, number } = useBusinessLabels();
  const [todayOnly, setTodayOnly] = useState(false);
  const net = totals.grossProfit === null ? null : totals.grossProfit - spent;
  const available = (value: number | null) => value === null ? ui("Tidak tersedia") : money(value);
  const lines = [
    [ui("Pendapatan penjualan"), money(totals.revenue)],
    [t("Harga pokok penjualan", "Cost of goods sold"), totals.cost === null ? available(null) : "− " + money(totals.cost)],
    [t("Laba kotor", "Gross profit"), available(totals.grossProfit)],
    [t("Biaya operasional", "Operating expenses"), "− " + money(spent)],
  ];
  const checks = [
    { label: ui("Target penjualan hari ini"), value: totals.revenue, total: target, format: money, isTarget: true },
    { label: ui("Menu dengan resep"), value: recipeCount, total: menuCount, format: number },
    { label: ui("Bahan di atas batas minimum"), value: inventoryCount - lowCount, total: inventoryCount, format: number },
  ];
  const ordered = [...expenses].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const rows = todayOnly ? ordered.filter(item => item.createdAt.startsWith(today)) : ordered.slice(0, 15);

  return (
    <div className="biz money-book">
      <div className="biz-split">
        <section className="panel biz-paper money-statement" data-tour="finance">
          <div className="biz-title">
            <h2>{t("Laba rugi hari ini", "Today’s profit and loss")}</h2>
            <button className="biz-print" onClick={() => window.print()}><Printer size={15}/>{ui("Cetak laporan")}</button>
          </div>
          <time dateTime={today}>{new Date(today + "T12:00:00").toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" })}</time>
          <div className="money-net">
            <strong>{available(net)}</strong>
            <span>{net !== null && net < 0 ? t("Rugi bersih", "Net loss") : t("Laba bersih", "Net profit")}</span>
          </div>
          <dl className="money-lines">{lines.map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
          <p className="biz-note">
            {totals.cost === null
              ? t(`Data HPP hilang pada ${totals.missingCostLines} entri sehingga laba belum tersedia.`, `Missing costs in ${totals.missingCostLines} historical entries prevent calculating profit.`)
              : t("HPP menggunakan biaya saat penjualan.", "Costs reflect prices at the time of sale.")} {ui("Belum merupakan laporan SAK EMKM lengkap.")}
          </p>
        </section>
        <section className="money-checks">
          <h2>{ui("Kontrol operasional")}</h2>
          {checks.map(({ label, value, total, format, isTarget }) => {
            const percent = total > 0 ? value * 100 / total : null;
            return (
              <div key={label} className="money-check">
                <div><span>{label}</span><strong>{percent === null ? "—" : number(isTarget ? Math.floor(percent) : Math.round(percent)) + "%"}</strong></div>
                <div className="money-track"><span style={{ width: Math.min(100, percent ?? 0) + "%" }}/></div>
                <small>{percent === null ? t("Belum ada data", "No data yet") : format(value) + " " + t("dari", "of") + " " + format(total)}</small>
              </div>
            );
          })}
          <p>{ui("Indikator internal dari data usaha, bukan skor kredit, persetujuan pembiayaan, atau rekomendasi lembaga keuangan.")}</p>
        </section>
      </div>
      <section className="panel biz-paper">
        <div className="biz-title">
          <h2>{ui("Catatan pengeluaran")}</h2>
          <div className="money-range" role="group" aria-label={t("Periode pengeluaran", "Expense period")}>
            <button aria-pressed={!todayOnly} onClick={() => setTodayOnly(false)}>{t("15 terbaru", "Latest 15")}</button>
            <button aria-pressed={todayOnly} onClick={() => setTodayOnly(true)}>{t("Hari ini", "Today")}</button>
          </div>
        </div>
        {!rows.length ? (
          <EmptyState title={todayOnly ? t("Belum ada pengeluaran hari ini", "No expenses today") : ui("Belum ada pengeluaran")}
            description={ui("Catat biaya operasional untuk melihat untung bersih yang lebih lengkap.")}/>
        ) : (
          <table className="biz-table money-table" aria-label={ui("Catatan pengeluaran")}>
            <thead><tr>
              <th>{ui("Keperluan")}</th><th>{ui("Kategori")}</th>
              <th>{ui("Tanggal")}</th><th>{t("Jumlah", "Amount")}</th>{remove && <th aria-label={ui("Hapus")}/>}
            </tr></thead>
            <tbody>{rows.map(expense => (
              <tr key={expense.id}>
                <td><strong>{nameOf(expense.description)}</strong></td>
                <td>{ui(expense.category)}</td><td>{date(expense.createdAt)}</td>
                <td><strong>{money(expense.amount)}</strong></td>
                {remove && <td className="biz-controls">
                  <button className="biz-remove" onClick={() => remove(expense)} title={ui("Hapus")}
                    aria-label={ui("Hapus") + " " + nameOf(expense.description)}><Trash2 size={15}/></button>
                </td>}
              </tr>
            ))}</tbody>
          </table>
        )}
      </section>
    </div>
  );
}

export function TeamAccess({ state, demo, roleLabels, roleDetails, initials, canReadLog, changeRole, remove }: {
  state: BusinessState; demo: boolean; roleLabels: Record<MemberRole, string>; roleDetails: Record<MemberRole, string>;
  initials: Label; canReadLog: boolean; changeRole?: (member: TeamMember, role: AssignedRole) => void; remove?: (member: TeamMember) => void;
}) {
  const { ui, t, locale, date, number, money } = useBusinessLabels();
  const time = (value: string) => formatBusinessTime(value, locale);
  const members: TeamMember[] = state.members ?? (demo ? [
    { id: "demo-owner", name: state.business.owner, email: "", role: "owner" },
    { id: "demo-manager", name: "Aulia Putri", email: "", role: "manager" },
    { id: "demo-kasir", name: "Dimas Pratama", email: "", role: "kasir" },
    { id: "demo-dapur", name: "Nadia Safira", email: "", role: "dapur" },
  ] : []);
  const eventLabels: Record<string, string> = {
    "business.create": "Workspace dibuat", "product.save": "Menu atau resep disimpan",
    "inventory.save": "Bahan atau stok diperbarui", "membership.create": "Anggota tim ditambahkan",
    "sale.complete": "Transaksi diselesaikan", "purchase.record": "Pembelian dicatat",
    "product.delete": "Menu dihapus", "inventory.delete": "Bahan dihapus",
    "customer.delete": "Pelanggan dihapus", "customer.update": "Data pelanggan diperbarui",
    "expense.delete": "Pengeluaran dihapus", "membership.remove": "Anggota dikeluarkan",
    "membership.update_role": "Peran anggota diubah",
  };
  const activity = demo
    ? state.sales.filter(sale => !sale.id.startsWith("seed")).slice(-5).reverse().map(sale => ({
      id: sale.id, title: ui("Transaksi #") + sale.id.slice(-6).toUpperCase(),
      detail: ui(sale.channel) + " · " + ui("Lunas"), timestamp: sale.createdAt, amount: money(sale.total),
    }))
    : (canReadLog ? state.activities ?? [] : []).map(item => ({
      id: item.id, title: ui(eventLabels[item.action] ?? item.action),
      detail: item.actorName + " · " + item.entity, timestamp: item.createdAt, amount: "",
    }));

  return (
    <div className="biz biz-split crew-book">
      <section className="panel biz-paper crew-list">
        <h2>{demo ? t("Anggota demo", "Demo members") : t("Anggota tim", "Team members")} <span>({number(members.length)})</span></h2>
        <p className="biz-note">
          {demo ? t("Masuk ke akun usaha untuk mengundang anggota tim.", "Sign in to your business account to invite team members.")
            : t("Setiap anggota masuk dengan akun sendiri. Hanya pemilik yang bisa mengubah akses.", "Each member signs in separately. Only the owner can change access.")}
        </p>
        {members.length ? members.map(member => (
          <article key={member.id} className="crew-member">
            <span className="biz-monogram" data-role={member.role} aria-hidden="true">{initials(member.name)}</span>
            <div>
              <h3>{member.name}</h3>
              {member.email && <small>{member.email}</small>}
            </div>
            {member.role !== "owner" && changeRole && remove ? (
              <div className="biz-controls">
                <select aria-label={ui("Ubah peran") + " · " + member.name} value={member.role}
                  onChange={event => changeRole(member, event.target.value as AssignedRole)}>
                  {(["manager", "kasir", "dapur"] as const).map(role => <option key={role} value={role}>{roleLabels[role]}</option>)}
                </select>
                <button className="biz-remove" title={ui("Keluarkan anggota")}
                  aria-label={ui("Keluarkan anggota") + " · " + member.name} onClick={() => remove(member)}><X size={17}/></button>
              </div>
            ) : <strong>{roleLabels[member.role]}</strong>}
            <p>{ui(roleDetails[member.role])}</p>
          </article>
        )) : <EmptyState title={ui("Belum ada anggota tim")} description={ui("Undang anggota dengan email untuk berbagi workspace sesuai perannya.")}/>}
      </section>
      <section className="panel biz-paper crew-feed">
        <h2>{ui(demo ? "Aktivitas demo" : "Aktivitas workspace")}</h2>
        {activity.length ? <>
          <p className="biz-note">{ui(demo ? "Transaksi terbaru yang tercatat di browser ini." : "Peristiwa terbaru dari audit log server.")}</p>
          <ol>{activity.map(item => (
            <li key={item.id}>
              <div><strong>{item.title}</strong>{item.amount && <b>{item.amount}</b>}</div>
              <div><span>{item.detail}</span><time dateTime={item.timestamp}>{date(item.timestamp)} · {time(item.timestamp)}</time></div>
            </li>
          ))}</ol>
          {demo && <p className="biz-note">{ui("Aktivitas lokal bukan audit log keamanan yang terverifikasi.")}</p>}
        </> : <EmptyState title={canReadLog || demo ? ui("Belum ada aktivitas") : ui("Aktivitas terbatas")}
          description={demo ? ui("Transaksi terbaru yang tercatat di browser ini.")
            : canReadLog ? ui("Aktivitas workspace akan muncul di sini.") : ui("Audit log hanya tersedia untuk owner dan manager.")}/>}
      </section>
    </div>
  );
}
