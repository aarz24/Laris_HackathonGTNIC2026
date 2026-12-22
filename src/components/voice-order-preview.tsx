"use client";

import { Banknote, Check, CheckCheck, CircleAlert, Grid2X2, Landmark, RotateCcw, Sparkles, Trash2 } from "lucide-react";
import { displayName, formatMoney, type Language } from "@/lib/language";
import type { CartItem, Product } from "@/lib/laris-data";
import { acceptVoiceSuggestions } from "@/lib/voice-order";
import type {
  VoiceCandidate,
  VoiceDraftProblem,
  VoiceDraftRow,
  VoiceDraftValidation,
  VoiceOrderDraft,
  VoiceOrderLine,
  VoiceOrderReview,
  VoicePaymentMethod,
  VoicePaymentReview,
} from "@/lib/voice-order";
import { useLanguage } from "./language";
import styles from "./voice-order-preview.module.css";

interface VoiceOrderPreviewProps {
  review: VoiceOrderReview;
  draft: VoiceOrderDraft;
  products: readonly Product[];
  isDemo?: boolean;
  existingCart: readonly CartItem[];
  draftValidation: VoiceDraftValidation;
  mergeValidation: VoiceDraftValidation;
  unavailableProductIds: ReadonlySet<string>;
  confirmDisabled: boolean;
  disabledReason: string;
  onDraftChange: (draft: VoiceOrderDraft) => void;
  onApplyProductNote: (productId: string, note: string) => void;
  onConfirm: () => void;
}

type Copy = Record<Language, string>;

const statusCopy: Record<VoiceOrderLine["status"], Copy> = {
  exact: { id: "Cocok persis", en: "Exact match" },
  suggested: { id: "Saran terdekat", en: "Closest match" },
  ambiguous: { id: "Beberapa menu mirip", en: "Several possible matches" },
  unknown: { id: "Belum dikenali", en: "Unrecognized" },
  invalid: { id: "Perlu diperbaiki", en: "Needs correction" },
};

const issueCopy: Record<NonNullable<VoiceOrderLine["issue"]>, Copy> = {
  quantity: { id: "Jumlah yang terdengar belum valid.", en: "The quantity is invalid." },
  boundary: { id: "Batas antar-menu belum jelas.", en: "It’s unclear where one item ends and the next begins." },
  modifier: { id: "Catatan menu belum dapat dipastikan.", en: "Check the note for this item." },
  unavailable: { id: "Menu ini sedang tidak tersedia.", en: "This item is unavailable." },
  unmatched: { id: "Ucapan ini belum cocok dengan katalog.", en: "No catalog item matches this phrase." },
};

const problemCopy: Record<VoiceDraftProblem["code"], Copy> = {
  "row-id": { id: "Bukti pesanan berubah. Baca ulang pesanan sebelum melanjutkan.", en: "The order changed. Process it again before continuing." },
  unresolved: { id: "Masih ada baris yang belum dikonfirmasi.", en: "Some items still need confirmation." },
  quantity: { id: "Jumlah harus berupa angka bulat dari 1 sampai 999.", en: "Enter a whole number from 1 to 999." },
  unavailable: { id: "Menu yang dipilih sudah tidak aktif atau tidak tersedia.", en: "The selected item is inactive or unavailable." },
  note: { id: "Catatan menu maksimal 200 karakter.", en: "Item notes can be up to 200 characters long." },
  "note-conflict": { id: "Menu yang sama memiliki catatan berbeda.", en: "The same item has different notes." },
  aggregate: { id: "Jumlah gabungan menu yang sama melebihi 999.", en: "The combined quantity for this item exceeds 999." },
  payment: { id: "Pilih metode pembayaran terlebih dahulu.", en: "Choose a payment method first." },
  empty: { id: "Sisakan setidaknya satu menu untuk dimasukkan.", en: "Keep at least one item to add to the cart." },
};

const paymentStateCopy: Record<VoicePaymentReview["status"], Copy> = {
  unspecified: { id: "Metode tidak disebutkan · Tunai dipakai sebagai default", en: "No method specified · Cash selected by default" },
  explicit: { id: "Metode terdengar jelas", en: "Payment method recognized" },
  conflicting: { id: "Metode pembayaran saling bertentangan", en: "Conflicting payment methods" },
  unclear: { id: "Metode pembayaran belum jelas", en: "Payment method unclear" },
};

const paymentMethods: readonly VoicePaymentMethod[] = ["Tunai", "QRIS", "Transfer"];

function paymentIcon(method: VoicePaymentMethod) {
  if (method === "Tunai") return <Banknote size={18}/>;
  if (method === "QRIS") return <Grid2X2 size={18}/>;
  return <Landmark size={18}/>;
}

function validationIssues(validation: VoiceDraftValidation): VoiceDraftProblem[] {
  return validation.ok ? [] : validation.issues;
}

export function VoiceOrderPreview({
  review,
  draft,
  products,
  isDemo = false,
  existingCart,
  draftValidation,
  mergeValidation,
  unavailableProductIds,
  confirmDisabled,
  disabledReason,
  onDraftChange,
  onApplyProductNote,
  onConfirm,
}: VoiceOrderPreviewProps) {
  const { lang, t } = useLanguage();
  const itemName = (name: string) => isDemo ? displayName(name, lang) : name;
  const productName = (productId: string | null | undefined) => {
    if (!productId) return t("Belum dipilih", "No item selected");
    const product = products.find(product => product.id === productId);
    return product ? itemName(product.name) : productId;
  };
  const candidateCaption = (candidate: VoiceCandidate) => {
    if (candidate.method === "ai") return t("Usulan AI · wajib dikonfirmasi", "AI suggestion · Confirm to use");
    if (candidate.method === "phonetic") return t("Bunyi paling dekat", "Closest sound match");
    return `${Math.round(candidate.score * 100)}% ${t("mirip", "match")}`;
  };
  const activeProducts = products.filter(product => product.active !== false);
  const mergeIssues = validationIssues(mergeValidation);
  const draftIssues = validationIssues(draftValidation);
  const updateRow = (id: string, patch: Partial<VoiceDraftRow>) => {
    onDraftChange({ ...draft, rows: draft.rows.map(row => row.id === id ? { ...row, ...patch } : row) });
  };
  const acceptProduct = (row: VoiceDraftRow, productId: string) => {
    updateRow(row.id, { productId, accepted: true });
  };
  const updatePayment = (method: VoicePaymentMethod) => {
    onDraftChange({ ...draft, payment: method, paymentAccepted: true });
  };

  return <section className={styles.preview} aria-labelledby="voice-review-title">
    <div className={styles.intro}>
      <div>
        <span className={styles.eyebrow}>{t("TINJAUAN PESANAN", "ORDER REVIEW")}</span>
        <h3 id="voice-review-title">{t("Pastikan tiap ucapan sudah tepat.", "Check each part of the order.")}</h3>
        <p>{t("Menu, jumlah, dan catatan sudah diisi. Periksa hasilnya dan perbaiki bagian yang belum jelas.", "Review the items, quantities and notes. You can correct anything we missed.")}</p>
      </div>
      <span className={styles.counter}>{review.lines.length} {t("frasa", review.lines.length === 1 ? "phrase" : "phrases")}</span>
    </div>

    {draft.rows.some(row => !row.removed && !row.accepted && review.lines.some(line => line.id === row.id && line.status === "suggested" && !line.issue)) && <button type="button" className="button secondary full-width" onClick={() => onDraftChange(acceptVoiceSuggestions(review, draft))}><CheckCheck size={17}/>{t("Terima saran yang jelas", "Accept clear suggestions")}</button>}

    <div className={styles.timeline}>
      {review.lines.map((line, index) => {
        const row = draft.rows.find(item => item.id === line.id);
        if (!row) return <article className={`${styles.row} ${styles.problemRow}`} key={line.id}>
          <span className={styles.step}>{index + 1}</span>
          <div><q>{line.raw}</q><p role="alert">{t("Baris tidak dapat diedit. Baca ulang pesanan.", "You can’t edit this line. Process the order again.")}</p></div>
        </article>;
        const selected = products.find(product => product.id === row.productId);
        const inactiveSelection = Boolean(row.productId) && !activeProducts.some(product => product.id === row.productId);
        const stockUnavailable = !!row.productId && unavailableProductIds.has(row.productId);
        const rowIssues = draftIssues.filter(issue => issue.rowId === row.id);
        const hasSuggestedSelection = line.status === "suggested" && line.candidates[0]?.productId === row.productId;
        const quantityValid = Number.isInteger(row.quantity) && (row.quantity ?? 0) >= 1 && (row.quantity ?? 0) <= 999;

        if (row.removed) return <article className={`${styles.row} ${styles.removedRow}`} key={line.id}>
          <span className={styles.step}>{index + 1}</span>
          <div className={styles.removedCopy}>
            <div><span className={styles.status}>{t("Dihapus dari pesanan", "Removed from order")}</span><q>{line.raw}</q></div>
            <button type="button" className="button secondary small" onClick={() => updateRow(row.id, { removed: false })}><RotateCcw size={14}/>{t("Pulihkan baris", "Restore line")}</button>
          </div>
        </article>;

        return <article className={`${styles.row} ${row.accepted ? styles.acceptedRow : styles.unresolvedRow}`} key={line.id}>
          <span className={styles.step}>{index + 1}</span>
          <div className={styles.rowBody}>
            <div className={styles.evidence}>
              <div>
                <span className={`${styles.status} ${line.status === "exact" ? styles.exact : ""}`}>{statusCopy[line.status][lang]}</span>
                <q>{line.raw}</q>
              </div>
              {row.accepted ? <span className={styles.accepted}><Check size={13}/>{t("Diterima", "Accepted")}</span> : <span className={styles.needsAction}><CircleAlert size={13}/>{t("Butuh tindakan", "Needs review")}</span>}
            </div>

            {line.issue && <p className={styles.explanation}><CircleAlert size={14}/>{issueCopy[line.issue][lang]}</p>}

            {line.candidates.length > 0 && <div className={styles.candidates} aria-label={`${t("Pilihan untuk", "Choices for")} ${line.raw}`}>
              {line.candidates.map(candidate => {
                const unavailable = unavailableProductIds.has(candidate.productId) || products.find(product => product.id === candidate.productId)?.active === false;
                return <button
                  type="button"
                  key={candidate.productId}
                  aria-pressed={row.accepted && row.productId === candidate.productId}
                  disabled={unavailable}
                  onClick={() => acceptProduct(row, candidate.productId)}
                >
                  <span><strong>{productName(candidate.productId)}</strong><small>{candidateCaption(candidate)}{unavailable ? t(" · stok tidak cukup", " · insufficient stock") : ""}</small></span>
                  {row.accepted && row.productId === candidate.productId && <Check size={15}/>} 
                </button>;
              })}
              {hasSuggestedSelection && !row.accepted && <button type="button" className={styles.suggestionAction} disabled={stockUnavailable} onClick={() => acceptProduct(row, row.productId!)}><Sparkles size={14}/>{t("Gunakan saran", "Use suggestion")}</button>}
            </div>}

            <div className={styles.editorGrid}>
              <label className={styles.menuField}>
                <span>{t("Menu katalog", "Catalog item")}</span>
                <select
                  value={row.productId ?? ""}
                  onChange={event => updateRow(row.id, { productId: event.target.value || null, accepted: false })}
                >
                  <option value="">{t("Pilih dari katalog...", "Choose from catalog…")}</option>
                  {inactiveSelection && <option value={row.productId!} disabled>{productName(row.productId)} · {t("tidak tersedia", "unavailable")}</option>}
                  {activeProducts.map(product => <option key={product.id} value={product.id} disabled={unavailableProductIds.has(product.id)}>{itemName(product.name)}{unavailableProductIds.has(product.id) ? t(" · stok tidak cukup", " · insufficient stock") : ""}</option>)}
                </select>
              </label>
              <button type="button" className="button secondary small" disabled={!row.productId || stockUnavailable || inactiveSelection} onClick={() => acceptProduct(row, row.productId!)}><Check size={14}/>{t("Pilih menu", "Select item")}</button>
              <label>
                <span>{t("Jumlah", "Quantity")}</span>
                <input type="number" inputMode="numeric" min="1" max="999" step="1" value={row.quantity ?? ""} onChange={event => updateRow(row.id, { quantity: event.target.value === "" ? null : Number(event.target.value) })}/>
              </label>
              <label className={styles.noteField}>
                <span>{t("Catatan", "Note")}</span>
                <input maxLength={200} value={row.note} placeholder={t("Opsional, mis. tanpa es", "Optional, e.g. no ice")} onChange={event => updateRow(row.id, { note: event.target.value })}/>
              </label>
            </div>

            <div className={styles.rowFooter}>
              <span>{selected ? <><strong>{formatMoney(selected.price, lang)}</strong> / {t("menu", "item")}{quantityValid ? ` · ${formatMoney(selected.price * row.quantity!, lang)}` : ""}</> : t("Harga tampil setelah menu dipilih", "Select an item to see the price")}</span>
              <button type="button" className={styles.removeButton} onClick={() => updateRow(row.id, { removed: true })}><Trash2 size={14}/>{t("Hapus baris", "Remove line")}</button>
            </div>

            {(stockUnavailable || rowIssues.length > 0) && <div className={styles.rowAlert} role="alert">
              <CircleAlert size={15}/>
              <span>{stockUnavailable ? t("Stok bahan untuk jumlah ini belum cukup.", "There aren’t enough ingredients for this quantity.") : problemCopy[rowIssues[0].code][lang]}</span>
            </div>}
          </div>
        </article>;
      })}
    </div>

    <fieldset className={`${styles.payment} ${draft.paymentAccepted ? styles.paymentAccepted : styles.paymentUnresolved}`}>
      <legend>{t("Metode pembayaran", "Payment method")}</legend>
      <div className={styles.paymentHeading}>
        <div>
          <strong>{paymentStateCopy[review.payment.status][lang]}</strong>
          {review.payment.raw.length > 0 ? <p>{t("Ucapan", "You said")} “{review.payment.raw.join(" · ")}”</p> : <p>{t("Tidak ada metode pembayaran dalam ucapan.", "No payment method was mentioned.")}</p>}
        </div>
        {draft.paymentAccepted && <span><Check size={13}/>{t("Diterima", "Accepted")}</span>}
      </div>
      <div className={styles.paymentOptions}>
        {paymentMethods.map(method => <button
          type="button"
          key={method}
          aria-pressed={draft.paymentAccepted && draft.payment === method}
          className={review.payment.suggestedMethods?.includes(method) && !draft.paymentAccepted ? styles.paymentSuggestion : ""}
          onClick={() => updatePayment(method)}
        >
          {paymentIcon(method)}<span>{method === "Tunai" ? t("Tunai", "Cash") : method}{review.payment.suggestedMethods?.includes(method) && !draft.paymentAccepted && <small>{t("Saran dari ucapan", "Suggested from speech")}</small>}</span>{draft.paymentAccepted && draft.payment === method && <Check size={14}/>}
        </button>)}
      </div>
    </fieldset>

    {mergeIssues.filter(issue => issue.code === "note-conflict").map((issue, index) => <div className={styles.conflict} key={`${issue.productId}-${index}`}>
      <CircleAlert size={17}/>
      <div>
        <strong>{t(`Catatan ${productName(issue.productId)} berbeda.`, `The notes for ${productName(issue.productId)} differ.`)}</strong>
        <p>{existingCart.some(item => item.productId === issue.productId)
          ? t("Samakan catatan sebelum menggabungkan dengan keranjang.", "Match the note in the cart before combining these items.")
          : t("Samakan catatan sebelum menggabungkan dengan baris lain.", "Match the note on the other line before combining these items.")} {t("Catatan yang sudah ada", "Existing note")} “{issue.existingNote || t("tanpa catatan", "no note")}”.</p>
        {issue.productId && <button type="button" onClick={() => onApplyProductNote(issue.productId!, issue.existingNote ?? "")}>{t("Gunakan catatan yang sudah ada", "Use existing note")}</button>}
      </div>
    </div>)}

    <div className={styles.confirmArea}>
      {confirmDisabled && <p className={styles.blocker} role="status"><CircleAlert size={15}/>{disabledReason || problemCopy[mergeIssues[0]?.code ?? "unresolved"][lang]}</p>}
      <button type="button" className="button primary full-width" disabled={confirmDisabled} onClick={onConfirm}><Check size={17}/>{t("Konfirmasi ke keranjang", "Confirm and add to cart")}</button>
      <small>{t("Harga, katalog, stok, izin, jumlah, catatan, dan pembayaran diperiksa lagi saat dikonfirmasi.", "When you confirm, Laris checks prices, catalog items, stock, permissions, quantities, notes and payment details again.")}</small>
    </div>
  </section>;
}
