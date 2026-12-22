import { getStock, getSalesFinancials, getProductSales, type BusinessState } from "./laris-data.ts";
import { formatMoney, localeFor, type Language } from "./language.ts";
import { parseVoiceOrder } from "./voice-order.ts";

export type AiFallbackReason = "timeout" | "provider-error" | "unavailable";
export const AI_RULES_SCOPE = "Cakupan: seluruh transaksi tercatat, bukan khusus hari ini. Stok memakai kondisi saat ini.";

export function localAnswer(question: string, state: BusinessState, lang: Language = "id"): string {
  const scope = lang === "en"
    ? "This summary covers all recorded sales, including previous days. Stock levels are current."
    : AI_RULES_SCOPE;
  return `${scope} ${answerFromRecords(question, state, lang)}`;
}

function answerFromRecords(question: string, state: BusinessState, lang: Language): string {
  const q = question.toLowerCase();
  const ingredients = state.inventory ?? [];
  const english = lang === "en";
  const currency = (amount: number) => formatMoney(amount, lang);

  if (/terlaris|paling laris|favou?rit|menu.*(?:paling|terbanyak)|produk.*(?:paling|terbanyak)|popular|(?:best|top)[ -]?sell|top (?:item|product|menu)|sold (?:the )?(?:most|best)|sells (?:the )?(?:most|best)/.test(q)) {
    const ranking = getProductSales(state.sales, state.products ?? []);
    if (!ranking.length) return english
      ? "There are no sales to compare yet. Record your first sale to see which products sell best."
      : "Belum ada penjualan yang bisa dibandingkan. Catat transaksi pertama untuk melihat produk terlaris.";
    const [first, second] = ranking;
    if (english) return `${first.name} leads with ${first.count} sold.${second ? ` Next is ${second.name} with ${second.count} sold.` : ""} Check the sales report for your chosen period before planning a promotion.`;
    return `${first.name} adalah produk terlaris dengan ${first.count} item terjual.${second ? ` Berikutnya ${second.name} dengan ${second.count} item.` : ""} Gunakan laporan penjualan untuk memilih periode sebelum mengambil keputusan promo.`;
  }

  if (/stok|bahan|habis|menipis|belanja|stock|inventory|ingredient|running (?:low|out)|reorder|\bbuy\b/.test(q)) {
    if (!ingredients.length) return english
      ? "There are no ingredients in this workspace yet. Add ingredients and set their minimum stock levels to get restocking suggestions."
      : "Belum ada bahan baku di workspace. Tambahkan bahan dan batas minimum stok agar rekomendasi belanja bisa dihitung.";
    const lowStock = ingredients.filter((item) => getStock(state, item.id) <= item.reorderPoint);
    if (!lowStock.length) return english
      ? "Every ingredient is above its minimum stock level. Nothing needs restocking yet."
      : `Semua ${ingredients.length} bahan masih di atas batas minimum. Belum ada yang perlu dibeli berdasarkan aturan stok saat ini.`;
    const levels = lowStock.map((item) => {
      const stock = `${getStock(state, item.id).toLocaleString(localeFor(lang))} ${item.unit}`;
      return english ? `${item.name} (${stock} left)` : `${item.name} tersisa ${stock}`;
    }).join(", ");
    if (english) return `${lowStock.length} ${lowStock.length === 1 ? "ingredient is" : "ingredients are"} at or below the minimum stock level. Restock ${levels} first.`;
    return `Ada ${lowStock.length} bahan yang perlu diperhatikan: ${levels}. Prioritaskan pembelian bahan tersebut.`;
  }

  if (/omzet|penjualan|laku|untung|margin|laba|pendapatan|revenue|sales?|profit|income|earnings|turnover|cogs|cost of goods sold/.test(q)) {
    if (!state.sales.length) return english
      ? `${state.business.name} has no recorded sales yet. Revenue and profit will appear after the first sale.`
      : `Belum ada transaksi tercatat di ${state.business.name}. Omzet dan laba akan muncul setelah transaksi pertama disimpan.`;
    const { revenue, cost, grossProfit, missingCostLines } = getSalesFinancials(state.sales);
    if (cost === null || grossProfit === null) return english
      ? `Revenue was ${currency(revenue)}. Historical costs are missing for ${missingCostLines} ${missingCostLines === 1 ? "sale line" : "sale lines"}, so profit and margin are unavailable. Current catalog costs can’t replace historical costs.`
      : `Omzet ${currency(revenue)}. HPP historis tidak tersedia untuk ${missingCostLines} baris arsip lama; laba dan margin tidak dapat dihitung. Biaya katalog saat ini tidak dipakai untuk mengganti biaya historis.`;
    const margin = revenue ? (grossProfit / revenue) * 100 : 0;
    if (english) return `Revenue from ${state.sales.length} ${state.sales.length === 1 ? "transaction" : "transactions"} was ${currency(revenue)}. Cost of goods sold was ${currency(cost)} at the time of sale. Gross profit was ${currency(grossProfit)} (${margin.toFixed(1)}% margin) before operating expenses.`;
    return `Dari ${state.sales.length} transaksi tercatat, omzet ${currency(revenue)} dengan HPP saat penjualan ${currency(cost)}. Laba kotor ${currency(grossProfit)} (${margin.toFixed(1)}%), sebelum biaya operasional.`;
  }

  if (english) return `Hello${state.business.owner ? ` ${state.business.owner}` : ""}! I can check revenue, bestsellers, stock levels and gross profit for ${state.business.name}. Try asking “What sells best?”`;
  const ownerName = state.business.owner || "Pemilik";
  return `Halo ${ownerName}! Saya bisa membantu membaca omzet, produk terlaris, stok yang menipis, pelanggan, dan estimasi laba dari data ${state.business.name}. Tanyakan salah satu topik tersebut.`;
}

export function askFallback(question: string, state: BusinessState, reason: AiFallbackReason, lang: Language = "id") {
  const notice = lang === "en"
    ? `${reason === "timeout" ? "The AI request timed out." : "AI is unavailable."} Laris calculated this answer directly from your workspace records using local rules.`
    : `${reason === "timeout" ? "Batas waktu AI tercapai." : "AI tidak tersedia."} Jawaban memakai aturan lokal dari data workspace, bukan hasil model AI.`;
  return {
    answer: localAnswer(question, state, lang), source: "local-rules", reason, notice,
  };
}

export function parseOrderFallback(text: string, state: BusinessState, reason: AiFallbackReason) {
  if (!text.trim()) return {
    status: reason === "timeout" ? 504 : reason === "unavailable" ? 503 : 502,
    body: { error: "Audio belum dapat diproses. Ketik pesanan atau masukkan item secara manual; tidak ada transkrip yang dibuat.", code: reason === "timeout" ? "AI_TIMEOUT" : "AI_AUDIO_REQUIRES_TEXT", reason },
  };
  const catalog = state.products ?? [];
  return {
    status: 200,
    body: {
      ...parseVoiceOrder(text, catalog), source: "fallback-parser", reason,
      notice: reason === "timeout" ? "Batas waktu AI tercapai. Pesanan diurai dari teks dengan katalog aktif workspace, bukan hasil model AI. Periksa sebelum konfirmasi." : "AI tidak tersedia. Pesanan diurai dari teks dengan katalog aktif workspace, bukan hasil model AI. Periksa sebelum konfirmasi.",
    },
  };
}

export function receiptFailure(reason: AiFallbackReason) {
  return {
    status: reason === "timeout" ? 504 : reason === "unavailable" ? 503 : 502,
    body: {
      error: reason === "timeout" ? "Batas waktu pemindaian nota tercapai. Isi bahan, jumlah, dan total pembelian secara manual." : "Nota belum dapat dibaca. Isi bahan, jumlah, dan total pembelian secara manual atau coba foto yang lebih jelas.",
      code: reason === "timeout" ? "AI_TIMEOUT" : "AI_OCR_UNAVAILABLE", reason,
    },
  };
}
