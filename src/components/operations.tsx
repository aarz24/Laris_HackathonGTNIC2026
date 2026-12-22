import Image from "next/image";
import { useState, type ReactNode } from "react";
import { ArrowRight, ArrowUpRight, Check, Pencil, Plus, Search, Trash2, Upload } from "lucide-react";
import { getStock, type BusinessState, type InventoryItem, type Product } from "@/lib/laris-data";
import { formatBusinessShortDate, formatBusinessTime } from "@/lib/business-time";
import { formatMoney, localeFor } from "@/lib/language";
import { workspaceText } from "@/lib/workspace-i18n";
import { useLanguage } from "./language";

type Label = (value: string) => string;
type Ingredients = { inventory: InventoryItem[]; nameOf: Label };
type StockProps = Ingredients & { state: BusinessState };

function useLabels() {
  const { lang, t } = useLanguage();
  const locale = localeFor(lang);
  const ui = (text: string) => workspaceText(text, lang);
  const money = (amount: number) => formatMoney(amount, lang);
  const supplier = (item: InventoryItem) => !item.supplier || item.supplier === "Belum diatur"
    ? ui("Belum diatur") : item.supplier;
  const date = (iso: string) => formatBusinessShortDate(iso, locale) + " · " + formatBusinessTime(iso, locale);
  return { t, ui, locale, money, supplier, date };
}

function SearchBox({ label, value, onChange }: {
  label: string; value: string; onChange: (value: string) => void;
}) {
  return (
    <label className="ops-search">
      <Search size={16} aria-hidden="true"/>
      <input type="search" placeholder={label} aria-label={label} value={value}
        onChange={event => onChange(event.target.value)}/>
    </label>
  );
}

function NoResults({ reset }: { reset: () => void }) {
  const { t } = useLanguage();
  return (
    <div className="ops-empty" role="status">
      <p>{t("Tidak ada hasil yang cocok.", "No matches found.")}</p>
      <button className="ops-link" onClick={reset}>{t("Hapus filter", "Clear filters")}</button>
    </div>
  );
}

export function ProductCatalog({ products, inventory, nameOf, categoryLabel, onRecipe }: Ingredients & {
  products: Product[]; categoryLabel: Label; onRecipe: (product: Product) => void;
}) {
  const { t, ui, money, locale } = useLabels();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const categories = [...new Set(products.map(product => product.category).filter(Boolean))];
  const selected = category && categories.includes(category) ? category : null;
  const keyword = search.trim().toLowerCase();
  const matchingIngredients = new Set(inventory
    .filter(item => nameOf(item.name).toLowerCase().includes(keyword)).map(item => item.id));
  const visible = products.filter(product => (!selected || selected === product.category) &&
    (!keyword || nameOf(product.name).toLowerCase().includes(keyword) ||
      product.recipe.some(line => matchingIngredients.has(line.itemId))));
  return (
    <section className="ops-catalog" aria-label={ui("Koleksi menu")}>
      <div className="ops-toolbar">
        <div className="ops-select" role="group" aria-label={t("Kategori menu", "Product category")}>
          <button aria-pressed={!selected} onClick={() => setCategory(null)}>
            {t("Semua", "All")} <span>{products.length.toLocaleString(locale)}</span>
          </button>
          {categories.map(value => <button key={value} aria-pressed={selected === value}
            onClick={() => setCategory(value)}>{categoryLabel(value)}</button>)}
        </div>
        <SearchBox label={t("Cari menu atau bahan", "Search products or ingredients")} value={search} onChange={setSearch}/>
      </div>
      {!visible.length && <NoResults reset={() => { setSearch(""); setCategory(null); }}/>}
      <div className="ops-cards">
        {visible.map(product => {
          const count = product.recipe.length;
          const margin = product.price > 0 ? (product.price - product.cost) / product.price : null;
          return (
            <button key={product.id} className="ops-product" onClick={() => onRecipe(product)}>
              {product.image ? <Image src={product.image} alt="" width={160} height={160}/>
                : <span className="ops-placeholder" aria-hidden="true">{product.name.slice(0, 1)}</span>}
              <span className="ops-description">
                <strong>{nameOf(product.name)}</strong>
                <span>{categoryLabel(product.category)} · {count ? count.toLocaleString(locale) +
                  " " + t("bahan", count === 1 ? "ingredient" : "ingredients") : ui("Belum ada resep")}</span>
                {product.active === false && <b>{ui("Nonaktif")}</b>}
                <span className="ops-link">{ui("Lihat resep")}<ArrowUpRight size={13}/></span>
              </span>
              <span className="ops-prices">
                <span>{t("Harga jual", "Price")}<strong>{money(product.price)}</strong></span>
                <span>{t("HPP", "Cost")}<strong>{money(product.cost)}</strong></span>
                <span>Margin<strong className={margin !== null && margin < 0 ? "ops-warn" : ""}>
                  {margin === null ? "—" : margin.toLocaleString(locale, { style: "percent" })}
                </strong></span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function InventoryList({ state, inventory, nameOf, onEdit, onDelete, onBuy, children }: StockProps & {
  onEdit?: (item: InventoryItem) => void; onDelete?: (item: InventoryItem) => void;
  onBuy?: (id: string) => void; children: ReactNode;
}) {
  const { t, ui, locale, money, supplier } = useLabels();
  const [search, setSearch] = useState("");
  const [lowOnly, setLowOnly] = useState(false);
  const keyword = search.trim().toLowerCase();
  const rows = inventory.map(item => {
    const stock = getStock(state, item.id);
    return { item, stock, low: stock <= item.reorderPoint };
  });
  const lowCount = rows.filter(row => row.low).length;
  const visible = rows.filter(({ item, low }) => (low || !lowOnly) &&
    [nameOf(item.name), supplier(item)].some(value => value.toLowerCase().includes(keyword)))
    .sort((a, b) => Number(b.low) - Number(a.low));
  return (
    <section className="ops-sheet">
      <div className="ops-heading"><h2>{ui("Persediaan bahan")}</h2>{children}</div>
      {!inventory.length ? <p className="ops-empty">{onEdit
        ? ui("Tambahkan bahan dan stok awal untuk mulai menyusun resep.") : ui("Pemilik atau manager belum menambahkan bahan.")}</p> : <>
        <div className="ops-toolbar">
          <div className="ops-select" role="group" aria-label={t("Status stok", "Stock status")}>
            <button aria-pressed={!lowOnly} onClick={() => setLowOnly(false)}>
              {t("Semua", "All")} <span>{inventory.length.toLocaleString(locale)}</span>
            </button>
            <button aria-pressed={lowOnly} onClick={() => setLowOnly(true)}>
              {ui("Stok menipis")} <span className={lowCount ? "ops-warn" : ""}>{lowCount.toLocaleString(locale)}</span>
            </button>
          </div>
          <SearchBox label={t("Cari bahan atau pemasok", "Search ingredients or suppliers")} value={search} onChange={setSearch}/>
        </div>
        {!visible.length ? <NoResults reset={() => { setSearch(""); setLowOnly(false); }}/> :
          <table className="ops-table ops-stock">
            <thead><tr>
              <th>{ui("Bahan")}</th>
              <th>{t("Biaya satuan", "Unit cost")}</th>
              <th>{t("Stok", "On hand")}</th>
              <th>Minimum</th>
              <th>Status</th>
              <th aria-label={t("Tindakan", "Actions")}/>
            </tr></thead>
            <tbody>{visible.map(({ item, stock, low }) => {
              const unit = nameOf(item.unit);
              const title = nameOf(item.name);
              return (
                <tr key={item.id} className={low ? "ops-item ops-low" : "ops-item"}>
                  <td><strong>{title}</strong><small>{supplier(item)}</small></td>
                  <td>{money(item.cost)} / {unit}</td>
                  <td><strong>{stock.toLocaleString(locale)} {unit}</strong></td>
                  <td><span>Minimum </span>{item.reorderPoint.toLocaleString(locale)} {unit}</td>
                  <td>{low ? ui("Stok menipis") : ui("Stok aman")}</td>
                  <td><div className="ops-actions">
                    {onEdit && <button className="ops-edit" aria-label={ui("Ubah / opname") + " " + title}
                      title={ui("Ubah / opname")} onClick={() => onEdit(item)}>
                      <Pencil size={15}/><span>{ui("Ubah / opname")}</span>
                    </button>}
                    {onDelete && <button className="ops-delete" aria-label={ui("Hapus") + " " + title}
                      title={ui("Hapus")} onClick={() => onDelete(item)}><Trash2 size={15}/></button>}
                    <button className="ops-button" aria-label={ui("Beli") + " " + title}
                      disabled={!onBuy} onClick={() => onBuy?.(item.id)}><Plus size={15}/>{ui("Beli")}</button>
                  </div></td>
                </tr>
              );
            })}</tbody>
          </table>}
      </>}
    </section>
  );
}

export function MovementLedger({ state, inventory, nameOf }: StockProps) {
  const { ui, date, locale } = useLabels();
  const entries = state.stockMovements.slice(-10).reverse();
  return (
    <>
      <div className="ops-heading"><h2>{ui("Pergerakan stok terbaru")}</h2></div>
      {!entries.length ? <p className="ops-empty">{ui("Penjualan, pembelian, dan opname barumu akan tampil di sini.")}</p> :
        <ul className="ops-list ops-ledger">
          {entries.map(entry => {
            const item = inventory.find(ingredient => ingredient.id === entry.itemId);
            return (
              <li key={entry.id}>
                <strong>{nameOf(item?.name ?? entry.itemId)}</strong>
                <span>{entry.type === "sale" ? ui("Penjualan") : entry.type === "purchase" ? ui("Pembelian")
                  : entry.reference === "opening" ? ui("Stok awal") : ui("Penyesuaian / opname")}</span>
                <span>{date(entry.createdAt)}</span>
                <strong className={entry.quantity < 0 ? "ops-warn" : "ops-credit"}>
                  {entry.quantity.toLocaleString(locale, { signDisplay: "exceptZero" })} {item && nameOf(item.unit)}
                </strong>
              </li>
            );
          })}
        </ul>}
    </>
  );
}

type Buy = (ingredientId?: string) => void;

function SupplierDirectory({ inventory, nameOf, onBuy }: Ingredients & { onBuy?: Buy }) {
  const { t, ui, supplier, locale } = useLabels();
  const [search, setSearch] = useState("");
  const keyword = search.trim().toLowerCase();
  const groups = new Map<string, InventoryItem[]>();
  for (const item of inventory) {
    const vendor = supplier(item);
    if (!vendor.toLowerCase().includes(keyword) && !nameOf(item.name).toLowerCase().includes(keyword)) continue;
    const list = groups.get(vendor) ?? [];
    list.push(item);
    groups.set(vendor, list);
  }
  return (
    <section className="ops-sheet">
      <div className="ops-heading"><h2>{t("Pemasok", "Suppliers")}</h2></div>
      {!inventory.length ? <p className="ops-empty">{ui("Belum ada bahan baku")}</p> : <>
        <SearchBox label={t("Cari pemasok atau bahan", "Find suppliers or ingredients")} value={search} onChange={setSearch}/>
        {!groups.size && <NoResults reset={() => setSearch("")}/>}
        <ul className="ops-list ops-directory">
          {Array.from(groups).sort(([a], [b]) => a.localeCompare(b, locale)).map(([vendor, items]) => (
            <li key={vendor} className="ops-vendor">
              <strong>{vendor}</strong>
              {items.map(item => onBuy ? (
                <button key={item.id} className="ops-vendor-buy"
                  aria-label={ui("Beli") + " " + nameOf(item.name) + " · " + vendor}
                  title={ui("Catat pembelian")} onClick={() => onBuy(item.id)}>
                  {nameOf(item.name)}<Plus size={16}/>
                </button>
              ) : <span key={item.id}>{nameOf(item.name)}</span>)}
            </li>
          ))}
        </ul>
      </>}
    </section>
  );
}

export function PurchaseDesk({ state, inventory, nameOf, lowStock, onForecast, onBuy }: StockProps & {
  lowStock: InventoryItem[]; onForecast: () => void; onBuy?: Buy;
}) {
  const { ui, t, locale, money, supplier, date } = useLabels();
  const history = [...state.purchases].reverse().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const items = new Map(inventory.map(item => [item.id, item]));
  return (
    <div className="ops-purchases">
      <div className="ops-main">
        <section className="ops-sheet ops-reorder">
          <div className="ops-heading">
            <h2>{ui("Stok menipis")} ({lowStock.length.toLocaleString(locale)})</h2>
            <button className="ops-link" onClick={onForecast}>{t("Daftar belanja", "Shopping list")}<ArrowRight size={14}/></button>
          </div>
          {!lowStock.length ? <p className="ops-empty">{inventory.length
            ? ui("Semua stok aman") : ui("Belum ada bahan baku")}</p> :
            <ul className="ops-list">
              {lowStock.map(item => (
                <li key={item.id}>
                  <div><strong>{nameOf(item.name)}</strong><small>{supplier(item)}</small></div>
                  <div><strong>{getStock(state, item.id).toLocaleString(locale)} {nameOf(item.unit)} {t("tersisa", "left")}</strong>
                    <small>Minimum {item.reorderPoint.toLocaleString(locale)} {nameOf(item.unit)}</small></div>
                  <button className="ops-button" aria-label={t("Beli ", "Restock ") + nameOf(item.name)}
                    disabled={!onBuy} onClick={() => onBuy?.(item.id)}><Plus size={15}/>{t("Beli", "Restock")}</button>
                </li>
              ))}
            </ul>}
        </section>
        <section className="ops-sheet ops-history">
          <div className="ops-heading">
            <h2>{ui("Riwayat pembelian")}</h2>
            <button className="ops-link" disabled={!onBuy} onClick={() => onBuy?.()}>
              <Upload size={15}/>{ui("Catat dari nota")}
            </button>
          </div>
          {!history.length ?
            <div className="ops-empty">
              <strong>{t("Belum ada pembelian", "No purchases yet")}</strong>
              <p>{ui("Pembelian yang dicatat otomatis menambah persediaan.")}</p>
            </div>
            : <ul className="ops-list">
              {history.map(purchase => {
                const item = items.get(purchase.itemId);
                return (
                  <li key={purchase.id}>
                    <div><strong>{nameOf(item?.name ?? purchase.itemId)}</strong>
                      <small>#{purchase.id.slice(-6).toUpperCase()} · {date(purchase.createdAt)}</small>
                    </div>
                    <span>{purchase.quantity.toLocaleString(locale)} {item && nameOf(item.unit)}</span>
                    <div><strong>{money(purchase.total)}</strong><small><Check size={13}/>{ui("Diterima")}</small></div>
                  </li>
                );
              })}
            </ul>}
        </section>
      </div>
      <SupplierDirectory inventory={inventory} nameOf={nameOf} onBuy={onBuy}/>
    </div>
  );
}
