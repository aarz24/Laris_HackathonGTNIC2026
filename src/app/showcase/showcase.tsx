"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowRight, ArrowUpRight, Check, CheckCircle2, CircleHelp, Coffee, Globe2, Leaf,
  LoaderCircle, MapPin, Milk, Minus, PackageCheck, Plus, RotateCcw, Sparkles, X,
} from "lucide-react";
import { completeSale, getStock, inventory, products, type CartItem } from "@/lib/laris-data";
import { createRequestSlot, fetchAiJson } from "@/lib/ai-request";
import { analyzeOrder, type RecoveryAnalysis } from "@/lib/order-recovery";
import { createShowcaseState, ingredientLabels, productLabels } from "@/lib/showcase-data";
import { parseShowcaseOrder, rankSwaps, SHOWCASE_TEXT_LIMIT, type ShowcaseOrder } from "@/lib/showcase-order";
import s from "./showcase.module.css";

const cafe = createShowcaseState();
const examples = [
  { label: "English", value: "Nine iced milk coffees" },
  { label: "Indonesian", value: "Sembilan es kopi susu" },
  { label: "With a preference", value: "Nine iced milk coffees. Black coffee is fine, no tea." },
  { label: "Best price", value: "Nine iced milk coffees. Preference: keep it as cheap as possible." },
];
const menu = new Map(products.map(p => [p.id, p]));
const number = (n: number) => n.toLocaleString("en-US");
const price = (n: number) => "Rp" + number(n);
const measure = (n: number, id: string) => {
  const unit = inventory.find(item => item.id === id)?.unit;
  return number(n) + (unit === "ml" ? " ml" : unit === "g" ? " g" : "");
};

type Review = {
  order: ShowcaseOrder;
  analysis: RecoveryAnalysis;
  source: string;
};

function prepare(order: ShowcaseOrder, manual = false): Review | null {
  if (!order.items.length || order.unresolved.length) return null;
  const analysis = analyzeOrder(cafe, order.items);
  analysis.alternatives = rankSwaps(order, analysis.alternatives);
  return { order, analysis, source: manual ? "Manual entry" : order.source === "gemini" ? "Gemini" : "Local parser" };
}

function Thumbnail({ id }: { id: string }) {
  // Three items in the original catalog share a placeholder photo.
  if (["chocolate", "cappuccino", "tea"].includes(id)) {
    return <span className={s.placeholder}>{id === "tea" ? <Leaf size={22} /> : <Coffee size={22} />}</span>;
  }
  return <Image className={s.photo} src={menu.get(id)!.image} alt="" width={64} height={64} unoptimized />;
}

function Lines({ items }: { items: CartItem[] }) {
  return <div className={s.lines}>{items.map((item, i) => (
    <div className={s.line} key={i}>
      <Thumbnail id={item.productId} />
      <div><strong>{item.quantity} × {productLabels[item.productId]}</strong>
        {item.note && <small>{item.note}</small>}
      </div>
      <span>{price(item.quantity * menu.get(item.productId)!.price)}</span>
    </div>
  ))}</div>;
}

function Shortage({ data, compact = false }: { data: Review; compact?: boolean }) {
  const { analysis, order } = data;
  const count = order.items.length === 1 ? order.items[0].quantity : 0;
  const capacity = analysis.capacities[0].maxQuantity;
  const illustrate = count > 0 && count <= 12 && menu.get(order.items[0].productId)?.category !== "Pastry";
  return <div className={s.shortage}>
    <div className={s.shortHeading}>
      <span>{count ? number(capacity) + " of " + number(count) + " available" : "Short on ingredients"}</span>
      {analysis.shortages.length === 1 && <strong>{measure(analysis.shortages[0].required - analysis.shortages[0].available, analysis.shortages[0].itemId)} short</strong>}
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
        <span>{measure(available, itemId)} left · {measure(required, itemId)} needed</span>
      </div>
    ))}
  </div>;
}

function ManualMenu({ items, change }: { items: CartItem[]; change: (next: CartItem[]) => void }) {
  function adjust(productId: string, quantity: number) {
    const other = items.filter(i => i.productId !== productId);
    change(quantity > 0 ? [...other, { productId, quantity }] : other);
  }

  return <div className={s.menu} tabIndex={0} aria-label="Café menu">
    {products.map(product => {
      const quantity = items.find(item => item.productId === product.id)?.quantity ?? 0;
      const name = productLabels[product.id];
      return <div key={product.id} className={s.line}>
        <Thumbnail id={product.id} />
        <div><strong>{name}</strong><small>{price(product.price)}</small></div>
        <div className={s.counter}>
          <button type="button" disabled={!quantity} onClick={() => adjust(product.id, quantity - 1)} aria-label={"Remove " + name}><Minus size={15} /></button>
          <span>{quantity}</span>
          <button type="button" disabled={quantity === 999} onClick={() => adjust(product.id, quantity + 1)} aria-label={"Add " + name}><Plus size={15} /></button>
        </div>
      </div>;
    })}
  </div>;
}

function Receipt({ result, reset }: { result: ReturnType<typeof completeSale>; reset: () => void }) {
  const restock = inventory.filter(item => result.state.stockMovements.some(move => move.itemId === item.id)
    && getStock(result.state, item.id) < item.reorderPoint);
  return <div className={s.grid}>
    <section className={s.card}>
      <h2><CheckCircle2 size={24} /> Order confirmed</h2>
      <Lines items={result.sale.items} />
      <div className={s.total}><span>Simulated total</span><strong>{price(result.sale.total)}</strong></div>
      <p className={s.hint}>No payment was taken. This receipt exists only in this demo.</p>
      <button className={s.primary} onClick={reset}><RotateCcw size={18} /> Start fresh</button>
    </section>
    <section className={s.card}>
      <h2><PackageCheck size={24} /> Stock after the order</h2>
      <p className={s.hint}>Each recipe updates the ingredients used across the entire order.</p>
      <div className={s.ledger}>
        {result.state.stockMovements.map(({ itemId }) => (
          <div className={s.row} key={itemId}><strong>{ingredientLabels[itemId]}</strong>
            <span>{measure(getStock(cafe, itemId), itemId)} <ArrowRight size={16} /> <b>{measure(getStock(result.state, itemId), itemId)}</b></span>
          </div>
        ))}
      </div>
      {restock.length > 0 && <div className={s.restock}>
        <strong>Restock to the café’s minimum</strong>
        {restock.map(item => <div key={item.id} className={s.row}>
          <span>{ingredientLabels[item.id]}</span>
          <b>+{measure(item.reorderPoint - getStock(result.state, item.id), item.id)}</b>
        </div>)}
      </div>}
    </section>
  </div>;
}

export default function Showcase() {
  const [text, setText] = useState(examples[0].value);
  const [manual, setManual] = useState(false);
  const [items, setItems] = useState<CartItem[]>([]);
  const [review, setReview] = useState<Review | null>(null);
  const [selected, setSelected] = useState("");
  const [receipt, setReceipt] = useState<ReturnType<typeof completeSale> | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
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
    setError("");
    setMessage("");
  }

  function reset() {
    invalidate();
    setManual(false);
    setText(examples[0].value);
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
  try { preview = review ?? prepare(draft, manual); }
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
      const data = prepare(order, manual);
      if (!data) {
        setError(order.unresolved.length
          ? "Please check “" + order.unresolved.join(", ") + "”. Use menu names and whole quantities, or choose from the menu."
          : "Choose at least one item.");
        return;
      }
      setReview(data);
      setSelected(data.analysis.alternatives[0]?.id ?? "");
      requestAnimationFrame(() => {
        summary.current?.focus({ preventScroll: true });
        summary.current?.scrollIntoView({ block: "nearest" });
      });
    } catch { setError("Check quantities and conflicting notes, or select items from the menu."); }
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
      setError("This order could not be confirmed. Please review the items again.");
    }
  }

  function edit() {
    invalidate();
    setMessage("Order unchanged. Edit the request or pick items from the menu.");
    if (manual) workspace.current?.scrollIntoView({ block: "start" });
    else input.current?.focus();
  }

  return <div lang="en" className={s.page}>
    <header className={s.header}>
      <div className={s.wrap}>
        <div className={s.brand}><Image src="/icon.svg" alt="" width={34} height={34} />Laris<span>AI</span></div>
        <nav>
          <button className={s.help} onClick={() => dialog.current?.showModal()}><CircleHelp size={17} /> How it works</button>
          <Link className={s.full} href="/demo">Full demo <ArrowUpRight size={17} /></Link>
        </nav>
      </div>
    </header>
    <main id="main-content" className={s.wrap}>
      <section className={s.hero}>
        <div>
          <p className={s.kicker}><MapPin size={15} /> Kopi Senja <i /> Bandung, Indonesia</p>
          {receipt ? <>
            <h1>Order in. <em>Stock updated.</em></h1>
            <p>Check what’s left before the next customer arrives.</p>
          </> : isExample ? <>
            <h1>Nine coffees. <em>Milk for eight.</em></h1>
            <p>Help a local café find a swap that keeps all nine drinks on the order.</p>
          </> : <>
            <h1>What can <em>we make?</em></h1>
            <p>Check the order against the café’s recipes and available ingredients.</p>
          </>}
        </div>
        <Image src="/images/showcase-coffee.svg" className={s.art} width={475} height={232} alt="" priority />
      </section>

      <div ref={workspace} tabIndex={-1} className={s.workspace}>
        {receipt ? <Receipt result={receipt} reset={reset} /> : <div className={s.grid}>
          <form className={s.card} onSubmit={check}>
            <div className={s.row}>
              <h2>Customer order</h2>
              <div className={s.tabs} role="group" aria-label="Order entry">
                {["Text", "Menu"].map((name, i) => <button type="button" key={name} aria-pressed={manual === !!i}
                  onClick={() => { if (manual !== !!i) { invalidate(); setManual(!!i); } }}>{name}</button>)}
              </div>
            </div>
            {manual ? <ManualMenu items={items} change={next => { invalidate(); setItems(next); }} /> : <>
              <label className={s.label} htmlFor="customer-order">Type an order in English or Indonesian</label>
              <textarea id="customer-order" ref={input} value={text} maxLength={SHOWCASE_TEXT_LIMIT}
                placeholder="Two matcha lattes and a croissant" rows={3}
                onChange={e => { invalidate(); setText(e.target.value); }} />
              <div className={s.samples} role="group" aria-label="Try a sample">
                {examples.map(example => <button type="button" key={example.label} aria-pressed={text === example.value}
                  onClick={() => { invalidate(); setText(example.value); }}>{example.label}</button>)}
              </div>
            </>}
            {error && <p className={s.error} role="alert">{error}</p>}
            {message && <p className={s.hint} role="status">{message}</p>}
            {review ? <div className={s.checked}>
              <CheckCircle2 size={18} /> {manual ? "Menu order reviewed" : review.source === "Local parser" ? "Reviewed with the local parser" : "Reviewed with Gemini"}
              <button type="button" onClick={edit}>Edit order</button>
            </div> : <button type="submit" className={s.primary} disabled={busy || (manual ? !items.length : !text.trim())}>
              {busy ? <><LoaderCircle className={s.spinner} size={19} /> Checking order…</> :
                <><Sparkles size={18} /> Review order <ArrowRight size={18} /></>}
            </button>}
            <p className={s.privacy}>{manual ? "Menu orders stay in this browser." : "Use sample data only. Order text may be sent to Gemini."}</p>
          </form>

          <section className={s.card} ref={summary} tabIndex={-1} aria-label="Order summary" aria-live="polite">
            <div className={s.row}>
              <h2>{!review ? "Order preview" : choice ? "Suggested swap" : "Order review"}</h2>
              <button className={s.reset} type="button" onClick={reset}><RotateCcw size={15} /> Reset</button>
            </div>
            {!preview ? <div className={s.empty}><Coffee size={32} /><p>{manual ? "Add items from the café menu." : "Enter quantities and menu items to preview your order."}</p></div> : <>
              {!choice && <Lines items={preview.order.items} />}
              {!preview.analysis.feasible ? <Shortage data={preview} compact={!!choice} /> :
                <p className={s.ready}><CheckCircle2 size={17} /> All ingredients available</p>}
              {review && choice && <>
                <div className={s.swap}>
                  <label htmlFor="swap">Replace {choice.quantity} × {productLabels[choice.fromId]} with</label>
                  <select id="swap" aria-label="Choose a replacement" value={choice.id} onChange={e => setSelected(e.target.value)}>
                    {review.analysis.alternatives.map(option =>
                      <option value={option.id} key={option.id}>{option.quantity} × {productLabels[option.toId]}{review.analysis.capacities.length > 1 ? " for " + productLabels[option.fromId] : ""}</option>)}
                  </select>
                </div>
                {review.order.preferredId && choice.toId !== review.order.preferredId &&
                  <p className={s.hint}>This differs from the requested substitute, {productLabels[review.order.preferredId]}. Ask the customer first.</p>}
                {review.order.explanation && choice.id === review.order.swapId && <p className={s.hint}>{review.order.explanation}</p>}
                {review.order.ranking === "price" && !review.order.swapId && choice === review.analysis.alternatives[0] &&
                  <p className={s.hint}>This is the lowest total among the available swaps.</p>}
                <Lines items={choice.items} />
              </>}
              {review && !cart && <p className={s.error}>No available swap fits this order. Try fewer items or change the order with the customer.</p>}
              <div className={s.total}><span>{choice ? "New total" : "Order total"}</span>
                <strong>{choice && choice.total !== preview.analysis.total && <del>{price(preview.analysis.total)}</del>}{price(choice?.total ?? preview.analysis.total)}</strong>
              </div>
              {review && cart && <>
                {choice && <p className={s.hint}>Confirm only if the customer agrees to the swap.</p>}
                <button className={s.primary} type="button" onClick={confirm}><Check size={19} />{choice ? "Approve swap & confirm" : "Confirm demo order"}</button>
              </>}
              {review && !review.analysis.feasible && <button className={s.decline} type="button" onClick={edit}>{choice ? "Decline swap" : "Change order"}</button>}
            </>}
          </section>
        </div>}
      </div>
      <footer>
        <span><Globe2 size={15} /> English demo · Prices in Indonesian rupiah</span>
        <span>Fictional café · No real payments</span>
      </footer>
    </main>

    <dialog ref={dialog} className={s.dialog} aria-labelledby="how-title">
      <div className={s.row}><h2 id="how-title">How it works</h2><button aria-label="Close" onClick={() => dialog.current?.close()}><X size={21} /></button></div>
      <h3>1. Read the order</h3>
      <p>Try English or Indonesian. When enabled, Gemini can help interpret preferences. A local parser understands common orders. The menu also works without AI.</p>
      <h3>2. Check every recipe</h3>
      <p>Laris adds up ingredients across all drinks and pastries. It uses café prices and stock counts to check each possible swap.</p>
      <h3>3. Ask the customer</h3>
      <p>You decide whether to accept a swap. Confirmation creates a simulated receipt in memory. Start fresh to restore the original stock.</p>
      <p className={s.hint}>This solo showcase builds on Team Forecast’s original Laris checkout for GTNIC. The full demo opens the Indonesian workspace.</p>
    </dialog>
  </div>;
}
