"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowRight, ArrowUpRight, Check, CheckCircle2, CircleHelp, Coffee, Globe2, Leaf,
  LoaderCircle, MapPin, Milk, Minus, PackageCheck, Plus, RotateCcw, Sparkles, X,
} from "lucide-react";
import { LanguageSwitch, useLanguage } from "@/components/language";
import { formatMoney, localeFor } from "@/lib/language";
import { completeSale, getStock, inventory, products, type CartItem } from "@/lib/laris-data";
import { createRequestSlot, fetchAiJson } from "@/lib/ai-request";
import { analyzeOrder, type RecoveryAnalysis } from "@/lib/order-recovery";
import { createShowcaseState, ingredientLabels as englishIngredients, productLabels as englishProducts } from "@/lib/showcase-data";
import { parseShowcaseOrder, rankSwaps, SHOWCASE_TEXT_LIMIT, type ShowcaseOrder } from "@/lib/showcase-order";
import { VOICE_LIMITS } from "@/lib/voice-order";
import s from "./showcase.module.css";

const cafe = createShowcaseState();
const englishOrder = "Nine iced milk coffees";
const indonesianOrder = "Sembilan es kopi susu";
const menu = new Map(products.map(p => [p.id, p]));
const indonesianProducts = Object.fromEntries(products.map(({ id, name }) => [id, id === "chocolate" ? "Es Cokelat" : name]));
const indonesianIngredients = Object.fromEntries(inventory.map(({ id, name }) => [id, name]));
const formats = { id: new Intl.NumberFormat(localeFor("id")), en: new Intl.NumberFormat(localeFor("en")) };

function useShowcaseLanguage() {
  const { lang, t } = useLanguage();
  const number = formats[lang].format;
  function measure(n: number, id: string) {
    const unit = inventory.find(item => item.id === id)?.unit;
    return number(n) + (unit === "ml" ? " ml" : unit === "g" ? " g" : "");
  }
  return {
    lang, t, number, measure, price: (n: number) => formatMoney(n, lang),
    productLabels: lang === "id" ? indonesianProducts : englishProducts,
    ingredientLabels: lang === "id" ? indonesianIngredients : englishIngredients,
  };
}

// Only known parser messages are localized. Unknown order fragments stay as entered.
const validationMessages = new Map([
  [`Enter an order of up to ${SHOWCASE_TEXT_LIMIT} characters.`, `Pesanan maksimal ${SHOWCASE_TEXT_LIMIT} karakter.`],
  ["Use whole quantities.", "Gunakan bilangan bulat."],
  ["Please shorten the order.", "Persingkat pesanan."],
  ["Use the same customizations for each serving of a menu item.", "Samakan catatan untuk setiap porsi menu yang sama."],
  [`Limit each menu item to ${VOICE_LIMITS.quantity}.`, `Jumlah maksimal tiap menu adalah ${VOICE_LIMITS.quantity}.`],
  ["The same item was requested and excluded.", "Ada menu yang sekaligus dipesan dan dikecualikan."],
  ["Please specify a menu item.", "Sebutkan nama menu."],
]);

type OrderError = "confirm" | "check" | "empty" | string[];

function ErrorMessage({ error }: { error: OrderError }) {
  const { t } = useLanguage();
  if (error === "confirm") return t("Pesanan belum bisa dikonfirmasi. Periksa kembali pesanannya.", "This order could not be confirmed. Please review the items again.");
  if (error === "check") return t("Periksa jumlah dan catatan yang berbeda, atau pilih langsung dari menu.", "Check quantities and conflicting notes, or select items from the menu.");
  if (error === "empty") return t("Pilih minimal satu menu.", "Choose at least one item.");
  const messages: string[] = [];
  const fragments: string[] = [];
  for (const issue of error) {
    const message = validationMessages.get(issue);
    if (message) messages.push(t(message, issue));
    else fragments.push(`“${issue}”`);
  }
  if (fragments.length) {
    const lines = fragments.join(", ");
    messages.push(t(`Periksa kembali ${lines}.`, `Please check ${lines}.`));
  }
  messages.push(t("Gunakan nama menu dan jumlah bulat, atau pilih langsung dari menu.", "Use menu names and whole quantities, or choose from the menu."));
  return messages.join(" ");
}

function swapExplanation(reason: ShowcaseOrder["reason"], name: string) {
  switch (reason) {
    case "preference": return `${name} sesuai dengan keinginan pelanggan dan stok bahan yang tersedia.`;
    case "coffee": return `${name} juga berbahan dasar kopi dan bisa dibuat dengan stok yang ada.`;
    case "price": return `${name} membuat total lebih murah dengan jumlah pesanan yang sama.`;
    default: return `${name} bisa dibuat dengan stok yang ada tanpa mengurangi jumlah pesanan.`;
  }
}

type Review = {
  order: ShowcaseOrder;
  analysis: RecoveryAnalysis;
};

function prepare(order: ShowcaseOrder): Review | null {
  if (!order.items.length || order.unresolved.length) return null;
  const analysis = analyzeOrder(cafe, order.items);
  analysis.alternatives = rankSwaps(order, analysis.alternatives);
  return { order, analysis };
}

function Thumbnail({ id }: { id: string }) {
  // Three items in the original catalog share a placeholder photo.
  if (["chocolate", "cappuccino", "tea"].includes(id)) {
    return <span className={s.placeholder}>{id === "tea" ? <Leaf size={22} /> : <Coffee size={22} />}</span>;
  }
  return <Image className={s.photo} src={menu.get(id)!.image} alt="" width={64} height={64} unoptimized />;
}

function Lines({ items }: { items: CartItem[] }) {
  const { lang, productLabels, price } = useShowcaseLanguage();
  // The local parser normalizes these modifiers in a mix of English and Indonesian.
  function displayNote(note: string) {
    return lang === "id"
      ? note.replace(/\bless sugar\b/g, "kurang gula").replace(/\bless ice\b/g, "sedikit es")
      : note.replace(/\btanpa gula\b/g, "no sugar").replace(/\bsedikit es\b/g, "less ice").replace(/\btanpa es\b/g, "no ice");
  }
  return <div className={s.lines}>{items.map((item, i) => (
    <div className={s.line} key={i}>
      <Thumbnail id={item.productId} />
      <div><strong>{item.quantity} × {productLabels[item.productId]}</strong>
        {item.note && <small>{displayNote(item.note)}</small>}
      </div>
      <span>{price(item.quantity * menu.get(item.productId)!.price)}</span>
    </div>
  ))}</div>;
}

function Shortage({ data, compact = false }: { data: Review; compact?: boolean }) {
  const { t, number, measure, ingredientLabels } = useShowcaseLanguage();
  const { analysis, order } = data;
  const count = order.items.length === 1 ? order.items[0].quantity : 0;
  const capacity = analysis.capacities[0].maxQuantity;
  const shortage = analysis.shortages.length === 1 ? analysis.shortages[0] : null;
  const missing = shortage && measure(shortage.required - shortage.available, shortage.itemId);
  const illustrate = count > 0 && count <= 12 && menu.get(order.items[0].productId)?.category !== "Pastry";
  return <div className={s.shortage}>
    <div className={s.shortHeading}>
      <span>{count ? t(`${number(capacity)} dari ${number(count)} tersedia`, `${number(capacity)} of ${number(count)} available`) : t("Bahan tidak cukup", "Short on ingredients")}</span>
      {missing && <strong>{t(`Kurang ${missing}`, `${missing} short`)}</strong>}
    </div>
    {illustrate && !compact && <div className={s.cups} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => <svg key={i} className={i >= capacity ? s.missing : ""} viewBox="0 0 32 42" fill="none">
        <path d="M5 10h22l-3 28H8z" strokeWidth="2" strokeLinejoin="round" />
        <path d="M4 10V7h24v3H4zm3-3 1-4h16l1 4" strokeWidth="2" strokeLinejoin="round" />
        {i < capacity ? <path d="M6 16h20l-2 14H8z" stroke="none" fill="currentColor"/> : <path d="m12 20 8 8m0-8-8 8" strokeWidth="2" strokeLinecap="round" />}
      </svg>)}
    </div>}
    {analysis.shortages.map(({ itemId, available, required }) => (
      <div key={itemId} className={s.balance}>
        <span>{itemId === "milk" && <Milk size={16} />}{ingredientLabels[itemId]}</span>
        <span>{t(`Sisa ${measure(available, itemId)} · Perlu ${measure(required, itemId)}`,
          `${measure(available, itemId)} left · ${measure(required, itemId)} needed`)}</span>
      </div>
    ))}
  </div>;
}

function ManualMenu({ items, change }: { items: CartItem[]; change: (next: CartItem[]) => void }) {
  const { t, productLabels, price } = useShowcaseLanguage();
  function adjust(productId: string, quantity: number) {
    const other = items.filter(i => i.productId !== productId);
    change(quantity > 0 ? [...other, { productId, quantity }] : other);
  }

  return <div className={s.menu} tabIndex={0} aria-label={t("Menu kafe", "Café menu")}>
    {products.map(product => {
      const quantity = items.find(item => item.productId === product.id)?.quantity ?? 0;
      const name = productLabels[product.id];
      return <div key={product.id} className={s.line}>
        <Thumbnail id={product.id} />
        <div><strong>{name}</strong><small>{price(product.price)}</small></div>
        <div className={s.counter}>
          <button type="button" disabled={!quantity} onClick={() => adjust(product.id, quantity - 1)} aria-label={t("Kurangi ", "Remove ") + name}><Minus size={15} /></button>
          <span>{quantity}</span>
          <button type="button" disabled={quantity === VOICE_LIMITS.quantity} onClick={() => adjust(product.id, quantity + 1)} aria-label={t("Tambah ", "Add ") + name}><Plus size={15} /></button>
        </div>
      </div>;
    })}
  </div>;
}

function Receipt({ result, reset }: { result: ReturnType<typeof completeSale>; reset: () => void }) {
  const { t, ingredientLabels, measure, price } = useShowcaseLanguage();
  const restock = inventory.filter(item => result.state.stockMovements.some(move => move.itemId === item.id)
    && getStock(result.state, item.id) < item.reorderPoint);
  return <div className={s.grid}>
    <section className={s.card}>
      <h2><CheckCircle2 size={24} /> {t("Pesanan dikonfirmasi", "Order confirmed")}</h2>
      <Lines items={result.sale.items} />
      <div className={s.total}><span>{t("Total simulasi", "Simulated total")}</span><strong>{price(result.sale.total)}</strong></div>
      <p className={s.hint}>{t("Tidak ada pembayaran. Struk ini hanya berlaku dalam demo.", "No payment was taken. This receipt exists only in this demo.")}</p>
      <button className={s.primary} onClick={reset}><RotateCcw size={18} /> {t("Mulai lagi", "Start fresh")}</button>
    </section>
    <section className={s.card}>
      <h2><PackageCheck size={24} /> {t("Stok setelah pesanan", "Stock after the order")}</h2>
      <p className={s.hint}>{t("Stok bahan berkurang sesuai resep setiap menu dalam pesanan.", "Each recipe updates the ingredients used across the entire order.")}</p>
      <div className={s.ledger}>
        {result.state.stockMovements.map(({ itemId }) => (
          <div className={s.row} key={itemId}><strong>{ingredientLabels[itemId]}</strong>
            <span>{measure(getStock(cafe, itemId), itemId)} <ArrowRight size={16} /> <b>{measure(getStock(result.state, itemId), itemId)}</b></span>
          </div>
        ))}
      </div>
      {restock.length > 0 && <div className={s.restock}>
        <strong>{t("Tambahan untuk mencapai stok minimum", "Restock to the café’s minimum")}</strong>
        {restock.map(item => <div key={item.id} className={s.row}>
          <span>{ingredientLabels[item.id]}</span>
          <b>+{measure(item.reorderPoint - getStock(result.state, item.id), item.id)}</b>
        </div>)}
      </div>}
    </section>
  </div>;
}

export default function Showcase() {
  const { lang, t, productLabels, price } = useShowcaseLanguage();
  const examples = [
    { label: t("Bahasa Inggris", "English"), value: englishOrder },
    { label: t("Bahasa Indonesia", "Indonesian"), value: indonesianOrder },
    { label: t("Pilihan khusus", "With a preference"),
      value: t("Sembilan es kopi susu. Kopi hitam boleh, jangan teh.", "Nine iced milk coffees. Black coffee is fine, no tea.") },
    { label: t("Paling hemat", "Best price"),
      value: t("Sembilan es kopi susu. Preferensi: paling murah.", "Nine iced milk coffees. Preference: keep it as cheap as possible.") },
  ];
  // Only the untouched example follows the UI language. Never overwrite a customer's text.
  const [orderText, setText] = useState<string | null>(null);
  const text = orderText ?? t(indonesianOrder, englishOrder);
  const [manual, setManual] = useState(false);
  const [items, setItems] = useState<CartItem[]>([]);
  const [review, setReview] = useState<Review | null>(null);
  const [selected, setSelected] = useState("");
  const [receipt, setReceipt] = useState<ReturnType<typeof completeSale> | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<OrderError | null>(null);
  const [editing, setEditing] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const [requests] = useState(createRequestSlot);
  const summary = useRef<HTMLElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const workspace = useRef<HTMLDivElement>(null);

  useEffect(() => requests.cancel, [requests]);

  function invalidate() {
    requests.cancel();
    setBusy(false);
    setReview(null);
    setSelected("");
    setError(null);
    setEditing(false);
  }

  function reset() {
    invalidate();
    setManual(false);
    setText(null);
    setItems([]);
    setReceipt(null);
    workspace.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }

  const draft: ShowcaseOrder = manual
    ? { items, unresolved: [], source: "local", explanation: "", preferredId: null, excludedIds: [] }
    : parseShowcaseOrder(text);
  const isExample = draft.items.length === 1 && draft.items[0].productId === "kopi-susu" && draft.items[0].quantity === 9;
  let preview: Review | null = null;
  try { preview = review ?? prepare(draft); }
  catch { /* The full check below explains conflicting entries. */ }

  async function check(event: FormEvent) {
    event.preventDefault();
    invalidate();
    let order = draft;
    if (!manual) {
      const request = requests.begin();
      setBusy(true);
      try {
        order = await fetchAiJson<ShowcaseOrder>("/api/showcase/order", {
          method: "POST", body: JSON.stringify({ text }),
          headers: { "Content-Type": "application/json" },
        }, request.signal);
      } catch { /* Keep the local interpretation on network errors and timeouts. */ }
      if (!request.finish()) return;
      setBusy(false);
    }
    try {
      const data = prepare(order);
      if (!data) {
        setError(order.unresolved.length ? order.unresolved : "empty");
        return;
      }
      setReview(data);
      setSelected(data.analysis.alternatives[0]?.id ?? "");
      requestAnimationFrame(() => {
        summary.current?.focus({ preventScroll: true });
        summary.current?.scrollIntoView({ block: "nearest" });
      });
    } catch { setError("check"); }
  }

  const choice = review?.analysis.alternatives.find(option => option.id === selected);
  const cart = choice?.items ?? (review?.analysis.feasible ? review.order.items : null);

  function confirm() {
    if (!cart || !review || receipt) return;
    try {
      const checked = analyzeOrder(cafe, cart);
      if (!checked.feasible) throw new Error();
      setReceipt(completeSale(cafe, { items: cart, payment: "Tunai", cashReceived: checked.total }));
      workspace.current?.focus({ preventScroll: true });
      workspace.current?.scrollIntoView({ block: "nearest" });
    } catch {
      invalidate();
      setError("confirm");
    }
  }

  function edit() {
    invalidate();
    setEditing(true);
    if (manual) workspace.current?.scrollIntoView({ block: "start" });
    else input.current?.focus();
  }

  return <div lang={lang} className={s.page}>
    <header className={s.header}>
      <div className={s.wrap}>
        <div className={s.brand}><Image src="/icon.svg" alt="" width={34} height={34} />Laris<span>AI</span></div>
        <nav aria-label={t("Navigasi demo", "Demo navigation")}>
          <LanguageSwitch />
          <button className={s.help} aria-label={t("Cara kerja", "How it works")} onClick={() => dialog.current?.showModal()}>
            <CircleHelp size={17} /><span>{t("Cara kerja", "How it works")}</span>
          </button>
          <Link className={s.full} href="/demo" aria-label={t("Demo lengkap", "Full demo")}>
            <span>{t("Demo lengkap", "Full demo")}</span><ArrowUpRight size={17} />
          </Link>
        </nav>
      </div>
    </header>
    <main id="main-content" className={s.wrap}>
      <section className={s.hero}>
        <div>
          <p className={s.kicker}><MapPin size={15} /> Kopi Senja <i /> Bandung, Indonesia</p>
          {receipt ? <>
            <h1>{t("Pesanan masuk.", "Order in.")} <em>{t("Stok diperbarui.", "Stock updated.")}</em></h1>
            <p>{t("Cek sisa stok sebelum pelanggan berikutnya datang.", "Check what’s left before the next customer arrives.")}</p>
          </> : isExample ? <>
            <h1>{t("Sembilan kopi.", "Nine coffees.")} <em>{t("Susu untuk delapan.", "Milk for eight.")}</em></h1>
            <p>{t("Bantu kafe mencari pengganti agar pelanggan tetap mendapat sembilan minuman.", "Help a local café find a swap that keeps all nine drinks on the order.")}</p>
          </> : <>
            <h1>{t("Apa yang bisa", "What can")} <em>{t("kita buat?", "we make?")}</em></h1>
            <p>{t("Cocokkan pesanan dengan resep dan stok bahan di kafe.", "Check the order against the café’s recipes and available ingredients.")}</p>
          </>}
        </div>
        <Image src="/images/showcase-coffee.svg" className={s.art} width={475} height={232} alt="" priority />
      </section>

      <div ref={workspace} tabIndex={-1} className={s.workspace}>
        {receipt ? <Receipt result={receipt} reset={reset} /> : <div className={s.grid}>
          <form className={s.card} onSubmit={check}>
            <div className={s.row}>
              <h2>{t("Pesanan pelanggan", "Customer order")}</h2>
              <div className={s.tabs} role="group" aria-label={t("Cara memasukkan pesanan", "Order entry")}>
                {[t("Teks", "Text"), "Menu"].map((name, i) => <button type="button" key={name} aria-pressed={manual === !!i}
                  onClick={() => { if (manual !== !!i) { invalidate(); setManual(!!i); } }}>{name}</button>)}
              </div>
            </div>
            {manual ? <ManualMenu items={items} change={next => { invalidate(); setItems(next); }} /> : <>
              <label className={s.label} htmlFor="customer-order">{t("Ketik pesanan dalam bahasa Indonesia atau Inggris", "Type an order in English or Indonesian")}</label>
              <textarea id="customer-order" ref={input} value={text} maxLength={SHOWCASE_TEXT_LIMIT}
                placeholder={t("Dua matcha latte dan satu croissant", "Two matcha lattes and a croissant")} rows={3}
                onChange={e => { invalidate(); setText(e.target.value); }} />
              <div className={s.samples} role="group" aria-label={t("Coba contoh pesanan", "Try a sample")}>
                {examples.map(example => <button type="button" key={example.label} aria-pressed={text === example.value}
                  onClick={() => { invalidate(); setText(example.value); }}>{example.label}</button>)}
              </div>
            </>}
            {error && <p className={s.error} role="alert"><ErrorMessage error={error} /></p>}
            {editing && <p className={s.hint} role="status">{t("Pesanan masih sama. Ubah teks atau pilih langsung dari menu.", "Order unchanged. Edit the request or pick items from the menu.")}</p>}
            {review ? <div className={s.checked}>
              <CheckCircle2 size={18} />
              {manual ? t("Pesanan dari menu sudah diperiksa", "Menu order reviewed")
                : review.order.source === "local" ? t("Diperiksa dengan parser lokal", "Reviewed with the local parser")
                : t("Diperiksa dengan Gemini", "Reviewed with Gemini")}
              <button type="button" onClick={edit}>{t("Ubah pesanan", "Edit order")}</button>
            </div> : <button type="submit" className={s.primary} disabled={busy || (manual ? !items.length : !text.trim())}>
              {busy ? <><LoaderCircle className={s.spinner} size={19} /> {t("Memeriksa pesanan…", "Checking order…")}</> :
                <><Sparkles size={18} /> {t("Periksa pesanan", "Review order")} <ArrowRight size={18} /></>}
            </button>}
            <p className={s.privacy}>{manual
              ? t("Pesanan dari menu hanya tersimpan di browser ini.", "Menu orders stay in this browser.")
              : t("Gunakan data contoh saja. Teks pesanan bisa dikirim ke Gemini.", "Use sample data only. Order text may be sent to Gemini.")}</p>
          </form>

          <section className={s.card} ref={summary} tabIndex={-1} aria-label={t("Ringkasan pesanan", "Order summary")} aria-live="polite">
            <div className={s.row}>
              <h2>{!review ? t("Pratinjau pesanan", "Order preview") : choice ? t("Saran pengganti", "Suggested swap") : t("Rincian pesanan", "Order review")}</h2>
              <button className={s.reset} type="button" onClick={reset}><RotateCcw size={15} /> {t("Atur ulang", "Reset")}</button>
            </div>
            {!preview ? <div className={s.empty}><Coffee size={32} /><p>{manual
              ? t("Tambahkan pesanan dari menu kafe.", "Add items from the café menu.")
              : t("Ketik nama menu dan jumlah untuk melihat pratinjau pesanan.", "Enter quantities and menu items to preview your order.")}</p></div> : <>
              {!choice && <Lines items={preview.order.items} />}
              {!preview.analysis.feasible ? <Shortage data={preview} compact={!!choice} /> :
                <p className={s.ready}><CheckCircle2 size={17} /> {t("Semua bahan tersedia", "All ingredients available")}</p>}
              {review && choice && <>
                <div className={s.swap}>
                  <label htmlFor="swap">{t("Ganti", "Replace")} {choice.quantity} × {productLabels[choice.fromId]} {t("dengan", "with")}</label>
                  <select id="swap" aria-label={t("Pilih pengganti", "Choose a replacement")} value={choice.id} onChange={e => setSelected(e.target.value)}>
                    {review.analysis.alternatives.map(option =>
                      <option value={option.id} key={option.id}>{option.quantity} × {productLabels[option.toId]}{review.analysis.capacities.length > 1 ? t(" untuk ", " for ") + productLabels[option.fromId] : ""}</option>)}
                  </select>
                </div>
                {review.order.preferredId && choice.toId !== review.order.preferredId &&
                  <p className={s.hint}>{t(`Pelanggan meminta ${productLabels[review.order.preferredId]} sebagai pengganti. Tanyakan dulu apakah pilihan ini sesuai.`,
                    `This differs from the requested substitute, ${productLabels[review.order.preferredId]}. Ask the customer first.`)}</p>}
                {review.order.explanation && choice.id === review.order.swapId &&
                  <p className={s.hint}>{t(swapExplanation(review.order.reason, productLabels[choice.toId]), review.order.explanation)}</p>}
                {review.order.ranking === "price" && !review.order.swapId && choice === review.analysis.alternatives[0] &&
                  <p className={s.hint}>{t("Total ini paling murah di antara pilihan pengganti yang tersedia.", "This is the lowest total among the available swaps.")}</p>}
                <Lines items={choice.items} />
              </>}
              {review && !cart && <p className={s.error}>{t("Tidak ada pengganti yang cocok. Coba kurangi jumlah atau ubah pesanan bersama pelanggan.", "No available swap fits this order. Try fewer items or change the order with the customer.")}</p>}
              <div className={s.total}><span>{choice ? t("Total baru", "New total") : t("Total pesanan", "Order total")}</span>
                <strong>{choice && choice.total !== preview.analysis.total && <del>{price(preview.analysis.total)}</del>}{price(choice?.total ?? preview.analysis.total)}</strong>
              </div>
              {review && cart && <>
                {choice && <p className={s.hint}>{t("Konfirmasi hanya jika pelanggan menyetujui penggantinya.", "Confirm only if the customer agrees to the swap.")}</p>}
                <button className={s.primary} type="button" onClick={confirm}><Check size={19} />{choice ? t("Setujui & konfirmasi", "Approve swap & confirm") : t("Konfirmasi pesanan demo", "Confirm demo order")}</button>
              </>}
              {review && !review.analysis.feasible && <button className={s.decline} type="button" onClick={edit}>{choice ? t("Tolak pengganti", "Decline swap") : t("Ubah pesanan", "Change order")}</button>}
            </>}
          </section>
        </div>}
      </div>
      <footer>
        <span><Globe2 size={15} /> {t("Demo dwibahasa · Harga dalam rupiah", "Bilingual demo · Prices in Indonesian rupiah")}</span>
        <span>{t("Kafe fiktif · Pembayaran hanya simulasi", "Fictional café · No real payments")}</span>
      </footer>
    </main>

    <dialog ref={dialog} className={s.dialog} aria-labelledby="how-title">
      <div className={s.row}><h2 id="how-title">{t("Cara kerja", "How it works")}</h2><button aria-label={t("Tutup", "Close")} onClick={() => dialog.current?.close()}><X size={21} /></button></div>
      <h3>1. {t("Baca pesanan", "Read the order")}</h3>
      <p>{t("Coba pesan dalam bahasa Indonesia atau Inggris. Jika aktif, Gemini dapat membantu memahami pilihan pelanggan. Pesanan umum bisa dibaca di perangkat ini dan menu tetap bisa digunakan tanpa AI.",
        "Try English or Indonesian. When enabled, Gemini can help interpret preferences. A local parser understands common orders. The menu also works without AI.")}</p>
      <h3>2. {t("Periksa setiap resep", "Check every recipe")}</h3>
      <p>{t("Laris menjumlahkan kebutuhan bahan untuk semua minuman dan kue dalam pesanan. Harga dan stok kafe digunakan untuk memeriksa setiap pilihan pengganti.",
        "Laris adds up ingredients across all drinks and pastries. It uses café prices and stock counts to check each possible swap.")}</p>
      <h3>3. {t("Tanyakan kepada pelanggan", "Ask the customer")}</h3>
      <p>{t("Kamu yang memutuskan apakah akan menerima pengganti. Setelah konfirmasi, struk simulasi tersimpan sementara di browser. Pilih Mulai lagi untuk mengembalikan stok awal.",
        "You decide whether to accept a swap. Confirmation creates a simulated receipt in memory. Start fresh to restore the original stock.")}</p>
      <p className={s.hint}>{t("Demo individu ini dikembangkan dari fitur kasir Laris buatan Team Forecast untuk GTNIC. Pilih Demo lengkap untuk menjelajahi ruang kerja dalam kedua bahasa.",
        "This solo showcase builds on Team Forecast’s original Laris checkout for GTNIC. Open Full demo to explore the workspace in either language.")}</p>
    </dialog>
  </div>;
}
