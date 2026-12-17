import assert from 'node:assert/strict';
import test from 'node:test';
import catalog from '../public/data/catalog.json' with { type: 'json' };
import guide from '../public/data/guides.json' with { type: 'json' };

const snapshot = guide.ratingSnapshot;

test('the guide matches the catalog and covers every rarity, unit and trait', () => {
  assert.equal(guide.catalogVersion, catalog.version);
  const traits = new Set(catalog.traits.map(trait => trait.name));
  for (const { id } of catalog.champions) {
    const names = guide.unitTraits[id];
    assert.ok(names?.length && names.every(name => traits.has(name)), id);
  }
  for (const { id } of catalog.traits) {
    const effect = guide.traitEffects[id];
    assert.ok(effect?.tiers.length, id);
    for (const source of effect.sources) assert.ok(guide.sources[source]?.url, source);
  }
  for (const { id } of catalog.augments) {
    assert.ok(['Silver', 'Gold', 'Prismatic'].includes(guide.augmentTiers[id]), id);
  }
});

test('ratings resolve to current entries and exclude disabled augments', () => {
  for (const type of ['items', 'augments', 'compositions']) {
    const entries = type === 'compositions' ? guide.compositions : catalog[type];
    const ids = new Set(entries.map(entry => entry.id));
    assert.equal(ids.size, entries.length, type);
    for (const [id, ratings] of Object.entries(snapshot[type])) {
      assert.ok(ids.has(id), id);
      for (const [source, rating] of Object.entries(ratings)) {
        assert.ok(snapshot.sources[source]?.[type]?.url, source);
        assert.ok(['S', 'A', 'B', 'C', 'X'].includes(rating.tier ?? rating), id);
      }
    }
  }
  for (const [id, source] of Object.entries(guide.disabledAugments ?? {})) {
    assert.ok(catalog.augments.some(entry => entry.id === id), id);
    assert.ok(guide.sources[source]?.url, source);
    assert.equal(snapshot.augments[id], undefined, id);
  }
});

test('comp recommendations, equipment and ranked snapshots resolve to their sources', () => {
  const names = new Set(catalog.champions.map(unit => unit.name));
  const items = new Set(catalog.items.map(item => item.name));
  for (const comp of guide.compositions) {
    const ratings = snapshot.compositions[comp.id];
    assert.ok(ratings, comp.id);
    if (comp.boardSource) assert.ok(ratings[comp.boardSource], comp.id);
    assert.ok(comp.units.length && comp.units.every(name => names.has(name)), comp.id);
    for (const build of comp.items ?? []) {
      assert.ok(comp.units.includes(build.unit), comp.id);
      assert.ok(build.names.every(name => items.has(name)), comp.id);
    }
    if (comp.stats) {
      assert.ok(ratings[guide.statistics.source], comp.id);
      assert.ok(comp.stats.boards > 0 && comp.stats.average >= 1 && comp.stats.average <= 8, comp.id);
      assert.ok(comp.stats.win >= 0 && comp.stats.win <= comp.stats.top4 && comp.stats.top4 <= 100, comp.id);
    }
  }
  for (const { comps } of Object.values(guide.augments)) {
    for (const id of comps) assert.ok(snapshot.compositions[id], id);
  }
});
