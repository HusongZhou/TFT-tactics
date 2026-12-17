import assert from 'node:assert/strict';
import { readFile, rename, writeFile } from 'node:fs/promises';

// Pin the translation to the installed English snapshot. Tencent publishes the
// current set at unversioned URLs, so reject mismatched exports before writing.
const directory = new URL('../public/data/', import.meta.url);
const load = async filename => JSON.parse(await readFile(new URL(filename, directory), 'utf8'));
const [catalog, guide] = await Promise.all([load('catalog.json'), load('guides.json')]);
const { version } = catalog;
assert.equal(version, guide.catalogVersion, 'Update the English guide and catalog together first.');
const dragon = `https://ddragon.leagueoflegends.com/cdn/${version}/data/zh_CN/`;
const tencent = 'https://game.gtimg.cn/images/lol/act/img/tft/js/';
const datasets = { champions: 'champion', traits: 'trait', items: 'item', augments: 'augments' };

async function fetchJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(25000) });
  if (!response.ok) throw new Error(`${response.status} for ${url}`);
  return response.json();
}

const output = { version, language: 'zh_CN', sources: { dragon, tencent } };
const [chess, equip, hex, ...snapshots] = await Promise.all([
  ...['chess', 'equip', 'hex'].map(key => fetchJson(tencent + key + '.js')),
  ...Object.values(datasets).map(key => fetchJson(dragon + 'tft-' + key + '.json')),
]);
for (const dataset of [chess, equip, hex]) {
  assert.equal(dataset.version, version.split('.').slice(0, 2).join('.'), 'Tencent patch mismatch');
  assert.ok(dataset.season.endsWith('.S' + guide.set), 'Tencent season mismatch');
}
output.tencentVersion = chess.version;
output.season = chess.season;

const champions = new Map(chess.data.map(unit => [unit.hero_EN_name, unit]));
const items = new Map(equip.data.map(item => [item.englishName, item]));
const augments = new Map(Object.values(hex.data).map(augment => [augment.augments, augment]));
// Explicit ID differences between Riot and Tencent in Set 19. Never join by
// translated name, which is ambiguous for Akali and several augments.
const aliases = {
  DA_19_Ahri: 'DA_Ahri19',
  DA_Seraphine19_Indie: 'DA_SeraphineIndie19',
  TFT_Consumable_ChampionDuplicator_I: 'DA_Consumable_TinyChampionDuplicator',
  TFT_Emblem_CHANGEME: 'DA_Prodigy19_Emblem',
};
const plain = text => text.replace(/<br\s*\/?\s*>/gi, '\n').replace(/<[^>]+>/g, '').replace(/\r/g, '').trim();
for (const [type, snapshot] of Object.keys(datasets).map((key, index) => [key, snapshots[index]])) {
  assert.equal(snapshot.version, version);
  const entries = output[type] = {};
  for (const { id, cost } of catalog[type]) {
    const source = snapshot.data[id];
    assert.ok(source?.name?.trim() && source.id === id, 'Missing zh_CN record for ' + id);
    const entry = entries[id] = { name: source.name.trim() };
    if (type === 'champions') {
      const unit = champions.get(aliases[id] ?? id);
      assert.ok(unit?.skillName && unit.skillDetail && Number(unit.price) === cost, 'Missing or mismatched unit ' + id);
      assert.equal(unit.displayName.split('（')[0], entry.name, id);
      entry.skill = unit.skillName;
      // The 16.24 export repeats Yone's armor penetration percentage.
      entry.description = plain(unit.skillDetail).replace('无视30%30%护甲', '无视30%护甲');
      if (unit.chessRole) entry.role = unit.chessRole;
    } else if (type === 'items') {
      const item = items.get(aliases[id] ?? id);
      assert.ok(item?.effect, 'Missing Tencent item ' + id);
      if (id === 'DA_IonicSpark19_GreaterEncore' && item.name !== entry.name) entry.alias = item.name;
      else assert.equal(item.name, entry.name, id);
      entry.description = plain(item.effect);
      if (item.formula) entry.recipe = item.formula.split(',');
    } else if (type === 'augments') {
      // Some Tencent augment IDs refer to different effects (e.g. DA_GainGold).
      // Use Riot for both name and effect. Keep only a verified regional alias.
      entry.description = plain(source.description);
      const local = augments.get(id);
      if (id === 'DA_19_HundredPercentChanceOfSlay' && local?.name === '百分百绝杀' && local.name !== entry.name) {
        entry.alias = local.name;
      }
    }
  }
}
for (const item of Object.values(output.items)) {
  for (const id of item.recipe ?? []) assert.ok(output.items[id], 'Unknown component ' + id);
}
const temp = new URL(`catalog.zh-CN.${process.pid}.tmp`, directory);
await writeFile(temp, JSON.stringify(output, null, 2) + '\n', { flag: 'wx' });
await rename(temp, new URL('catalog.zh-CN.json', directory));
console.log(version, Object.fromEntries(Object.keys(datasets).map(k => [k, Object.keys(output[k]).length])));
