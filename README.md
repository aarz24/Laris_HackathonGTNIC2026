# Laris AI — The Intelligent Cashier for Small Businesses

A customer orders nine iced milk coffees. Your café has enough milk for eight. What can you offer while the customer is still at the counter?

Laris helps cashiers at small Indonesian cafés spot shortages before checkout. Type an order in English or Indonesian, check whether the café can make every item and review a substitution.

Use **EN** or **ID** at the top of the [showcase](https://www.laris.website/showcase) or [full register demo](https://www.laris.website/demo) to change the interface language. New visitors start in English. The browser remembers your choice across pages. Switching languages keeps your cart, order notes and rupiah prices intact.

**[Try Laris AI in your browser](https://www.laris.website/showcase)** · [Download the 2-minute walkthrough](https://raw.githubusercontent.com/aarz24/Laris_HackathonGTNIC2026/master/docs/slay-hacks/Laris-AI-demo.mp4) · [English transcript](docs/slay-hacks/narration.md) · [Mobile view](docs/slay-hacks/mobile.png) · [Original guide in Bahasa Indonesia](docs/README.id.md)

![The Kopi Senja demo shows why a café can make only eight of nine iced milk coffees.](docs/slay-hacks/showcase.png)

## Try the showcase

Use Node.js 22.18 or later in the 22.x series. From the repository root, run

```sh
npm ci
npm run dev
```

Open [the local showcase](http://localhost:3000/showcase). The demo runs without an account, a database or an API key.

1. Start with **Nine iced milk coffees** or select **Indonesian** for the same order, *Sembilan es kopi susu*.
2. Check the preview. Each drink needs 150 mL of milk. Nine require 1,350 mL and the café has 1,200 mL.
3. Select **Review order** and choose an Americano for the ninth drink. The total drops from Rp225,000 to **Rp222,000** (Indonesian rupiah).
4. If the customer agrees, select **Approve swap & confirm**. The [receipt](docs/slay-hacks/receipt.png) shows the café used the last of its milk and recommends how much to buy to reach its stock minimum. Select **Start fresh** to restore the original stock.

The showcase uses fictional data in memory. It takes no payment and makes no changes to a real store. Use sample orders only.

## How it works

A local parser identifies menu items, quantities and common preferences in both languages. Laris checks each possible swap against the ingredients needed for the entire order and calculates totals from menu prices. When enabled, Google Gemini can interpret a customer’s preferences and recommend one of the available swaps. Laris verifies the recommendation and its reason before showing it to the cashier.

To try Gemini, set `LARIS_DEMO_VOICE_AI=true` and add your `GOOGLE_GENERATIVE_AI_API_KEY` to an untracked `.env.local` file. Restart the development server. The server can now send order text and available swaps to Gemini. Keep the key on the server.

Select **Best price** to try a different preference. One iced jasmine tea brings the order down to Rp218,000. The review names the source of the suggestion. If Gemini is unavailable, Laris can still rank swaps by price locally. To bypass text parsing, choose **Menu**.

The showcase supports one product substitution at a time. Unknown items need clarification, and customized items stay unchanged. Each simulation starts from the same stock levels and has no effect on the [original workspace](docs/submission/README.md).

Run `npm test`, `npm run typecheck`, `npm run lint` and `npm run build` to check the project.

## Project history

Team Forecast built the original Laris for the Garda Tech National Innovation Competition (GTNIC) 2026. Naufal Arya Maulana handled full-stack development and Abdul Hamid designed the interface and user experience. The original app includes Indonesian voice ordering, recipe-based inventory and checkout. Explore it in [the local workspace demo](http://localhost:3000/demo).

The solo SLAY HACKS project builds on that work with the `/showcase` demo, English and Indonesian interfaces, bilingual text orders and a way to resolve ingredient shortages before confirmation.
