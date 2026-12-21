import {
  getCartTotal, getStock, inventory, products,
  type BusinessState, type CartItem, type Product,
} from "./laris-data.ts";

export interface RecoveryAnalysis {
  feasible: boolean;
  total: number;
  shortages: { itemId: string; required: number; available: number }[];
  capacities: { productId: string; maxQuantity: number }[];
  alternatives: { id: string; items: CartItem[]; total: number; fromId: string; toId: string; quantity: number }[];
}

// Match the checkout and voice-review limits, including after merging lines.
const MAX_QUANTITY = 999;
const drinkCategories = new Set(["Kopi", "Non-kopi"]);

function mergeLines(items: CartItem[]): CartItem[] {
  const merged = new Map<string, CartItem>();
  for (const { productId, quantity, note } of items) {
    const previous = merged.get(productId);
    const trimmed = note?.trim() ?? "";
    if (previous && (previous.note ?? "") !== trimmed) throw new Error("Conflicting notes on the same product.");
    const count = (previous?.quantity ?? 0) + quantity;
    if (count > MAX_QUANTITY) throw new Error("Quantity exceeds the checkout limit.");
    merged.set(productId, { productId, quantity: count, ...(trimmed ? { note: trimmed } : {}) });
  }
  return [...merged.values()];
}

function canReplace(from: Product, to: Product): boolean {
  return from.id !== to.id && (from.category === to.category ||
    (drinkCategories.has(from.category) && drinkCategories.has(to.category)));
}

/** Project one order against the current ledger without reserving stock or accepting a swap. */
export function analyzeOrder(state: BusinessState, items: CartItem[]): RecoveryAnalysis {
  const catalog = state.products ?? products;
  // The register validates active products, positive integer counts and notes.
  const { total } = getCartTotal(items, 0, false, catalog);
  if (!items.length) throw new Error("Order is empty.");
  const lines = mergeLines(items);
  const byId = new Map(catalog.map(product => [product.id, product]));
  if (byId.size !== catalog.length) throw new Error("Duplicate product IDs in the catalog.");

  const ingredients = new Set((state.inventory ?? inventory).map(item => item.id));
  const recipes = new Map<string, Map<string, number>>();
  for (const product of catalog) {
    if (product.active === false || product.recipe.some(part =>
      !ingredients.has(part.itemId) || !Number.isFinite(part.quantity) || part.quantity <= 0)) continue;
    const recipe = new Map<string, number>();
    for (const part of product.recipe) {
      recipe.set(part.itemId, (recipe.get(part.itemId) ?? 0) + part.quantity);
    }
    recipes.set(product.id, recipe);
  }

  const stock = new Map<string, number>();
  function available(itemId: string) {
    if (!stock.has(itemId)) {
      const balance = getStock(state, itemId);
      if (!Number.isFinite(balance)) throw new Error("Invalid stock balance.");
      stock.set(itemId, balance);
    }
    return stock.get(itemId)!;
  }

  function requirements(cart: CartItem[]) {
    const needed = new Map<string, number>();
    for (const line of cart) {
      const recipe = recipes.get(line.productId);
      if (!recipe) throw new Error("Order contains an invalid recipe.");
      for (const [id, amount] of recipe) {
        needed.set(id, (needed.get(id) ?? 0) + amount * line.quantity);
      }
    }
    return needed;
  }

  const needed = requirements(lines);
  const shortages: RecoveryAnalysis["shortages"] = [];
  for (const [itemId, required] of needed) {
    const balance = available(itemId);
    if (required > balance) shortages.push({ itemId, required, available: balance });
  }

  const capacities = lines.map(({ productId, quantity }) => {
    const recipe = recipes.get(productId)!;
    let maxQuantity = MAX_QUANTITY;
    for (const [id, required] of needed) {
      const amount = recipe.get(id) ?? 0;
      const remaining = available(id) - (required - amount * quantity);
      if (remaining < 0) return { productId, maxQuantity: 0 };
      if (amount) maxQuantity = Math.min(maxQuantity, Math.floor(remaining / amount));
    }
    return { productId, maxQuantity };
  });

  const alternatives: RecoveryAnalysis["alternatives"] = [];
  const analysis = { feasible: !shortages.length, total, shortages, capacities, alternatives };
  if (analysis.feasible) return analysis;

  for (const line of lines) {
    if (line.note) continue;
    const from = byId.get(line.productId)!;
    const original = recipes.get(from.id)!;
    for (const to of catalog) {
      const replacement = recipes.get(to.id);
      if (!replacement?.size || !canReplace(from, to)) continue;
      const existing = lines.find(item => item.productId === to.id);
      if (existing?.note) continue;

      // The substitute may consume some of the same scarce ingredient. Swap
      // only enough portions to cover every deficit using the net savings.
      let quantity = 0;
      for (const { itemId, required, available } of shortages) {
        const saved = (original.get(itemId) ?? 0) - (replacement.get(itemId) ?? 0);
        if (saved <= 0) { quantity = Infinity; break; }
        quantity = Math.max(quantity, Math.ceil((required - available) / saved));
      }
      if (quantity > line.quantity || quantity + (existing?.quantity ?? 0) > MAX_QUANTITY) continue;
      const adjusted = lines.map(item => item === line ? { ...item, quantity: item.quantity - quantity } : item);
      const cart = mergeLines([...adjusted.filter(item => item.quantity > 0), { productId: to.id, quantity }]);
      // A swap can introduce a new shortage in another ingredient.
      if ([...requirements(cart)].some(([id, amount]) => amount > available(id))) continue;
      alternatives.push({
        id: `${from.id}:${to.id}:${quantity}`, items: cart, total: getCartTotal(cart, 0, false, catalog).total,
        fromId: from.id, toId: to.id, quantity,
      });
    }
  }

  function rank({ fromId, toId }: RecoveryAnalysis["alternatives"][number]) {
    const from = byId.get(fromId)!;
    const to = byId.get(toId)!;
    return { sameCategory: Number(from.category === to.category), delta: Math.abs(from.price - to.price) };
  }
  alternatives.sort((a, b) => {
    const left = rank(a), right = rank(b);
    return right.sameCategory - left.sameCategory || left.delta - right.delta || a.quantity - b.quantity;
  });
  return analysis;
}
