import assert from 'node:assert/strict';
import test from 'node:test';
import catalog from '../public/data/catalog.json' with { type: 'json' };
import guide from '../public/data/guides.json' with { type: 'json' };
import chinese from '../public/data/catalog.zh-CN.json' with { type: 'json' };
import { localizeLookup } from '../public/zh.js';

function translated() {
  const data = structuredClone(catalog);
  const notes = structuredClone(guide);
  localizeLookup(data, notes, chinese);
  return { data, notes };
}

test('simplified Chinese names and details cover every Riot ID in this patch', () => {
  assert.equal(chinese.version, catalog.version);
  for (const type of ['champions', 'traits', 'items', 'augments']) {
    assert.deepEqual(Object.keys(chinese[type]).sort(), catalog[type].map(entry => entry.id).sort());
    for (const [id, entry] of Object.entries(chinese[type])) {
      assert.ok(entry.name, id);
      if (type === 'champions') assert.ok(entry.skill, id);
      if (type !== 'traits') {
        assert.ok(entry.description?.trim(), id);
        assert.doesNotMatch(entry.description, /<[^>]+>|%i:|@[a-z]+@/i, id);
      }
      for (const part of entry.recipe ?? []) assert.ok(chinese.items[part]?.name, id);
    }
  }
  assert.throws(() => localizeLookup({}, guide, chinese), /match/);
});

test('regional names preserve variant-specific skills, recipes and English search aliases', () => {
  const { data, notes } = translated();
  const slayer = data.traits.find(trait => trait.english === 'Slayer');
  assert.equal(slayer.name, '舞者');
  assert.ok(notes.unitTraits.DA_Katarina19.includes('舞者'));
  assert.ok(data.champions.find(unit => unit.name === '卡特琳娜').searchAliases.includes('Slayer'));
  const variants = data.champions.filter(unit => unit.english === 'Akali');
  assert.deepEqual(new Set(variants.map(unit => unit.skill)), new Set(['滑板少女', '像多米诺被推翻']));
  for (const unit of variants) {
    assert.ok(unit.name.includes(notes.unitTraits[unit.id][0]));
    assert.ok(unit.searchAliases.includes(unit.skill));
  }
  const rageblade = data.items.find(item => item.name === '鬼索的狂暴之刃');
  assert.ok(rageblade.searchAliases.includes('羊刀'));
  assert.deepEqual(rageblade.recipe.map(id => chinese.items[id].name).sort(), ['反曲之弓', '无用大棒'].sort());
});

test('localized guide references and breakpoints resolve without changing rankings or statistics', () => {
  const { data, notes } = translated();
  const units = new Set(data.champions.map(unit => unit.name));
  const traits = new Set(data.traits.map(trait => trait.name));
  const items = new Set(data.items.map(item => item.name));
  assert.deepEqual(notes.ratingSnapshot, guide.ratingSnapshot);
  for (const names of Object.values(notes.unitTraits)) for (const name of names) assert.ok(traits.has(name), name);
  for (const entry of Object.values(notes.traitEffects)) {
    for (const tier of entry.tiers) assert.match(tier.effect, /\p{Script=Han}/u);
  }
  for (const comp of notes.compositions) {
    assert.ok(comp.name && comp.plan, comp.id);
    assert.deepEqual(comp.stats, guide.compositions.find(c => c.id === comp.id).stats);
    assert.ok(comp.units.every(unit => units.has(unit)), comp.id);
    assert.ok(comp.traits.every(name => traits.has(name)), comp.id);
    for (const build of comp.items ?? []) {
      assert.ok(comp.units.includes(build.unit), comp.id);
      assert.ok(build.names.every(name => items.has(name)), comp.id);
    }
  }
});
