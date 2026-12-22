import { products, type CartItem } from "./laris-data.ts";
import type { RecoveryAnalysis } from "./order-recovery.ts";
import { parseVoiceOrder, VOICE_LIMITS, VoiceOrderError } from "./voice-order.ts";

export const SHOWCASE_TEXT_LIMIT = 500;

export type ShowcaseOrder = {
  items: CartItem[];
  unresolved: string[];
  source: "local" | "gemini";
  explanation: string;
  reason?: "preference" | "coffee" | "price" | "availability";
  preferredId: string | null;
  swapId?: string;
  ranking?: "price" | "similarity";
  excludedIds: string[];
};

const aliases: Record<string, string[]> = {
  "kopi-susu": ["iced milk coffee", "iced milk coffees", "milk coffee", "milk coffees", "kopsu", "kopi susu"],
  americano: ["americanos", "iced americano", "iced americanos", "black coffee", "black coffees", "kopi hitam"],
  matcha: ["matcha lattes", "matchas", "iced matcha latte", "iced matcha lattes"],
  cappuccino: ["cappuccinos"],
  chocolate: ["iced chocolates", "chocolates"],
  tea: ["iced jasmine tea", "iced jasmine teas", "jasmine tea", "jasmine teas", "iced tea", "iced teas", "teas", "teh", "es teh", "teh melati"],
  croissant: ["croissants", "butter croissants"],
  cinnamon: ["cinnamon rolls"],
  "pain-chocolat": ["chocolate croissant", "chocolate croissants", "pains au chocolat"],
};

/** Both the browser and the server offer only stock-checked, permitted swaps. */
export function rankSwaps(order: ShowcaseOrder, options: RecoveryAnalysis["alternatives"]) {
  return options.filter(option => !order.excludedIds.includes(option.toId)).sort((a, b) =>
    Number(b.toId === order.preferredId) - Number(a.toId === order.preferredId)
    || (order.ranking === "price" ? a.total - b.total : 0)
    || Number(b.id === order.swapId) - Number(a.id === order.swapId));
}
const catalog = products.map(({ id, name, active }) => ({ id, name, active, aliases: aliases[id] ?? [] }));
const names = new Map(catalog.flatMap(({ id, name, aliases }) =>
  [id, name.toLowerCase(), ...aliases].map(value => [value, id] as const),
));
const numbers = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty".split(" ");
const numberPattern = new RegExp(`\\b(?:${numbers.join("|")})\\b`, "g");

// Only known positive ranking requests can be lifted out of an order.
// Keep unknown products, quantities and negations visible for review.
const rankingVocabulary = new Set((
  "keep it as possible please choose select prefer pick the a most least lower low cheap cheapest cheaper affordable expensive " +
  "budget price cost total lowest option alternative swap drink original to similar same close closest match flavor taste " +
  "pilih yang paling lebih murah termurah hemat terjangkau harga total terendah mirip rasa asli semirip mungkin"
).split(" "));

function rankingPreference(phrase: string) {
  if (!phrase.split(" ").every(word => rankingVocabulary.has(word))) return;
  if (/\b(?:cheap|cheapest|cheaper|affordable|least expensive|budget|price|cost|lowest|murah|termurah|hemat|terjangkau|harga|terendah)\b/.test(phrase)) return "price";
  if (/\b(?:similar|same|close|closest|match|mirip|semirip)\b/.test(phrase)) return "similarity";
}

/** Keep the Indonesian POS parser authoritative for quantities, modifiers and unknown lines. */
export function parseShowcaseOrder(text: string): ShowcaseOrder {
  const result: ShowcaseOrder = {
    items: [], unresolved: [], source: "local", explanation: "", preferredId: null, excludedIds: [],
  };
  if (!text.trim() || text.length > SHOWCASE_TEXT_LIMIT) {
    result.unresolved.push(`Enter an order of up to ${SHOWCASE_TEXT_LIMIT} characters.`);
    return result;
  }

  const order: string[] = [];
  // Preserve decimal points and commas so an invalid quantity can never become two orders.
  if (/(?:^|[\s;])[,.]\d/.test(text)) {
    result.unresolved.push("Use whole quantities.");
    return result;
  }
  const clauses = text.toLowerCase().split(/[,.](?!\d)|(?<!\d),|[;\n]+|\s+(?:and|dan|&|\+)\s+/);
  let preferencesStarted = false;
  for (const raw of clauses) {
    const phrase = raw.trim().replace(/\s+/g, " ")
      .replace(/[!?]+$/, "").replace(/^(?:can i (?:get|have)|i(?:'d|’d) like|please) /, "")
      .replace(/(?:^| )please$/, "");
    if (!phrase) continue;
    const clause = phrase.replace(/^(?:preference|preferensi):\s*/, "");
    const ranking = phrase !== clause && rankingPreference(clause);
    if (ranking) {
      preferencesStarted = true;
      if (result.ranking && result.ranking !== ranking) result.unresolved.push(phrase);
      else result.ranking = ranking;
      continue;
    }
    const excluded = clause.match(/^(?:no|not|avoid|jangan|tanpa|bukan) (.+)$/);
    const preferred = clause.match(/^(?:i prefer|prefer|boleh|pilih) (.+)$/)?.[1]
      ?? clause.match(/^(.+?) (?:is fine|is (?:ok|okay)|works|boleh|juga boleh)$/)?.[1]
      ?? (phrase !== clause && names.has(clause) ? clause : undefined);
    if (excluded || preferred) {
      preferencesStarted = true;
      const id = names.get(excluded?.[1] ?? preferred!);
      if (!id) result.unresolved.push(clause);
      else if (excluded) {
        if (!result.excludedIds.includes(id)) result.excludedIds.push(id);
      } else if (result.preferredId && result.preferredId !== id) result.unresolved.push(clause);
      else result.preferredId = id;
      continue;
    }
    // A bare item after a preference could continue that preference. It must
    // never silently become another order line, e.g. "no tea and Americano".
    if (phrase !== clause || preferencesStarted) {
      preferencesStarted = true;
      result.unresolved.push(phrase);
      continue;
    }
    order.push(clause.replace(/^(?:a|an) /, "1 ")
      .replace(numberPattern, word => String(numbers.indexOf(word)))
      .replace(/^(\d+)\s*[x×]\s*/, "$1 "));
  }

  try {
    const { items, unknown } = parseVoiceOrder(order.join("; "), catalog);
    result.items = items;
    result.unresolved.push(...unknown);
  } catch (error) {
    if (!(error instanceof VoiceOrderError)) throw error;
    result.unresolved.push("Please shorten the order.");
  }
  const merged = new Map<string, CartItem>();
  for (const item of result.items) {
    const previous = merged.get(item.productId);
    if (previous && previous.note !== item.note) {
      result.unresolved.push("Use the same customizations for each serving of a menu item.");
      return result;
    }
    merged.set(item.productId, { ...item, quantity: (previous?.quantity ?? 0) + item.quantity });
  }
  result.items = [...merged.values()];
  if (result.items.some(item => item.quantity > VOICE_LIMITS.quantity)) {
    result.unresolved.push(`Limit each menu item to ${VOICE_LIMITS.quantity}.`);
  }
  if (result.excludedIds.some(id => id === result.preferredId || merged.has(id))) {
    result.unresolved.push("The same item was requested and excluded.");
  }
  if (!result.items.length && !result.unresolved.length) result.unresolved.push("Please specify a menu item.");
  return result;
}
