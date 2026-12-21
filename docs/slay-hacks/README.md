# Laris AI at Kopi Senja

The café has 1,200 mL of milk. Nine iced milk coffees would need 1,350 mL. The cashier can ask the customer about one replacement and still serve nine drinks.

[Download the 2:05 demo](Laris-AI-demo.mp4) · [Transcript](narration.md) · [Captions](captions.srt) · [Run locally](../../README.md)

| Customer preference | One possible offer | Total |
| --- | --- | --- |
| Keep the order coffee-based | Eight iced milk coffees and one Americano | Rp222,000 |
| Spend less | Eight iced milk coffees and one iced jasmine tea | Rp218,000 |

![The cashier reviews the Americano recommendation before confirming the swap.](recommendation.png)

The local parser reads quantities and menu items in English and Indonesian. Each swap must fit the entire order, including shared supplies such as beans and cups. Gemini can recommend a verified option and select a reason. The cashier approves or declines. The [simulated receipt](receipt.png) shows the stock change and the quantity needed to restore the café’s minimum.

The solo showcase builds on Team Forecast’s [GTNIC version](https://github.com/aarz24/Laris_HackathonGTNIC2026/tree/ea1377c). Naufal Arya Maulana developed the original application and Abdul Hamid designed its interface. The bilingual ordering and substitution flow are new to this showcase.

The video combines captured browser interactions with synthetic English narration, captions and a pointer overlay. All transactions and stock levels are fictional. [View the mobile walkthrough](mobile.png).
