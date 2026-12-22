import assert from "node:assert/strict";
import test from "node:test";
import { displayName, formatMoney, localeFor, readLanguage } from "./language.ts";
import { workspaceText } from "./workspace-i18n.ts";
import { formatBusinessShortDate } from "./business-time.ts";
import { createInitialState, exportSalesCsv, products } from "./laris-data.ts";
import { getReceiptActions, findGuideFeatures, guideFeatures, localizeGuide } from "./laris-guide.ts";
import { parseVoiceOrder } from "./voice-order.ts";

test("English is the default and only the Indonesian setting opts into Indonesian", () => {
  for (const preference of [undefined, "", "en", "other"]) assert.equal(readLanguage(preference), "en");
  assert.equal(readLanguage("id"), "id");
  assert.equal(workspaceText("Kasir", "en"), "Register");
  assert.equal(workspaceText("Kasir", "id"), "Kasir");
  assert.equal(workspaceText("Sesi berakhir. Silakan masuk kembali.", "en"), "Your session has expired. Sign in again.");
  assert.equal(workspaceText("Custom text", "en"), "Custom text");
});

test("both languages keep rupiah and the same Jakarta business date", () => {
  assert.equal(formatMoney(218000, "en"), "Rp218,000");
  assert.match(formatMoney(218000, "id"), /^Rp\s?218\.000$/);
  const lateUTC = "2026-10-17T18:00:00Z";
  assert.equal(formatBusinessShortDate(lateUTC, localeFor("en")), "Oct 18");
  assert.equal(formatBusinessShortDate(lateUTC, localeFor("id")), "18 Okt");
});

test("the same two orders resolve to the same catalog IDs, quantities, and payment code", () => {
  const en = parseVoiceOrder("two iced milk coffee and one americano pay cash", products);
  const id = parseVoiceOrder("dua es kopi susu dan satu americano bayar tunai", products);
  assert.deepEqual(en.items, [{ productId: "kopi-susu", quantity: 2 }, { productId: "americano", quantity: 1 }]);
  assert.deepEqual(en.items, id.items);
  assert.equal(en.review.payment.status, "explicit");
  assert.equal(en.review.payment.method, "Tunai");
  assert.equal(en.review.payment.method, id.review.payment.method);
  const sample = parseVoiceOrder("2 Iced milk coffee, 1 Americano, QRIS", products);
  assert.deepEqual(sample.items, en.items);
  assert.equal(sample.review.payment.method, "QRIS");
});

test("demo labels and CSV exports preserve merchant input and the stored sale", () => {
  const state = createInitialState();
  const sale = state.sales[0];
  sale.customerName = "Dewi Pratiwi";
  sale.items[0].note = "Jangan pakai gula";
  sale.payment = "Tunai";
  const before = structuredClone(sale);
  const en = exportSalesCsv({ ...state, sales: [sale] }, "en");
  assert.ok(en.startsWith('"ID","Date","Customer","Items"'));
  assert.ok(en.includes("Dewi Pratiwi") && en.includes("Jangan pakai gula") && en.includes('"Cash"'));
  assert.ok(exportSalesCsv({ ...state, sales: [sale] }, "id").includes('"Tunai"'));
  assert.equal(displayName("Es Kopi Susu", "en"), "Iced milk coffee");
  assert.equal(displayName("Es Kopi Susu Spesial", "en"), "Es Kopi Susu Spesial");
  assert.deepEqual(sale, before);
});

test("search accepts both languages and translated guides keep their targets", () => {
  for (const feature of guideFeatures) {
    const en = localizeGuide(feature, "en");
    assert.notEqual(en.title, feature.title);
    assert.equal(en.target, feature.target);
    assert.ok(en.steps.length >= 3);
    assert.equal(localizeGuide(feature, "id"), feature);
  }
  assert.equal(findGuideFeatures("inventory")[0].id, findGuideFeatures("stok bahan")[0].id);
  const en = getReceiptActions("s1", null, [], "en");
  const id = getReceiptActions("s1", null, [], "id");
  assert.equal(en[0].label, "View inventory");
  assert.deepEqual(en.map(action => action.view), id.map(action => action.view));
});
