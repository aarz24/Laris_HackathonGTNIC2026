import { inventory, products, type BusinessState } from "./laris-data.ts";

export const productLabels: Record<string, string> = {
  "kopi-susu": "Iced milk coffee",
  americano: "Americano",
  matcha: "Matcha latte",
  croissant: "Butter croissant",
  "pain-chocolat": "Pain au chocolat",
  cinnamon: "Cinnamon roll",
  cappuccino: "Cappuccino",
  chocolate: "Iced chocolate",
  tea: "Iced jasmine tea",
};

export const ingredientLabels: Record<string, string> = {
  beans: "Coffee beans",
  milk: "Fresh milk",
  syrup: "Palm sugar syrup",
  cups: "Cups and lids",
  pastry: "Pastries",
  "matcha-powder": "Matcha powder",
  "cocoa-powder": "Cocoa powder",
  tea: "Jasmine tea bags",
};

// Start every scenario at the demo café's opening stock, without its sales
// history, customer records, browser storage or any connection to a tenant.
export function createShowcaseState(): BusinessState {
  return {
    version: 1, products, inventory,
    business: { name: "Kopi Senja", owner: "Raka", outlet: "Bandung", taxRate: 0 },
    dayTarget: 0, sales: [], expenses: [], customers: [], purchases: [], stockMovements: [],
  };
}
