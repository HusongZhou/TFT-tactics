# TFT Tactics

A phone companion for Teamfight Tactics in English and Simplified Chinese. The local app requires Node.js 22 or later and runs without installed dependencies.

Open [TFT Tactics online](https://husongzhou.github.io/TFT-tactics/) for Lookup, Economy and browser-local review notes. Automatic match import uses the local Node server and a Riot API key. GitHub Pages redeploys the online app after pushes to `main`.

## 简体中文速查

打开或分享 [TFT Tactics](https://husongzhou.github.io/TFT-tactics/) 即可。中英文共用一个网页，点页面顶部的「简体中文」或「English」切换。浏览器会记住上次选择的语言。两种语言分别保存查询和筛选偏好，同一浏览器和网址下的笔记共用。

- 搜「舞者」或「Slayer」可查羁绊，切到「弈子」后可以按羁绊筛选。搜「滑板少女」可定位 K/DA 阿卡丽，搜「羊刀」可查鬼索的狂暴之刃和合成配方。
- 游戏名称和强化说明采用拳头 [Data Dragon 简体中文数据](https://developer.riotgames.com/docs/tft#data-dragon)。技能和装备资料取自腾讯[云顶之弈官网](https://lol.qq.com/tft/)的[弈子数据](https://game.gtimg.cn/images/lol/act/img/tft/js/chess.js)和[装备数据](https://game.gtimg.cn/images/lol/act/img/tft/js/equip.js)。
- 阵容中文名、玩法建议和羁绊分档由本站整理。评分和对局统计来自原有海外攻略站，不能代表国服数据。战绩自动导入仍只支持北美服，手动笔记和经济模拟无需密钥。

## Open the app

### macOS

Double-click [Start TFT Tactics.command](Start%20TFT%20Tactics.command) in Finder to start the server and open [TFT Tactics](http://localhost:4173). Keep the Terminal window open while playing. Press Control-C there to stop the server.

You can also run `node server.mjs` in Terminal from the project folder. For phone access on a trusted Wi-Fi network, run `HOST=0.0.0.0 node server.mjs` instead and open the printed **Phone** address.

### Windows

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
- Select **Augments** in Lookup to browse Silver, Gold or Prismatic augments. Rarity comes from [TFTAcademy](https://tftacademy.com/learn/new-set/augments) and [TFT Ninja for 100% Chance of Slay](https://tft.ninja/sets/19/augments/100-chance-of-slay). Pick **Min. score → Any** to see unrated entries, including the new augment and [temporarily disabled Star Power](https://teamfighttactics.leagueoflegends.com/en-us/news/game-updates/teamfight-tactics-patch-19-2/).
- Select **Units** in Lookup to filter by 1–5 gold and by trait. **All** includes 7-cost units. The selected trait's breakpoints and effects appear above the results. Collapse the details to see a compact list of breakpoints with Prismatic tiers highlighted. Select a trait on an expanded unit card to see all units with that trait, then use **Back to** above the results to return to the expanded unit. The filter and unit cards use the [TFT Ninja Set 19 reference](https://tft.ninja/sets/19/units) for the bundled catalog.
- **Traits** cards and the trait details above **Units** use the same breakpoint colors, both expanded and collapsed. The first two regular breakpoints use bronze and silver, later regular breakpoints use gold, and Prismatic tiers use purple. Expand a trait card to see its units, effects and sources. Select a portrait or name to open that unit's card, then use **Back to** to return to the expanded trait.
- Item and augment cards show each available TFTAcademy and PivotTFT rating beside the name. Expand a card for its source, patch and capture date. The December 17 snapshot pairs Data Dragon 16.24.1 with patch 19.2. TFTAcademy and Mobalytics label their lists 19.2. PivotTFT still labels its data 19.1. TFTAcademy augment ratings use its All stages view.
- Select **Items** to filter by equipment type. **All** groups matching items by type and orders each group by highest tier score. **Spatula & Pan** includes the two ingredients and Tactician's Cape, Crown and Shield. Each item type starts with **Min. score Any** and remembers its own sort and minimum score.
- Select **Comps** to browse the complete bundled list without entering a name. Cards show the available TFTAcademy, PivotTFT and Mobalytics ratings. Search accepts alternate names from those sources. Expand a card for core units, source links and ranked statistics where available. Tier X indicates a situational comp.
- Comps, individual item types and augments default to highest tier score first. Use Sort to switch to name order or, for comps, Avg. place with lower placements first. Tier score is the equal-weight mean of the available S (4), A (3), B (2) and C (1) ratings. Missing ratings and Tier X are skipped. Both numeric sorts put missing values last and break ties by name.
- In English, Comps, Augments and Items with **All** selected default to **Min. score 3+**. Pick **Any** to include entries without a score. Chinese defaults to **不限** so new and unrated entries are searchable immediately.
- The browser reopens the last Lookup tab with the previous search query, expanded result cards and scroll position after a reload. It restores **Sort** and **Min. score** separately for Comps, Items and Augments, along with the rarity filter for Augments.
- Lookup tabs, Augment rarity buttons and item type buttons stay at the top while you scroll. Each tab, Augment rarity view and item type view keeps its own search query and scroll position.
- PivotTFT ranked snapshots use patch 19.1 across all regions and ranks. Each board count refers to player boards. Follow the source links to check current data and filter it by region or rank.
- Refresh the official catalog with `node scripts/sync-catalog.mjs`. The script also accepts an explicit Data Dragon version. Update the guide for the matching catalog, then run `node scripts/sync-zh.mjs` and `node --test`. Check the Chinese comp names, trait notes and patch guard in `public/zh.js` before publishing a new patch. The ranked snapshots retain each source's version and date.

## Match review

Sign in to the [Riot Developer Portal](https://developer.riotgames.com/) with your Riot account. The dashboard provides a Development API Key that expires after 24 hours. For sustained private use, you can register the project and apply for a Personal API Key. [Riot API key documentation](https://developer.riotgames.com/docs/portal#web-apis)

On macOS, stop the launcher first. Run the following from the project folder in Terminal (zsh). The prompt hides the key, and the subshell discards it when the server stops. Open [Review](http://localhost:4173/#review) in your usual browser.

```zsh
(
  read -rs 'RIOT_API_KEY?Riot API Key: ' || exit 1
  echo
  export RIOT_API_KEY
  node server.mjs
)
```

On Windows, enter the key at a hidden prompt in PowerShell. Use a separate port if the lookup preview is already running on 4173.

```powershell
cd E:\dev\TFT-tactics
$env:RIOT_API_KEY = [System.Net.NetworkCredential]::new('', (Read-Host 'Riot API Key' -AsSecureString)).Password
$env:HOST = '0.0.0.0'
$env:PORT = '4174'
node server.mjs
```

For the Windows example, open the printed `Phone` address for port 4174. Select **Review** and enter your own Riot ID. The key stays in the server environment. The import reads up to 12 recent IDs from the Americas route and displays supported NA ranked and normal matches.

Match history includes final boards, placements and available end-of-game details. Review notes are saved in your current browser and work without a Riot key.

### Moving between computers

The repository includes the catalog and guide snapshots. Each browser profile stores notes and lookup settings separately for each site address. Keep using the same address, including the port. GitHub Pages, `localhost`, `127.0.0.1` and a phone's LAN address each have their own storage.

If you still have the old browser, open the address you used there. In its developer tools, look under **Application → Local Storage** for `tft-tactics-review-notes-v1` and keys starting with `tft-tactics-lookup-v1:`. Save those keys and values privately before retiring the old device. Keep personal backups outside this public repository.

## Economy practice

Compare buying XP now with waiting under the same starting gold, XP, streak and unit budget. Set the fight outcomes independently for each plan. For two fights, the summary also shows all four win/loss sequences under matched outcomes. The round breakdown shows how base income, the win reward, interest and streak gold contribute to the result.
