# TFT Tactics handoff

## Scheduled item rating refresh

- The Codex task **TFT 装备评级每三天更新** runs in the project chat every three days at 9:00 a.m. Pacific time. It compares the two item tier lists with the bundled snapshot by Data Dragon item ID and writes confirmed changes. [TFTAcademy](https://tftacademy.com/tierlist/items) · [PivotTFT](https://www.pivottft.com/items/)
- Item ratings live in `ratingSnapshot.items`. Store each refreshed source's patch and capture date under `ratingSnapshot.sources.<source>.items`. The page recalculates scores, ordering, and minimum-score filters on reload. When Data Dragon changes versions, verify the new lookup data and publish the matching catalog and guide data together. [Rating snapshot](public/data/guides.json) · [Lookup code](public/app.js)
- The December 6, 2026 manual replay matched 125 TFTAcademy ratings on patch 19.1b and 138 PivotTFT ratings on patch 19.1. All matched tiers agreed with the bundled snapshot. Both sites listed Hyperpop Emblem at B tier, and the bundled catalog had no corresponding entry. A temporary copy of `guides.json` verified that two stale ratings and their source metadata were corrected and that a second pass made no writes.
- The first scheduler-triggered run is pending verification. To trigger it from Codex desktop, open **Scheduled**, select **TFT 装备评级每三天更新**, and choose **Run now**. Inspect the resulting run for both source results and any changes to `public/data/guides.json`.

## Lookup session handoff

- Set 19 lookup uses the bundled Data Dragon `16.23.1` catalog and version-matched guide data. Augment rarity covers all 345 entries. The bundled ratings include 345 augments, 138 items and 53 comps. Comp cards link to the available TFTAcademy, PivotTFT and Mobalytics ratings. Ranked board snapshots use patch 19.1 across all regions and ranks. [Guide data](public/data/guides.json)
- **Units** combines name search, 1–5 gold and trait filters. **All** includes the four 7-cost units. Trait membership is keyed by champion ID for all 94 units, including both Akali variants. **Traits** cards show the roster, effects and 116 activation requirements across all 50 traits. [Lookup code](public/app.js)
- Portraits in trait rosters open the exact unit card. Trait buttons in unit cards open the filtered list. **Back to** in either direction restores the previous search, filters and expanded card. The trait panel above filtered units starts open and can be collapsed on mobile. Its compact labels and the expanded trait rows share the same positional colors, with bronze, silver and gold for ordinary thresholds and purple for the five Prismatic quest tiers.
- Lookup tabs, Augment rarity buttons and item type buttons stay visible while scrolling. The browser restores the selected view, search query, scroll position, expanded cards, rating sort and minimum score. Search and scroll positions are stored separately for each tab, Augment rarity and item type, including each **All** view. Preferences are local to the browser and site address. [Lookup documentation](README.md#lookup-and-sources)

## Lookup item rankings

- The bundled lookup pairs Set 19 patch 19.1b guides with Data Dragon 16.23.1. The app classifies items from catalog IDs and identifies standard completed items by their matching Radiant IDs. Item ratings come from the version-matched guide snapshot. [Item classification](public/app.js) · [Rating snapshot](public/data/guides.json)
- **Items → All** groups search results by equipment type and sorts each group by descending Tier score. Ties use name order and unrated items go at the end. The default minimum is **3+**. Select **Min. score → Any** to see all 171 items across seven groups. A group appears when at least one item matches the current filters.
- Individual item types start with **Min. score → Any** and remember their own sort and minimum score. Their search and scroll preferences use the `items:<type>` scope. Existing shared Items search and scroll preferences migrate to the last selected item type. **Spatula & Pan** includes Spatula, Frying Pan, and Tactician's Cape, Crown, and Shield.

## GitHub Pages

- The public site serves Lookup, Economy and browser-local review notes. Automatic Riot match import uses the local Node server and a `RIOT_API_KEY`. Notes and preferences are specific to the browser and site origin. [Live site](https://husongzhou.github.io/TFT-tactics/) · [Local setup](README.md#open-the-app)
- The Pages workflow publishes `public/` on a push to `main` or a manual workflow run. A local catalog or rating refresh reaches the public site after it is committed, pushed and deployed. Check the workflow run for the pushed commit to confirm publication. [Pages workflow](.github/workflows/pages.yml)

## Verification

- The session's Lookup checks covered the versioned data, unit cost and trait filtering, both Akali variants, two-way navigation, restored filters, and the expanded and collapsed display of all 116 breakpoints. The owner checked the augment filters on phone and desktop and confirmed the unit cost filter.
- Start with `node server.mjs` from the repository root and open the printed local address. In Chrome, the item checks covered all 171 items, group ordering, score ties, search, minimum score, refresh behavior, and card expansion. The grouped layout fit a 360px viewport.
- Chrome verified independent search and scroll positions in **Completed**, **Artifacts** and **All**, refresh restoration, migration from shared Items preferences, and clickable item type controls at 320px and 390px. The Augments rarity checks also passed at both widths.
- The hosted site returned HTTP 200 for the page and all six local assets. At 390px in Chrome, the live site passed unit cost filtering, all four Economy outcomes and review note persistence across reload. The hosted status endpoint disables match import. Both local status routes responded with the server's API key status.
- All five `node --test` tests passed. `node --check public/app.js` and `git diff --check` passed.

## How to use it

- **Lookup** is the English phone reference for NA TFT. Search augments, champions, traits, items, and starter comps. The bundled guides and ranked samples show their source and patch. Use the linked stats sites for current data.
- **Economy** is for practice, post-game review, or situations where there is time to compare plans. Enter projected fight outcomes separately for leveling now and waiting. With two fights, the page also lists all four win/loss sequences. The owner will revisit this tool as needed during practice or review.
- **Review** is for finished games. Notes work in the current browser. Automatic NA match import is wired to Riot, and live verification is pending until the owner configures a `RIOT_API_KEY`. The [README](README.md#match-review) gives the setup steps.

## Economy baseline

Commit `6f89780` adds per-fight outcomes, a starting streak, the two-fight summary, and a round-by-round income breakdown. In the 50g example at level 7 with 32/60 XP and no existing streak, buying XP costs 28g now or 24g after two fights. Leveling now leaves 40g after two wins, 38g after either mixed sequence, and 37g after two losses.

The isolated calculator tests run with `node --test`. The updated Economy page was verified at 320px and 390px through the LAN preview. Start the app from the repository root with `node server.mjs` or follow the [LAN setup](README.md#open-the-app) for a phone on the same network.
