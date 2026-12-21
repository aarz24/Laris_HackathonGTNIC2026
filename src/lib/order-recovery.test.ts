import test from "node:test";
import assert from "node:assert/strict";
import {
  completeSale, getStock, products,
  type BusinessState, type CartItem,
} from "./laris-data.ts";
import { analyzeOrder } from "./order-recovery.ts";

const cafe: BusinessState = {
  version: 1, business: { name: "Kopi Senja", owner: "Raka", outlet: "Dago" },
  dayTarget: 0, sales: [], expenses: [], customers: [], stockMovements: [], purchases: [],
};
const coffee = (quantity: number): CartItem => ({ productId: "kopi-susu", quantity });

test("nine coffees give two feasible drink choices, ranked by category, without changing the order or stock", () => {
  const items = [coffee(9)];
  const result = analyzeOrder(cafe, items);
  assert.equal(result.feasible, false);
  assert.equal(result.total, 225000);
  assert.deepEqual(result.shortages, [{ itemId: "milk", required: 1350, available: 1200 }]);
  assert.deepEqual(result.capacities, [{ productId: "kopi-susu", maxQuantity: 8 }]);
  assert.deepEqual(result.alternatives.map(option => option.toId), ["americano", "tea"]);
  const first = result.alternatives[0];
  assert.deepEqual(first.items, [coffee(8), { productId: "americano", quantity: 1 }]);
  assert.equal(first.fromId, "kopi-susu");
  assert.equal(first.quantity, 1);
  assert.equal(first.total, 222000);
  assert.equal(result.alternatives[1].total, 218000);
  for (const option of result.alternatives) {
    const { state, sale } = completeSale(cafe, { items: option.items, payment: "Tunai", cashReceived: option.total });
    assert.equal(getStock(state, "milk"), 0);
    assert.equal(sale.total, option.total);
  }
  assert.deepEqual(items, [coffee(9)]);
  assert.equal(getStock(cafe, "milk"), 1200);
  assert.deepEqual(analyzeOrder(cafe, items), result);
});

test("ledger movements and other drinks reduce each line's capacity, including exact stock", () => {
  const { state } = completeSale(cafe, { items: [coffee(2)], payment: "Tunai", cashReceived: 50000 });
  const exact = analyzeOrder(state, [coffee(6)]);
  assert.equal(exact.feasible, true);
  assert.deepEqual(exact.alternatives, []);
  assert.deepEqual(exact.capacities, [{ productId: "kopi-susu", maxQuantity: 6 }]);
  const shared = analyzeOrder(state, [coffee(5), { productId: "matcha", quantity: 1 }]);
  assert.deepEqual(shared.shortages, [{ itemId: "milk", required: 930, available: 900 }]);
  assert.deepEqual(shared.capacities, [
    { productId: "kopi-susu", maxQuantity: 4 }, { productId: "matcha", maxQuantity: 0 },
  ]);
  for (const option of shared.alternatives) assert.equal(analyzeOrder(state, option.items).feasible, true);
});

test("duplicate lines and existing substitutes merge once, preserving the number of portions", () => {
  const result = analyzeOrder(cafe, [coffee(5), coffee(4), { productId: "americano", quantity: 2 }]);
  assert.deepEqual(result.alternatives[0].items, [coffee(8), { productId: "americano", quantity: 3 }]);
  assert.equal(new Set(result.alternatives.map(option => option.id)).size, result.alternatives.length);
  for (const option of result.alternatives) {
    assert.equal(new Set(option.items.map(item => item.productId)).size, option.items.length);
    assert.equal(option.items.reduce((sum, item) => sum + item.quantity, 0), 11);
  }
});

test("custom recipes combine repeated ingredients and swap enough portions for net savings", () => {
  const state = {
    ...cafe,
    products: [
      { ...products[0], recipe: [{ itemId: "milk", quantity: 50 }, { itemId: "milk", quantity: 100 }] },
      { ...products[1], price: 21000 },
      { ...products[0], id: "small", price: 23500, recipe: [{ itemId: "milk", quantity: 100 }] },
      { ...products[8], price: 25000 },
    ],
  };
  const { capacities, alternatives } = analyzeOrder(state, [coffee(9)]);
  assert.equal(capacities[0].maxQuantity, 8);
  assert.deepEqual(alternatives.map(option => option.toId), ["small", "americano", "tea"]);
  assert.deepEqual(alternatives[0].items, [coffee(6), { productId: "small", quantity: 3 }]);
  assert.equal(alternatives[0].total, 220500);
});

test("a replacement cannot introduce a shortage, use disabled or untracked products, or cross into pastries", () => {
  const state: BusinessState = {
    ...cafe,
    stockMovements: [{ id: "1", itemId: "tea", quantity: -95, type: "adjustment", reference: "", createdAt: "" }],
    products: [
      products[0], { ...products[1], active: false }, products[3], products[8],
      { ...products[1], id: "bad-recipe", recipe: [{ itemId: "missing", quantity: 1 }] },
      { ...products[1], id: "no-recipe", recipe: [] },
    ],
  };
  assert.deepEqual(analyzeOrder(state, [coffee(9)]).alternatives, []);
  assert.throws(() => analyzeOrder(state, [{ productId: "bad-recipe", quantity: 1 }]));
  assert.throws(() => analyzeOrder(state, [{ productId: "americano", quantity: 1 }]));
});

test("multiple independent shortages require manual changes when one exchange cannot solve both", () => {
  const result = analyzeOrder(cafe, [coffee(9), { productId: "croissant", quantity: 43 }]);
  assert.deepEqual(result.shortages.map(shortage => shortage.itemId), ["milk", "pastry"]);
  assert.deepEqual(result.alternatives, []);
});

test("custom requests are never changed or silently merged into a replacement", () => {
  const noted = { ...coffee(9), note: "without sugar" };
  assert.deepEqual(analyzeOrder(cafe, [noted]).alternatives, []);
  const extra = { productId: "americano", quantity: 1, note: "hot" };
  const result = analyzeOrder(cafe, [coffee(9), extra]);
  assert.deepEqual(result.alternatives.map(option => option.toId), ["tea"]);
  assert.deepEqual(result.alternatives[0].items[1], extra);
  assert.throws(() => analyzeOrder(cafe, [coffee(1), noted]));
});

test("invalid orders are rejected before analysis", () => {
  assert.throws(() => analyzeOrder(cafe, []));
  assert.throws(() => analyzeOrder(cafe, [{ productId: "unknown", quantity: 1 }]));
  for (const count of [0, -1, 1.5, NaN, Infinity, 1000]) assert.throws(() => analyzeOrder(cafe, [coffee(count)]));
  assert.throws(() => analyzeOrder(cafe, [coffee(500), coffee(500)]));
});
