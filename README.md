# TFT Tactics

An English phone companion for Teamfight Tactics on North America. Requires Node.js 22 or later and runs without installed dependencies.

## Open the app

```powershell
node server.mjs
```

Open [TFT Tactics](http://localhost:4173) on this computer. To open the page on a phone on the same Wi-Fi network, start the server with LAN access and open the printed `Phone` address for your Wi-Fi adapter.

```powershell
$env:HOST = '0.0.0.0'
node server.mjs
```

Keep the server running while using the page. Use LAN mode on a trusted network.

## Lookup and sources

- The bundled Set 19 catalog contains the official English augment effects and unit, trait and item names. Search includes the starter comps and their units, traits and listed items.
- Starter notes are static. Linked expert ratings show their source and version. The three ranked snapshots are PivotTFT samples for patch 19.1 across all regions and ranks. Their board counts refer to player boards. Follow the source links to check current data and filter it by region or rank.
- Select **Items** to filter by equipment type. **All** groups matching items by type and orders each group by highest tier score. **Spatula & Pan** includes the two ingredients and Tactician's Cape, Crown and Shield. Each item type starts with **Min. score Any** and remembers its own sort and minimum score.
- Item cards show available TFTAcademy and PivotTFT ratings. Tier score averages S (4), A (3), B (2), and C (1), and skips missing ratings and Tier X.
- **Items → All** starts at **Min. score 3+**. Select **Any** to include every item. The browser restores the selected Lookup tab, item type, search, and item preferences after a reload.
- Refresh the official catalog with `node scripts/sync-catalog.mjs`. The script also accepts an explicit Data Dragon version. The comp guides and ranked snapshots in `public/data/guides.json` retain their own versions and dates.

## Match review

Sign in to the [Riot Developer Portal](https://developer.riotgames.com/) with your Riot account. The dashboard provides a Development API Key that expires after 24 hours. For sustained private use, you can register the project and apply for a Personal API Key. [Riot API key documentation](https://developer.riotgames.com/docs/portal#web-apis)

In PowerShell on the computer running the server, enter the key at a hidden prompt. Use a separate port if the lookup preview is already running on 4173.

```powershell
cd E:\dev\TFT-tactics
$env:RIOT_API_KEY = [System.Net.NetworkCredential]::new('', (Read-Host 'Riot API Key' -AsSecureString)).Password
$env:HOST = '0.0.0.0'
$env:PORT = '4174'
node server.mjs
```

Open the printed `Phone` address for port 4174, select **Review**, and enter your own Riot ID. The key stays in the server environment. The import reads up to 12 recent IDs from the Americas route and displays supported NA ranked and normal matches.

Match history includes final boards, placements and available end-of-game details. Review notes are saved in your current browser and work without a Riot key.

## Economy practice

Compare buying XP now with waiting under the same starting gold, XP, streak and unit budget. Set the fight outcomes independently for each plan. For two fights, the summary also shows all four win/loss sequences under matched outcomes. The round breakdown shows how base income, the win reward, interest and streak gold contribute to the result.
