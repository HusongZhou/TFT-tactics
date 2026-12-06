# TFT Tactics handoff

## How to use it

- **Lookup** is the English phone reference for NA TFT. Search augments, champions, traits, items, and starter comps. The bundled guides and ranked samples show their source and patch. Use the linked stats sites for current data.
- **Economy** is for practice, post-game review, or situations where there is time to compare plans. Enter projected fight outcomes separately for leveling now and waiting. With two fights, the page also lists all four win/loss sequences. The owner will revisit this tool as needed during practice or review.
- **Review** is for finished games. Notes work in the current browser. Automatic NA match import is wired to Riot, and live verification is pending until the owner configures a `RIOT_API_KEY`. The [README](README.md#match-review) gives the setup steps.

## Economy baseline

Commit `6f89780` adds per-fight outcomes, a starting streak, the two-fight summary, and a round-by-round income breakdown. In the 50g example at level 7 with 32/60 XP and no existing streak, buying XP costs 28g now or 24g after two fights. Leveling now leaves 40g after two wins, 38g after either mixed sequence, and 37g after two losses.

The isolated calculator tests run with `node --test`. The updated Economy page was verified at 320px and 390px through the LAN preview. Start the app from the repository root with `node server.mjs` or follow the [LAN setup](README.md#open-the-app) for a phone on the same network.
