import type { GuideFeature } from "./laris-guide.ts";

type GuideText = Omit<GuideFeature, "id" | "view" | "target" | "dialog">;

// The routes and tour targets are shared with the Indonesian guide.
export const englishGuide: Record<string, GuideText> = {
  overview: {
    title: "Check business performance",
    description: "Review sales, bestsellers, daily targets and low stock.",
    location: "Overview", keywords: "dashboard home revenue income sales target",
    steps: [
      "Open Overview in the navigation menu.",
      "Choose today, the last 7 days or the last 30 days.",
      "Look for ingredients that are running low and select Check inventory to see the details.",
    ],
  },
  inventory: {
    title: "Add ingredients",
    description: "Set up ingredients, units, costs and opening stock before creating recipes.",
    location: "Inventory → Add ingredient", keywords: "raw materials supplier cost units opening stock",
    access: "Owners and managers can add and edit ingredients.",
    steps: [
      "Open Inventory and select Add ingredient.",
      "Enter the name, base unit (such as g or ml), cost per unit, minimum stock and supplier.",
      "Enter your current stock count and save. Use the same unit for recipes and purchases.",
    ],
  },
  products: {
    title: "Manage products and recipes",
    description: "Set prices and ingredients per serving so sales update stock automatically.",
    location: "Products & recipes → Add product", keywords: "catalog menu price cost margin photo image inactive",
    access: "Owners and managers can add and edit menu items.",
    steps: [
      "If the item has a recipe, add its ingredients to Inventory first.",
      "Open Products & recipes and select Add product. Enter the name, category and selling price.",
      "Add the ingredients and quantities per serving, mark the item as active and choose Save product & recipe.",
      "To edit an item, select its card and choose Edit product & recipe.",
    ],
    note: "Selling an item without a recipe leaves inventory unchanged. Photo uploads are available in cloud mode.",
  },
  pos: {
    title: "Record a sale",
    description: "Choose items, check the cart and record the customer’s payment.",
    location: "Register → Continue to payment", keywords: "cashier point of sale pos order checkout payment cash qris transfer discount tax",
    access: "Owners, managers and cashiers can record sales.",
    steps: [
      "Open Register, find a menu item and use + to add it to the cart.",
      "Check quantities, notes, discounts and tax before selecting Continue to payment.",
      "Choose the payment method. For cash, enter the amount received. Laris calculates the change.",
      "Confirm only after checking the order. This records the sale and updates inventory.",
    ],
    note: "In cloud mode, the owner uploads the merchant QRIS in Settings. The cashier saves a request and checks the amount and reference in the merchant app before confirming receipt. Verification is manual. The demo simulates all payments. Transfers are also simulated in cloud mode.",
  },
  voice: {
    title: "Take an order by voice",
    description: "Speak or type an order, then review it before adding it to the cart.",
    location: "Register → Type or speak (demo) or Voice order (cloud)", keywords: "microphone mic record audio input type spoken dictation",
    access: "Owners, managers and cashiers can record sales.",
    steps: [
      "Open Register and select Type or speak in the demo or Voice order in the cloud workspace.",
      "Press the microphone button, allow access and say the item names and quantities. Finish the recording to process it.",
      "Check the items, quantities and notes. Accept accurate suggestions and choose a payment method if needed.",
      "Confirm the items and review the cart before checkout. You can also type an order or upload a recording.",
    ],
    note: "Gemini can process recordings and text when enabled, including in the demo. Recordings go to Gemini. A local parser can handle typed orders if AI is unavailable.",
  },
  transactions: {
    title: "Find a transaction and print a receipt",
    description: "Look up previous sales and reopen receipts.",
    location: "Transactions → View transaction", keywords: "history sales customer order number payments reprint",
    steps: [
      "Open Transactions and search by transaction number or customer name.",
      "Filter by QRIS, Cash or Transfer if needed.",
      "Open the transaction and select Print receipt. Reopening a receipt leaves your sales records unchanged.",
    ],
  },
  "stock-count": {
    title: "Correct a stock count",
    description: "Reconcile inventory with a physical count.",
    location: "Inventory → Edit / count", keywords: "stocktake correction adjust stock count error discrepancy",
    access: "Owners and managers can adjust stock counts.",
    steps: [
      "In Inventory, find the ingredient and open the stock editor.",
      "Enter the full quantity counted on hand. Leave the field blank if you only want to edit the ingredient details.",
      "Save the ingredient and check recent stock movements for the adjustment.",
    ],
  },
  purchases: {
    title: "Restock and record a purchase",
    description: "Record ingredients you buy to add them to stock.",
    location: "Purchases → Record purchase", keywords: "buy restock scan receipt invoice ocr supplier add stock",
    access: "Owners, managers and cashiers can record purchases.",
    steps: [
      "Make sure the ingredient appears in Inventory.",
      "Open Purchases, start a new purchase and select the ingredient.",
      "Enter the quantity in the ingredient’s unit and the total price. If you scan a receipt, check the details.",
      "Confirm the purchase to update the stock and purchase history.",
    ],
    note: "The demo fills in sample values without reading the photo. Cloud receipt scanning requires Gemini. You can always enter details manually.",
  },
  forecast: {
    title: "Review the shopping list",
    description: "Check what’s running low and copy the list for a supplier.",
    location: "Inventory → Plan tomorrow’s shopping", keywords: "suggestion tomorrow forecast restock whatsapp copy supplier list minimum low stock",
    steps: [
      "Open Inventory and select Plan tomorrow’s shopping.",
      "Review the ingredients below their minimum level and the suggested amounts to buy.",
      "Copy the list for WhatsApp, or record a purchase when the supplies arrive.",
    ],
    note: "Suggestions use minimum stock levels. Laris does not forecast demand or send the list to suppliers automatically.",
  },
  customers: {
    title: "Manage customers and loyalty points",
    description: "Save contact details with permission and look up previous visits.",
    location: "Customers", keywords: "phone contact loyalty points visits segments rfm",
    access: "Owners, managers and cashiers can add and edit customers. Only owners and managers can delete them.",
    steps: [
      "Open Customers and add the customer’s name and phone number with their permission.",
      "Use the same number at checkout to link transactions and points.",
      "Search by name or phone number, or select a segment. Use Edit to correct contact details.",
    ],
  },
  finance: {
    title: "Check profit and record expenses",
    description: "Track today’s revenue, cost of goods sold and operating expenses.",
    location: "Finances → Record expense", keywords: "finance net income profit loss spending fees report cogs",
    access: "Owners, managers and cashiers can record expenses.",
    steps: [
      "Open Finances for the daily summary.",
      "Add an expense. Enter the purpose, category and amount, then save.",
      "Review the updated operating expenses and net profit. You can also print the report.",
    ],
    note: "Cost of goods sold uses costs at the time of sale. Missing historical costs make both cost and profit unavailable. Use this daily overview alongside your accounting records.",
  },
  export: {
    title: "Download a sales report",
    description: "Export sales as a CSV file for your spreadsheet.",
    location: "Transactions → Export transactions", keywords: "excel csv export download sales reports spreadsheet",
    steps: [
      "Export transactions from Transactions or choose Export CSV in Finances.",
      "Save the CSV file and open it in a spreadsheet app.",
      "The export includes all transactions in this workspace, even those hidden by filters.",
    ],
  },
  team: {
    title: "Invite team members and manage access",
    description: "Give each manager, cashier and kitchen worker their own account.",
    location: "Team & access → Invite member", keywords: "users invite staff roles permissions manager kitchen cashier account",
    access: "Only the owner of a cloud workspace can invite people and change access.",
    steps: [
      "Sign in as the owner and open Team & access.",
      "Enter the member’s email and select the role that matches their responsibilities.",
      "Send the invitation. New users can register from the email. Existing users can sign in with their account.",
    ],
    note: "The demo shows a sample team and sends no invitations.",
  },
  settings: {
    title: "Edit your profile, taxes and targets",
    description: "Change your business name, outlet, tax rate, daily target and receipt footer.",
    location: "Settings / profile picture", keywords: "profile shop business outlet tax daily goal target footer receipt",
    access: "Only the owner can save settings.",
    steps: [
      "Open Settings in the navigation menu or select your profile picture at the top right.",
      "Edit your profile, daily target, tax rate or receipt message.",
      "Save the settings. Select Tax in the cart to apply the rate to an order.",
    ],
  },
  assistant: {
    title: "Ask Laris about your business",
    description: "Ask about sales, popular items or ingredients to reorder.",
    location: "Ask Laris at the bottom right", keywords: "assistant ai gemini chat insights analysis help",
    steps: [
      "Select Ask Laris at the bottom right.",
      "Choose a sample question or type your own.",
      "Check the response against your workspace data before acting on it.",
    ],
    note: "The demo uses local calculations. Cloud mode can use Gemini when configured. AI does not change your data automatically.",
  },
  storefront: {
    title: "Preview your storefront",
    description: "See how the menu looks to someone placing an order.",
    location: "Online storefront", keywords: "shop preview customer order public store",
    steps: [
      "Open Online storefront to preview active items.",
      "To record an order, choose the items and review them before confirming payment.",
      "Confirming the order adds a sale to the current workspace.",
    ],
    note: "This preview is internal. There is no public customer link.",
  },
  "demo-overview": {
    title: "Meet your sample café",
    description: "The figures come from sample data in this browser. The tour leaves them unchanged so you can try the app afterwards.",
    location: "Overview · Kopi Senja demo", keywords: "demo overview",
    steps: ["Start with revenue and transaction count. Sample data stays in this browser when you sign up."],
  },
  "demo-pos": {
    title: "Pick, type or speak an order",
    description: "Use + to add menu items. You can also type an order or record it. The demo uses Gemini when enabled and can parse text locally.",
    location: "Register · Menu and orders", keywords: "demo register type voice",
    steps: ["After the tour, add an item or select Type or speak to enter an order. Review the result before adding it to the cart."],
  },
  "demo-checkout": {
    title: "Review the order before confirming",
    description: "Check quantities, discounts and tax. An optional phone number links visits and loyalty points. QRIS and transfers are simulated. No money moves.",
    location: "Register → Cart → Continue to payment", keywords: "demo payment checkout",
    steps: ["On a phone, use Cart & payment to jump to the order below the menu. You can finish the tour without checking out."],
  },
  "demo-inventory": {
    title: "See how a sale affects stock",
    description: "Confirming a sale deducts ingredients based on each recipe and records the stock movements. Items without recipes leave stock unchanged.",
    location: "Inventory → Recent stock movements", keywords: "demo inventory recipes",
    steps: ["After a demo sale, use View inventory on the receipt to see what changed. The tour itself only shows sample data."],
  },
  "demo-customers": {
    title: "Recognize returning customers",
    description: "A phone number at checkout links the customer to visits, spending and points. A name alone leaves the sale unlinked.",
    location: "Customers → Visits and points", keywords: "demo customers points",
    steps: ["Use fictional contact details in the demo. Customer activity appears on the receipt only when the sale links to a profile."],
  },
  "demo-finance": {
    title: "Check the daily report",
    description: "Sales update revenue and cost of goods sold. Finances shows today’s totals. You can export all transactions as a CSV file.",
    location: "Finances · Daily report", keywords: "demo report finances",
    steps: ["Try the workflow yourself. Open Help & guides to find features or replay the tour. Reset demo restores the sample data without affecting your account."],
  },
};
