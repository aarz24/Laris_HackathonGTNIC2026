import assert from "node:assert/strict";
import test from "node:test";
import { MockLanguageModelV4 } from "ai/test";
import { recommendShowcaseOrder } from "./showcase-ai.ts";
import { createShowcaseState, productLabels } from "./showcase-data.ts";
import { analyzeOrder } from "./order-recovery.ts";
import { parseShowcaseOrder, rankSwaps, SHOWCASE_TEXT_LIMIT } from "./showcase-order.ts";

const signature = "Nine iced milk coffees";
const preferred = signature + ". Black coffee is fine, no tea.";
const americano = "kopi-susu:americano:1";
const tea = "kopi-susu:tea:1";
const signal = new AbortController().signal;

test("showcase understands the signature order in Indonesian, English and mixed text", () => {
  for (const text of [signature, "Sembilan es kopi susu", "nine kopsu", "9 es kopi susu", "9× Iced milk coffees!", "Three kopsu dan enam iced milk coffees"]) {
    const parsed = parseShowcaseOrder(text);
    assert.deepEqual(parsed.items, [{ productId: "kopi-susu", quantity: 9 }], text);
    assert.deepEqual(parsed.unresolved, []);
    assert.equal(parsed.source, "local");
  }
});

test("all displayed English menu names work, including plural names and multiple items", () => {
  for (const [id, title] of Object.entries(productLabels)) {
    assert.deepEqual(parseShowcaseOrder("1 " + title).items, [{ productId: id, quantity: 1 }], title);
  }
  assert.deepEqual(parseShowcaseOrder("Two matcha lattes and a croissant").items, [
    { productId: "matcha", quantity: 2 }, { productId: "croissant", quantity: 1 },
  ]);
  assert.deepEqual(parseShowcaseOrder("Satu americano dan two iced jasmine teas").items, [
    { productId: "americano", quantity: 1 }, { productId: "tea", quantity: 2 },
  ]);
});

test("preference clauses cannot become extra cart items", () => {
  for (const text of [preferred, "9 kopsu. Kopi hitam boleh, jangan teh.", "9 kopsu. Preference: black coffee, no tea."]) {
    const order = parseShowcaseOrder(text);
    assert.deepEqual(order.items, [{ productId: "kopi-susu", quantity: 9 }]);
    assert.deepEqual(order.unresolved, []);
    assert.deepEqual(order.excludedIds, ["tea"]);
    assert.equal(order.preferredId, "americano");
  }
});

test("an ambiguous preference continuation cannot add another menu item", () => {
  for (const text of [
    "9 kopsu. No tea and americano", "Sembilan es kopi susu, jangan teh dan kopi hitam",
    "9 kopsu. Prefer americano and tea", "9 kopsu. No tea, americano",
  ]) {
    const order = parseShowcaseOrder(text);
    assert.ok(order.unresolved.length, text);
    assert.deepEqual(order.items, [{ productId: "kopi-susu", quantity: 9 }]);
  }
});

test("ambiguous products, invalid counts, unsafe merges and contradictory preferences block review", () => {
  for (const text of [
    "", "no tea", "2 coffee", "1 Americano and 2 pizzas", "2 croissnt", "0 matcha",
    "1,5 matcha", "1.5 matcha", ",5 matcha", ".5 matcha", "2 tea and ,5 matcha",
    "-2 coffees", "1e2 americano", "1000 es teh",
    "999 matcha, another 2 matcha", "999 es teh dan satu es teh",
    "1 kopsu less sugar and 2 kopsu", "9 kopsu, no kopsu", "9 kopsu. Prefer tea, no tea.",
    "9 kopsu. Prefer tea, prefer americano.", "9 kopsu, no soda", "9 kopsu".padEnd(SHOWCASE_TEXT_LIMIT + 1),
  ]) assert.ok(parseShowcaseOrder(text).unresolved.length, text);
});

function proposal(output: unknown) {
  return {
    modelId: "mock",
    model: new MockLanguageModelV4({
      doGenerate: {
        content: [{ type: "text", text: JSON.stringify(output) }],
        finishReason: { unified: "stop", raw: "stop" },
        usage: {
          inputTokens: { total: 12, cacheRead: 0, cacheWrite: 0, noCache: 12 },
          outputTokens: { total: 6, text: 6, reasoning: 0 },
        },
        warnings: [],
      },
    }),
  };
}

test("model may choose a valid substitution and reason without changing the order or exclusions", async () => {
  const setup = proposal({ swapId: americano, reason: "preference" });
  const result = await recommendShowcaseOrder(preferred, setup, signal);
  assert.equal(result.source, "gemini");
  assert.equal(result.preferredId, "americano");
  assert.equal(result.swapId, americano);
  assert.deepEqual(result.excludedIds, ["tea"]);
  assert.match(result.explanation, /Americano/);
  assert.deepEqual(result.items, parseShowcaseOrder(signature).items);
  assert.equal(setup.model.doGenerateCalls.length, 1);
});

test("price requests rank by verified total even without a model and cannot erase unknown products", async () => {
  const text = signature + ". Preference: keep it as cheap as possible.";
  const local = await recommendShowcaseOrder(text, null, signal);
  assert.equal(local.source, "local");
  assert.equal(local.ranking, "price");
  assert.deepEqual(local.unresolved, []);
  const options = analyzeOrder(createShowcaseState(), local.items).alternatives;
  assert.equal(rankSwaps(local, options)[0].total, 218000);
  assert.equal(rankSwaps(parseShowcaseOrder("9 kopsu. Preferensi: paling murah. Jangan teh."), options)[0].total, 222000);
  const setup = proposal({ swapId: tea, reason: "price" });
  const order = await recommendShowcaseOrder(text, setup, signal);
  assert.equal(order.preferredId, null);
  assert.equal(order.swapId, tea);
  assert.deepEqual(order.unresolved, []);
  assert.match(order.explanation, /lowers the total/);
  const invalid = await recommendShowcaseOrder("1 pizza and " + text, setup, signal);
  assert.ok(invalid.unresolved.length);
  assert.equal(setup.model.doGenerateCalls.length, 1);
});

test("Gemini receives every distinct swap, even if the replacements share a product", async () => {
  const text = "7 kopsu and two cappuccinos. Preference: keep it as cheap as possible.";
  const setup = proposal({ swapId: "cappuccino:tea:1", reason: "price" });
  const order = await recommendShowcaseOrder(text, setup, signal);
  const prompt = JSON.stringify(setup.model.doGenerateCalls[0].prompt);
  for (const id of [tea, americano, "cappuccino:tea:1", "cappuccino:americano:1"]) {
    assert.ok(prompt.includes(id));
  }
  assert.ok(prompt.includes("221000"));
  assert.equal(order.swapId, "cappuccino:tea:1");
  assert.equal(order.preferredId, null);
  assert.deepEqual(order.unresolved, []);
  const costlier = await recommendShowcaseOrder(text, proposal({ swapId: tea, reason: "price" }), signal);
  assert.deepEqual(costlier, parseShowcaseOrder(text));
  assert.equal(rankSwaps(costlier, analyzeOrder(createShowcaseState(), costlier.items).alternatives)[0].total, 221000);
});

test("no model choice can silently clear quantities, unrelated text or negations", async () => {
  const setup = proposal({ swapId: americano, reason: "coffee" });
  for (const clause of [
    "0 americano", "2 pizzas", "two pizzas", "pizza", "cheap pizza", "not tea or americano",
    "do not serve coffee", "cheap but add one croissant", "dua kopsu", "bukan soda", "jangan kopi dengan susu",
  ]) {
    const text = "9 kopsu. Preference: " + clause;
    const order = await recommendShowcaseOrder(text, setup, signal);
    assert.equal(order.source, "local");
    assert.ok(order.unresolved.length, clause);
  }
  assert.equal(setup.model.doGenerateCalls.length, 0);
  const excluded = await recommendShowcaseOrder("9 kopsu. Preference: not americano", setup, signal);
  assert.deepEqual(excluded.excludedIds, ["americano"]);
  assert.equal(excluded.swapId, undefined);
  assert.equal(excluded.source, "local");
});

test("unverified model choices, exclusions and invented explanations fall back to the original parse", async () => {
  for (const output of [
    { swapId: "kopi-susu:latte:1", reason: "availability" },
    { swapId: tea, reason: "price" },
    { swapId: null, reason: "availability" },
    { preferredId: "americano", reason: "coffee" },
    { swapId: americano, reason: "The cart is free, with 4 ml of milk" },
  ]) assert.deepEqual(await recommendShowcaseOrder(preferred, proposal(output), signal), parseShowcaseOrder(preferred));
  const badReason = proposal({ swapId: tea, reason: "coffee" });
  assert.deepEqual(await recommendShowcaseOrder(signature, badReason, signal), parseShowcaseOrder(signature));
  const excluded = signature + ". Preference: no tea.";
  const excludedChoice = proposal({ swapId: tea, reason: "price" });
  assert.deepEqual(await recommendShowcaseOrder(excluded, excludedChoice, signal), parseShowcaseOrder(excluded));
});

test("only valid and recoverable shortages call the provider", async () => {
  const setup = proposal({ swapId: americano, reason: "coffee" });
  for (const text of ["Two americanos", "9 kopsu and a pizza", "9 kopsu, no tea, no americano", "300 es teh"]) {
    assert.deepEqual(await recommendShowcaseOrder(text, setup, signal), parseShowcaseOrder(text));
  }
  assert.equal(setup.model.doGenerateCalls.length, 0);
});

test("provider errors and aborted requests preserve deterministic suggestions", async () => {
  const setup = { modelId: "mock", model: new MockLanguageModelV4({
    doGenerate: async () => { throw new Error("Provider unavailable"); },
  }) };
  const local = parseShowcaseOrder(signature);
  assert.deepEqual(await recommendShowcaseOrder(signature, setup, signal), local);
  assert.deepEqual(await recommendShowcaseOrder(signature, setup, AbortSignal.abort()), local);
  assert.equal(setup.model.doGenerateCalls.length, 1);
});
