import { comparePlans, levelCosts } from './economy.js';

const $ = selector => document.querySelector(selector);
const number = new Intl.NumberFormat('en-US');
const date = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' });
const dateTime = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' });
const categories = { augments: 'Augment', champions: 'Unit', traits: 'Trait', compositions: 'Comp', items: 'Item' };
const search = $('#search');
const lookupView = $('#lookup');
const lookupTabBar = $('#lookup-tab-bar');
const lookupTabs = $('#filters');
const lookupResults = $('#results');
const expandedLookupEntries = new Set();
const lookupQueries = new Map();
const lookupScrollPositions = new Map();
const augmentFilters = $('#augment-filters');
const augmentTierButtons = [...augmentFilters.querySelectorAll('button[data-augment-tier]')];
const unitFilters = $('#unit-filters');
const unitTraitFilter = $('#unit-trait-filter');
const unitTrait = $('#unit-trait');
const itemFilters = $('#item-filters');
const itemTypeButtons = [...itemFilters.querySelectorAll('button[data-item-type]')];
const itemTypeLabels = Object.fromEntries(itemTypeButtons.map(button => [button.dataset.itemType, button.textContent]));
const lookupReturn = $('#lookup-return');
const lookupSort = $('#lookup-sort');
const minimumTierScore = $('#minimum-tier-score');
const averagePlaceOption = lookupSort.querySelector('[value="average-place"]');
const sortByScope = { augments: 'tier-score', compositions: 'tier-score' };
const minimumScores = { augments: 3, compositions: 3, items: 3 };
for (const type of Object.keys(itemTypeLabels)) {
  if (type === 'all') continue;
  sortByScope[`items:${type}`] = 'tier-score';
  minimumScores[`items:${type}`] = 0;
}
const lookupPreferencesKey = 'tft-tactics-lookup-v1';
const tierPoints = { S: 4, A: 3, B: 2, C: 1 };
const forms = { review: $('#review-form'), note: $('#note-form'), economy: $('#economy-form') };
const notesKey = 'tft-tactics-review-notes-v1';
const defaultPageSize = 18;

let catalog = {};
let guide = {};
let entries = [];
let lookupReady = false;
let category = 'all';
let augmentTier = 'all';
let unitCost = 'all';
let itemType = 'all';
let visibleCount = defaultPageSize;
let matches = [];
let skipped = 0;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function link(name, url) {
  const anchor = element('a', 'external', name);
  anchor.href = url;
  anchor.target = '_blank';
  anchor.rel = 'noreferrer';
  return anchor;
}

function metric(label, value) {
  const cell = element('div', 'metric');
  cell.append(element('span', '', label), element('strong', '', value));
  return cell;
}

function row(label, content) {
  const field = element('div', 'detail-row');
  field.append(element('h3', '', label), typeof content === 'string' ? element('p', '', content) : content);
  return field;
}

function plainDescription(text) {
  return text?.replace(/<br\s*\/?>(\s*)/gi, '\n').replace(/<[^>]*>/g, '').replace(/\r/g, '').trim();
}

function normalize(text) {
  return text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/[’']/g, '')
    .replace(/(?<=\p{L})\/(?=\p{L})/gu, '').trim();
}

function shortName(id) {
  return id?.replace(/^(?:TFT(?:Set)?\d+_|DA_(?:19_)?)/i, '').replace(/19$/, '').replace(/([a-z])([A-Z])/g, '$1 $2').replaceAll('_', ' ') || 'Unknown';
}

function icon(entry, fallback) {
  const box = element('span', `entry-icon icon-${entry.category ?? 'champions'}`, fallback ?? entry.name.slice(0, 2));
  box.setAttribute('aria-hidden', 'true');
  if (entry.icon) {
    const image = document.createElement('img');
    image.alt = '';
    image.loading = 'lazy';
    image.addEventListener('error', () => image.remove(), { once: true });
    image.src = entry.icon;
    box.append(image);
  }
  return box;
}

function suggestedCompLinks(compIds) {
  const results = element('div', 'chips');
  for (const comp of guide.compositions.filter(record => compIds.includes(record.id))) {
    const button = element('button', 'chip', comp.name);
    button.type = 'button';
    button.addEventListener('click', () => {
      const entry = entries.find(record => record.category === 'compositions' && record.id === comp.id);
      if ((entry?.tierScore?.value ?? 0) < (minimumScores.compositions ?? 0)) delete minimumScores.compositions;
      setCategory('compositions', { query: comp.name, entryId: comp.id, entryCategory: 'compositions' });
    });
    results.append(button);
  }
  return results;
}

function unitTraitButtons(entry, body) {
  const buttons = element('div', 'chips');
  for (const trait of entry.unitTraits) {
    const button = element('button', 'chip', trait);
    button.type = 'button';
    button.setAttribute('aria-label', `${trait}, show matching units`);
    button.addEventListener('click', () => {
      const listBackButton = lookupBackButton(entry, body);
      setUnitCost('all');
      unitTrait.value = trait;
      setCategory('champions', { query: '', listBackButton });
      listBackButton.focus();
    });
    buttons.append(button);
  }
  return buttons;
}

function addSourceLine(parent, text, sources) {
  const line = element('p', 'provenance', text);
  for (const source of sources) line.append(link(source.name, source.url));
  parent.append(line);
}

function unitStrip(units, onSelect) {
  const strip = element('div', 'unit-strip');
  for (const unit of units) {
    const tile = onSelect ? element('button', 'unit-token chip') : element('span', 'unit-token');
    tile.append(icon(unit), element('span', '', unit.name));
    if (onSelect) {
      tile.type = 'button';
      tile.addEventListener('click', () => onSelect(unit));
    }
    strip.append(tile);
  }
  return strip;
}

function regularTraitTier(index) {
  return ['bronze', 'silver'][index] ?? 'gold';
}

function traitBreakpoints(tiers) {
  const list = element('dl', 'trait-breakpoints');
  let regularIndex = 0;
  for (const { requirement, effect, prismatic } of tiers) {
    const tier = element('div');
    const label = element('dt', '', requirement);
    label.dataset.traitTier = prismatic ? 'prismatic' : regularTraitTier(regularIndex);
    if (prismatic) label.append(element('span', 'prismatic-label', 'Prismatic'));
    else regularIndex++;
    tier.append(label, element('dd', '', effect));
    list.append(tier);
  }
  return list;
}

function addTraitSources(parent, effect) {
  addSourceLine(parent, 'Set 19 trait effects', effect.sources.map(key => guide.sources[key]));
}

function renderTraitThresholds(container, tiers) {
  const regular = tiers.filter(tier => !tier.prismatic).map(tier => tier.requirement);
  const prismatic = tiers.filter(tier => tier.prismatic).map(tier => tier.requirement);
  const units = regular.length && regular.every(requirement => /^\d+ units?$/.test(requirement));
  const stars = regular.length && regular.every(requirement => /^\d+ total stars$/.test(requirement));
  container.replaceChildren();
  if (regular.length) {
    const summary = element('span', 'regular-thresholds');
    for (const [index, requirement] of regular.entries()) {
      if (index > 0) summary.append(units || stars ? '/' : ' · ');
      const threshold = element('span', '', units || stars ? requirement.split(' ')[0] : requirement);
      threshold.dataset.traitTier = regularTraitTier(index);
      summary.append(threshold);
    }
    if (stars) summary.append(' total stars');
    container.append(summary);
  }
  for (const requirement of prismatic) {
    container.append(element('span', 'prismatic-threshold', `Prismatic · ${requirement}`));
  }
}

function renderUnitTraitDetails(name) {
  const panel = $('#unit-trait-details');
  const trait = name && catalog.traits.find(entry => entry.name === name);
  const effect = trait && guide.traitEffects?.[trait.id];
  panel.hidden = !effect;
  if (panel.dataset.trait === name) return;
  panel.dataset.trait = name;

  const content = $('#unit-trait-content');
  content.replaceChildren();
  $('#unit-trait-title').textContent = effect ? trait.name : '';
  renderTraitThresholds($('#unit-trait-thresholds'), effect?.tiers ?? []);
  if (!effect) return;

  panel.open = true;
  if (effect.summary) content.append(element('p', '', effect.summary));
  content.append(traitBreakpoints(effect.tiers));
  addTraitSources(content, effect);
}

function lookupBackButton(entry, body) {
  const origin = {
    category, query: search.value, visibleCount, unitCost, trait: unitTrait.value,
    entryId: entry.id, entryCategory: entry.category,
    backButton: body?.querySelector('.lookup-back'),
    listBackButton: lookupReturn.firstElementChild,
  };
  const button = element('button', 'button secondary lookup-back', `Back to ${entry.name}`);
  button.type = 'button';
  button.addEventListener('click', () => {
    setUnitCost(origin.unitCost);
    unitTrait.value = origin.trait;
    setCategory(origin.category, origin);
  });
  return button;
}

function openUnitFromTrait(unit, trait) {
  const backButton = lookupBackButton(trait);
  setUnitCost('all');
  unitTrait.value = '';
  setCategory('champions', { query: unit.name, entryId: unit.id, entryCategory: 'champions', backButton });
}

function appendComp(body, comp) {
  if (comp.opening) body.append(row('When it fits', comp.opening));
  const units = comp.units.map(name => catalog.champions?.find(entry => entry.name === name) ?? { name });
  const boardSource = guide.ratingSnapshot?.sources[comp.boardSource];
  body.append(row(boardSource ? `Core units from ${boardSource.name}` : 'Core units', unitStrip(units)));
  if (comp.traits.length) body.append(row('Traits', comp.traits.join(', ')));
  if (comp.items?.length) {
    const list = element('ul', 'plain-list');
    for (const item of comp.items) list.append(element('li', '', `${item.unit}: ${item.names.join(', ')}`));
    body.append(row('Core items', list));
  }

  if (comp.source) {
    const source = guide.sources[comp.source];
    const hasSnapshot = guide.ratingSnapshot?.compositions?.[comp.id];
    const editorial = !hasSnapshot && comp.editorial;
    const author = editorial ? `Guide rating ${editorial.rating} by ${source.name}` : 'Starter guide';
    const guideName = editorial?.name && editorial.name !== comp.name ? ` (${editorial.name})` : '';
    addSourceLine(body, `${author}${guideName} • Patch ${comp.patch ?? guide.patch}`, [source]);
  }
  if (comp.stats) {
    const { stats } = comp;
    const sample = guide.statistics;
    const metrics = element('div', 'metrics');
    metrics.append(metric('Avg. place', stats.average.toFixed(2)), metric('Top 4', `${stats.top4}%`), metric('Win', `${stats.win}%`));
    const source = guide.sources[sample.source];
    const dataTier = stats.dataTier ? `Data tier ${stats.dataTier} • ` : '';
    body.append(row(`${source.name} ranked snapshot`, metrics));
    addSourceLine(body, `${dataTier}Patch ${sample.patch} • ${sample.region} • ${sample.rank} • ${number.format(stats.boards)} boards • ${sample.window} • Source updated ${dateTime.format(new Date(sample.updatedAt))}`, [source]);
  }
}

function scoreRatings(ratings) {
  const points = ratings.map(({ tier }) => tierPoints[tier]).filter(Number.isFinite);
  if (!points.length) return;
  return { value: points.reduce((total, point) => total + point, 0) / points.length, count: points.length };
}

function lookupEntryKey(entry) {
  return `${entry.category}:${entry.id}`;
}

function buildEntry(entry, showTierScore) {
  const details = element('details', 'entry');
  details.dataset.entryKey = lookupEntryKey(entry);
  details.open = expandedLookupEntries.has(details.dataset.entryKey);
  const summary = document.createElement('summary');
  const heading = element('span', 'entry-heading');
  const usage = guide.augments[entry.id];
  const disabledSource = guide.sources[guide.disabledAugments?.[entry.id]];
  const traitEffect = entry.category === 'traits' ? guide.traitEffects?.[entry.id] : undefined;
  const { ratings, tierScore } = entry;
  const info = [categories[entry.category], itemTypeLabels[entry.itemType], entry.augmentTier ?? usage?.tier,
    entry.cost ? `${entry.cost} gold` : entry.plan, disabledSource && 'Temporarily disabled'].filter(Boolean);
  const title = element('strong', '', entry.name);
  if (traitEffect) {
    const traitTitle = element('span', 'trait-title');
    const thresholds = element('span', 'trait-thresholds');
    renderTraitThresholds(thresholds, traitEffect.tiers);
    traitTitle.append(title, thresholds);
    heading.append(traitTitle);
  } else {
    heading.append(title);
  }
  heading.append(element('span', '', info.join(' / ')));
  summary.append(icon(entry, entry.category === 'compositions' ? '▦' : undefined), heading);
  if (showTierScore || entry.stats || usage?.rating || ratings.length) {
    const ratingStack = element('span', 'entry-rating-stack');
    if (showTierScore || entry.stats) {
      const score = element('span', 'entry-score');
      if (showTierScore) {
        const label = tierScore ? `Tier score · ${tierScore.count} ${tierScore.count === 1 ? 'source' : 'sources'}` : 'Tier score';
        score.append(element('strong', '', tierScore ? `${tierScore.value.toFixed(2)} / 4` : '—'), element('span', '', label));
      } else {
        score.append(element('strong', '', entry.stats.average.toFixed(2)), element('span', '', 'Avg. place'));
      }
      ratingStack.append(score);
    }
    if (usage?.rating) ratingStack.append(element('span', 'entry-rating', usage.rating));
    for (const { name, tier } of ratings) {
      const rating = element('span', 'source-rating');
      const grade = element('strong', 'source-grade', tier);
      grade.dataset.grade = tier;
      grade.setAttribute('aria-label', tier === 'X' ? 'Tier X, Situational' : `Tier ${tier}`);
      rating.append(element('span', '', name), grade);
      ratingStack.append(rating);
    }
    summary.append(ratingStack);
  }
  summary.append(element('span', 'chevron', '⌄'));
  details.append(summary);

  const body = element('div', 'entry-body');
  const description = plainDescription(entry.description);
  if (entry.category === 'compositions') {
    appendComp(body, entry);
  } else {
    const traitMembers = entry.category === 'traits' && guide.unitTraits
      ? catalog.champions.filter(unit => guide.unitTraits[unit.id]?.includes(entry.name))
      : undefined;
    if (description) body.append(row('Effect', description));
    if (entry.unitTraits?.length) body.append(row('Traits', unitTraitButtons(entry, body)));
    if (traitMembers) {
      const roster = traitMembers.length ? unitStrip(traitMembers, unit => openUnitFromTrait(unit, entry)) : 'No units listed in this catalog.';
      body.append(row('Units', roster));
    }
    if (!description && traitEffect?.summary) body.append(row('Effect', traitEffect.summary));
    if (traitEffect) body.append(row('Breakpoints', traitBreakpoints(traitEffect.tiers)));
    if (disabledSource) {
      addSourceLine(body, `Unavailable on patch ${guide.patch}`, [disabledSource]);
    } else if (usage) {
      body.append(row('When it fits', usage.conditions));
      if (usage.comps.length) body.append(row('Common pairings', suggestedCompLinks(usage.comps)));
      addSourceLine(body, `Usage assessment by TFT Tactics • Patch ${guide.patch}`, [
        guide.sources.setReference,
        guide.sources.academy,
      ]);
      if (usage.editorial) {
        const source = guide.sources[usage.editorial.source];
        addSourceLine(body, `Guide rating ${usage.editorial.rating} by ${source.name} • ${usage.editorial.version}`, [source]);
      }
    } else if (entry.category === 'augments') {
      addSourceLine(body, 'See the current expert tier list and comp guides for context.', [guide.sources.academy, guide.sources.dataTft]);
    } else {
      const compIds = guide.compositions.filter(comp => comp.units.includes(entry.name) || comp.traits.includes(entry.name) ||
        comp.items?.some(item => item.names.includes(entry.name))).map(comp => comp.id);
      if (compIds.length) body.append(row('Related comps', suggestedCompLinks(compIds)));
      const sources = [guide.sources.riot, guide.sources.tacticsTools];
      if (entry.unitTraits?.length || traitMembers) sources.push(guide.sources.unitReference);
      addSourceLine(body, `Data Dragon ${catalog.version}`, sources);
      if (traitEffect) addTraitSources(body, traitEffect);
    }
  }
  for (const { name, tier, patch, scope, url, title, capturedOn } of ratings) {
    const tierLabel = tier === 'X' ? 'Tier X (Situational)' : `Tier ${tier}`;
    const sourceScope = scope ? ` • ${scope}` : '';
    const linkName = title && title !== entry.name ? `${name} · ${title}` : name;
    addSourceLine(body, `${tierLabel} • Patch ${patch}${sourceScope} • Snapshot ${capturedOn ?? guide.ratingSnapshot.capturedOn}`, [{ name: linkName, url }]);
  }
  if (description) addSourceLine(body, `Effect from Data Dragon ${catalog.version}`, [guide.sources.riot]);
  details.append(body);
  return details;
}

function lookupRatingScope() {
  return category === 'items' && itemType !== 'all' ? `items:${itemType}` : category;
}

function lookupBrowsingScope() {
  if (category === 'augments') return `augments:${augmentTier}`;
  if (category === 'items') return `items:${itemType}`;
  return category;
}

function renderItemGroups(container, results) {
  for (const [type, label] of Object.entries(itemTypeLabels)) {
    const items = results.filter(entry => entry.itemType === type);
    if (!items.length) continue;
    const group = element('section', 'results item-group');
    const heading = element('h3', '', label);
    heading.id = `item-group-${type}`;
    group.setAttribute('aria-labelledby', heading.id);
    group.append(heading, ...items.map(entry => buildEntry(entry, true)));
    container.append(group);
  }
}

function renderLookup(append = false, navigation) {
  if (!lookupReady) return;
  const showComps = category === 'compositions';
  const scope = lookupRatingScope();
  const groupItems = scope === 'items';
  if (!append || groupItems) syncExpandedLookupEntries(lookupResults.querySelectorAll('details[data-entry-key]'));
  const sort = groupItems ? 'tier-score' : sortByScope[scope];
  const minimum = minimumScores[scope] ?? 0;
  lookupSort.closest('label').hidden = groupItems;
  lookupSort.value = sort ?? 'name';
  minimumTierScore.value = String(minimum);
  const byTierScore = sort === 'tier-score';
  const byAveragePlace = showComps && sort === 'average-place';
  $('#lookup-rating-controls').hidden = !sort;
  $('#tier-score-note').hidden = !byTierScore;
  $('#average-place-note').hidden = !byAveragePlace;
  augmentFilters.hidden = category !== 'augments' || !guide.augmentTiers;
  const rarity = augmentFilters.hidden ? 'all' : augmentTier;
  unitFilters.hidden = category !== 'champions';
  unitTraitFilter.hidden = unitFilters.hidden || unitTrait.options.length < 2;
  itemFilters.hidden = category !== 'items';
  const selectedItemType = itemFilters.hidden ? 'all' : itemType;
  const trait = unitTraitFilter.hidden ? '' : unitTrait.value;
  if (!append) renderUnitTraitDetails(trait);
  const query = normalize(search.value);
  const filtered = entries.filter(entry => (category === 'all' || entry.category === category) &&
    (rarity === 'all' || entry.augmentTier === rarity) &&
    (selectedItemType === 'all' || entry.itemType === selectedItemType) &&
    (category !== 'champions' || unitCost === 'all' || String(entry.cost) === unitCost) &&
    (!trait || entry.unitTraits?.includes(trait)) &&
    (entry.tierScore?.value ?? 0) >= minimum &&
    query.split(/\s+/).every(word => entry.searchText.includes(word)));
  const quick = !query && category === 'all';
  const results = quick ? filtered.filter(entry => guide.augments[entry.id] || (entry.category === 'compositions' && entry.source)) : filtered;
  if (byTierScore) {
    results.sort((a, b) => (b.tierScore?.value ?? 0) - (a.tierScore?.value ?? 0));
  } else if (byAveragePlace) {
    results.sort((a, b) => (a.stats?.average ?? Number.MAX_VALUE) - (b.stats?.average ?? Number.MAX_VALUE));
  } else if (query && !sort) {
    results.sort((a, b) => Number(b.searchName.startsWith(query)) - Number(a.searchName.startsWith(query)));
  }
  $('#results-title').textContent = quick ? 'Quick picks' : 'Search results';
  $('#results-count').textContent = `${number.format(results.length)} ${results.length === 1 ? 'entry' : 'entries'}`;
  const container = lookupResults;
  const more = $('#more');
  const start = append ? container.children.length : 0;
  if (!append || groupItems) container.replaceChildren();
  if (!results.length) container.append(element('p', 'empty', 'No matches. Try a shorter name or a different filter.'));
  if (groupItems) {
    renderItemGroups(container, results);
    more.hidden = true;
    return;
  }

  const openIndex = navigation?.entryId
    ? results.findIndex(entry => entry.id === navigation.entryId && entry.category === navigation.entryCategory)
    : -1;
  const lastExpandedIndex = results.findLastIndex(entry => expandedLookupEntries.has(lookupEntryKey(entry)));
  if (lastExpandedIndex >= visibleCount) visibleCount = Math.ceil((lastExpandedIndex + 1) / defaultPageSize) * defaultPageSize;
  if (openIndex >= visibleCount) visibleCount = openIndex + 1;
  const limit = showComps ? results.length : visibleCount;
  container.append(...results.slice(start, limit).map(entry => buildEntry(entry, byTierScore)));
  more.hidden = results.length <= limit;
  const card = container.children[openIndex];
  if (card) {
    if (navigation.backButton) card.querySelector('.entry-body').prepend(navigation.backButton);
    card.open = true;
    card.querySelector('summary').focus();
  }
}

function setCategory(value, navigation) {
  const switched = value !== category;
  const restoreScroll = switched && !navigation && lookupReady && !lookupView.hidden;
  if (switched) {
    saveLookupScrollPosition();
    saveLookupPreference('category', value);
  }
  category = value;
  if (typeof navigation?.query === 'string') {
    search.value = navigation.query;
    saveLookupQuery();
  } else if (switched) {
    search.value = lookupQueries.get(lookupBrowsingScope()) ?? '';
  }
  visibleCount = navigation?.visibleCount ?? defaultPageSize;
  const listBackButton = navigation?.listBackButton;
  lookupReturn.replaceChildren(...(listBackButton ? [listBackButton] : []));
  lookupReturn.hidden = !listBackButton;
  if (value === 'compositions') lookupSort.append(averagePlaceOption);
  else averagePlaceOption.remove();
  for (const button of lookupTabs.querySelectorAll('button')) button.setAttribute('aria-pressed', String(button.dataset.category === value));
  if (restoreScroll) renderLookupAtSavedPosition();
  else renderLookup(false, navigation);
}

function restoreLookupPreferences() {
  try {
    for (const type of Object.keys(sortByScope)) {
      const sort = localStorage.getItem(`${lookupPreferencesKey}:${type}:sort`);
      const validSort = [...lookupSort.options].some(option => option.value === sort &&
        (option !== averagePlaceOption || type === 'compositions'));
      if (validSort) sortByScope[type] = sort;
    }

    for (const type of Object.keys(minimumScores)) {
      const minimum = localStorage.getItem(`${lookupPreferencesKey}:${type}:minimum`);
      if ([...minimumTierScore.options].some(option => option.value === minimum)) minimumScores[type] = Number(minimum);
    }

    const savedCategory = localStorage.getItem(`${lookupPreferencesKey}:category`);
    if (savedCategory === 'all' || Object.hasOwn(categories, savedCategory)) category = savedCategory;
    setAugmentTier(localStorage.getItem(`${lookupPreferencesKey}:augments:rarity`));
    setItemType(localStorage.getItem(`${lookupPreferencesKey}:items:type`));
    const savedExpandedEntries = JSON.parse(localStorage.getItem(`${lookupPreferencesKey}:expanded-entries`) ?? '[]');
    if (Array.isArray(savedExpandedEntries)) {
      for (const key of savedExpandedEntries) if (typeof key === 'string') expandedLookupEntries.add(key);
    }
  } catch {
    // Ignore preferences the browser could not read or parse.
  }
  migrateLookupBrowsingPreferences();
  restoreLookupQueries();
  setCategory(category);
}

function saveLookupPreference(name, value) {
  try {
    localStorage.setItem(`${lookupPreferencesKey}:${name}`, value);
  } catch {
    // Keep the current selection in memory if browser storage is unavailable.
  }
}

function syncExpandedLookupEntries(cards) {
  let changed = false;
  for (const card of cards) {
    const key = card.dataset.entryKey;
    if (!key || card.open === expandedLookupEntries.has(key)) continue;
    if (card.open) expandedLookupEntries.add(key);
    else expandedLookupEntries.delete(key);
    changed = true;
  }
  if (changed) saveLookupPreference('expanded-entries', JSON.stringify([...expandedLookupEntries]));
}

function saveLookupScrollPosition() {
  if (!lookupReady || lookupView.hidden) return;
  const scope = lookupBrowsingScope();
  const position = { category, scope, query: search.value, top: Math.max(0, window.scrollY), visibleCount };
  const tabsBounds = lookupTabBar.getBoundingClientRect();
  const readingTop = tabsBounds.top <= 0 ? Math.max(0, tabsBounds.bottom) : 0;
  for (const card of lookupResults.querySelectorAll('details[data-entry-key]')) {
    const bounds = card.getBoundingClientRect();
    if (bounds.top > readingTop || bounds.bottom <= readingTop) continue;
    position.anchor = { key: card.dataset.entryKey, offset: readingTop - bounds.top, belowTabs: readingTop > 0 };
    break;
  }
  lookupScrollPositions.set(scope, position);
  saveLookupPreference(`${scope}:scroll-position`, JSON.stringify(position));
}

function readLookupScrollPosition() {
  const scope = lookupBrowsingScope();
  if (lookupScrollPositions.has(scope)) return lookupScrollPositions.get(scope);
  try {
    const saved = localStorage.getItem(`${lookupPreferencesKey}:${scope}:scroll-position`) ??
      (scope === category ? localStorage.getItem(`${lookupPreferencesKey}:scroll-position`) : null);
    const position = JSON.parse(saved ?? 'null');
    if (position?.category === category) lookupScrollPositions.set(scope, position);
    return position;
  } catch {
    return null;
  }
}

function canRestoreLookupScroll(position) {
  return !lookupView.hidden && Number.isFinite(position?.top) && position.top >= 0 &&
    position.category === category &&
    (!position.scope || position.scope === category || position.scope === lookupBrowsingScope()) &&
    position.query === search.value;
}

function restoreLookupResultCount(position) {
  if (canRestoreLookupScroll(position) && Number.isSafeInteger(position.visibleCount)) {
    visibleCount = Math.max(visibleCount, Math.min(position.visibleCount, entries.length));
  }
}

function restoreLookupScrollPosition(position) {
  if (!canRestoreLookupScroll(position)) return;
  const { anchor } = position;
  let top = position.top;
  if (typeof anchor?.key === 'string' && Number.isFinite(anchor.offset) && anchor.offset >= 0) {
    const card = [...lookupResults.querySelectorAll('details[data-entry-key]')]
      .find(card => card.dataset.entryKey === anchor.key);
    if (card) {
      const bounds = card.getBoundingClientRect();
      const readingTop = anchor.belowTabs ? lookupTabBar.getBoundingClientRect().height : 0;
      top = window.scrollY + bounds.top + Math.min(anchor.offset, Math.max(0, bounds.height - 1)) - readingTop;
    }
  }
  window.scrollTo(0, top);
}

function renderLookupAtSavedPosition() {
  const position = readLookupScrollPosition();
  restoreLookupResultCount(position);
  renderLookup();
  if (canRestoreLookupScroll(position)) restoreLookupScrollPosition(position);
  else window.scrollTo(0, 0);
}

function moveLookupPreference(from, to) {
  const oldKey = `${lookupPreferencesKey}:${from}`;
  const value = localStorage.getItem(oldKey);
  if (value === null) return;
  const key = `${lookupPreferencesKey}:${to}`;
  if (localStorage.getItem(key) === null) localStorage.setItem(key, value);
  localStorage.removeItem(oldKey);
}

function migrateLookupBrowsingPreferences() {
  try {
    const scopes = { augments: `augments:${augmentTier}`, items: `items:${itemType}` };
    for (const [type, scope] of Object.entries(scopes)) {
      moveLookupPreference(`${type}:query`, `${scope}:query`);
      moveLookupPreference(`${type}:scroll-position`, `${scope}:scroll-position`);
    }
    moveLookupPreference('query', `${lookupBrowsingScope()}:query`);
    const oldPosition = JSON.parse(localStorage.getItem(`${lookupPreferencesKey}:scroll-position`) ?? 'null');
    if (Object.hasOwn(scopes, oldPosition?.category)) {
      moveLookupPreference('scroll-position', `${scopes[oldPosition.category]}:scroll-position`);
    }
  } catch {
    // Keep older preferences if they could not be migrated.
  }
}

function restoreLookupQueries() {
  try {
    const scopes = ['all', ...Object.keys(categories).filter(type => type !== 'augments' && type !== 'items'),
      ...augmentTierButtons.map(button => `augments:${button.dataset.augmentTier}`),
      ...Object.keys(itemTypeLabels).map(type => `items:${type}`)];
    for (const scope of scopes) {
      const query = localStorage.getItem(`${lookupPreferencesKey}:${scope}:query`);
      if (query !== null) lookupQueries.set(scope, query.slice(0, search.maxLength));
    }
  } catch {
    // Keep any queries already restored if browser storage is unavailable.
  }
  search.value = lookupQueries.get(lookupBrowsingScope()) ?? '';
}

function saveLookupQuery() {
  const scope = lookupBrowsingScope();
  lookupQueries.set(scope, search.value);
  saveLookupPreference(`${scope}:query`, search.value);
}

function setAugmentTier(value) {
  augmentTier = augmentTierButtons.some(button => button.dataset.augmentTier === value) ? value : 'all';
  for (const button of augmentTierButtons) button.setAttribute('aria-pressed', String(button.dataset.augmentTier === augmentTier));
}

function setUnitCost(value) {
  unitCost = value;
  for (const button of unitFilters.querySelectorAll('button')) button.setAttribute('aria-pressed', String(button.dataset.unitCost === value));
}

function setItemType(value) {
  itemType = Object.hasOwn(itemTypeLabels, value) ? value : 'all';
  for (const button of itemTypeButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.itemType === itemType));
  }
}

function classifyItem(id, completedIds) {
  if (/^DA_(?:Component_(?:Spatula|FryingPan)|Tacticians(?:Cape|Crown|Shield))$/.test(id)) return 'spatula';
  if (id.startsWith('DA_Component_')) return 'components';
  if (id.endsWith('_Emblem') || id.startsWith('TFT_Emblem_')) return 'emblems';
  if (/^DA_(?:Item_)?Artifact_/.test(id)) return 'artifacts';
  if (id.endsWith('Radiant')) return 'radiant';
  return completedIds.has(id) ? 'completed' : 'other';
}

async function getJson(path, options) {
  const response = await fetch(path, options);
  const body = await response.json();
  if (!response.ok) throw new Error(body?.error ?? 'The request could not be completed.');
  return body;
}

async function loadLookup() {
  const position = readLookupScrollPosition();
  try {
    [catalog, guide] = await Promise.all([getJson('./data/catalog.json'), getJson('./data/guides.json')]);
    const guideMatchesCatalog = catalog.version === guide.catalogVersion;
    if (!guideMatchesCatalog) {
      guide.augments = {};
      delete guide.augmentTiers;
      delete guide.disabledAugments;
      delete guide.unitTraits;
      delete guide.traitEffects;
      delete guide.ratingSnapshot?.augments;
      delete guide.ratingSnapshot?.items;
    }
    const snapshot = guide.ratingSnapshot;
    // In Set 19, standard completed items have a matching Radiant item ID.
    const completedIds = new Set(catalog.items
      .filter(({ id }) => id.endsWith('Radiant'))
      .map(({ id }) => id.replace(/_?Radiant$/, '')));
    for (const [type, title] of Object.entries(categories)) {
      for (const entry of (type === 'compositions' ? guide.compositions : catalog[type])) {
        const searchName = normalize(entry.name);
        const ratings = Object.entries(snapshot?.[type]?.[entry.id] ?? {}).map(([key, value]) => {
          const source = snapshot.sources[key];
          const rating = typeof value === 'string' ? { tier: value } : value;
          return { name: source.name, patch: source.patch, ...source[type], ...rating };
        });
        const aliases = ratings.map(rating => rating.title);
        const searchText = normalize([entry.name, title, ...aliases, ...(entry.units ?? []), ...(entry.traits ?? []),
          ...(entry.items ?? []).flatMap(item => item.names)].join(' '));
        const tier = type === 'augments' ? guide.augmentTiers?.[entry.id] : undefined;
        const unitTraits = type === 'champions' ? guide.unitTraits?.[entry.id] : undefined;
        const itemType = type === 'items' ? classifyItem(entry.id, completedIds) : undefined;
        entries.push({ ...entry, category: type, searchName, searchText, augmentTier: tier, unitTraits, itemType,
          ratings, tierScore: scoreRatings(ratings) });
      }
    }
    entries.sort((a, b) => a.name.localeCompare(b.name, 'en'));
    const traits = [...new Set(entries.flatMap(entry => entry.unitTraits ?? []))].sort((a, b) => a.localeCompare(b, 'en'));
    for (const trait of traits) unitTrait.add(new Option(trait, trait));
    $('#catalog-version').textContent = guideMatchesCatalog ? `Set ${guide.set} / Patch ${guide.patch}` : `Data Dragon ${catalog.version}`;
    const sources = $('#sources');
    for (const key of ['riot', 'tacticsTools', 'academy', 'dataTft', 'metaTft', 'pivot']) {
      const source = guide.sources[key];
      const item = element('li');
      item.append(link(source.name, source.url));
      sources.append(item);
    }
    $('#source-note').textContent = `Catalog ${catalog.version}, synced ${date.format(new Date(catalog.fetchedAt))}. Guide patches and sample scopes appear on each card.`;
    lookupReady = true;
    restoreLookupResultCount(position);
    renderLookup();
    if (canRestoreLookupScroll(position)) requestAnimationFrame(() => restoreLookupScrollPosition(position));
  } catch {
    $('#results').replaceChildren(element('p', 'empty', 'The catalog could not load. Reload this page or rebuild the Data Dragon snapshot.'));
  }
}

function renderRoute() {
  const route = ['lookup', 'review', 'economy'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'lookup';
  for (const view of document.querySelectorAll('.view')) view.hidden = view.id !== route;
  for (const anchor of document.querySelectorAll('nav a')) {
    if (anchor.hash === `#${route}`) anchor.setAttribute('aria-current', 'page');
    else anchor.removeAttribute('aria-current');
  }
}

function catalogEntry(type, id) {
  return catalog[type]?.find(entry => entry.id === id);
}

function formatDate(value) {
  const timestamp = new Date(value);
  return value && Number.isFinite(timestamp.getTime()) ? date.format(timestamp) : 'Unknown date';
}

function matchCard(match) {
  const details = element('details', 'entry');
  const summary = document.createElement('summary');
  const placement = element('span', match.placement <= 4 ? 'entry-icon finish top-four' : 'entry-icon finish', `#${match.placement}`);
  const heading = element('span', 'entry-heading');
  const withItems = match.units.filter(unit => unit.items.length);
  const anchors = (withItems.length ? withItems : match.units).slice(0, 3);
  const names = anchors.map(unit => catalogEntry('champions', unit.id)?.name || unit.name || shortName(unit.id));
  heading.append(element('strong', '', names.join(' / ') || 'Final board'), element('span', '', `${formatDate(match.playedAt)} / ${match.queue}`));
  summary.append(placement, heading, element('span', 'chevron', '⌄'));
  details.append(summary);
  const body = element('div', 'entry-body');
  const stats = element('div', 'metrics');
  stats.append(metric('Final level', match.level ?? '—'), metric('Gold left', match.gold ?? '—'), metric('Last round', match.round ?? '—'));
  body.append(stats);
  const units = element('ul', 'plain-list match-units');
  for (const unit of match.units) {
    const champion = catalogEntry('champions', unit.id) ?? { name: unit.name || shortName(unit.id) };
    const line = element('li');
    const loadout = element('div');
    loadout.append(element('strong', '', `${champion.name}${unit.stars ? ` (${unit.stars}★)` : ''}`));
    const items = unit.items.map(id => catalogEntry('items', id)?.name || shortName(id));
    if (items.length) loadout.append(element('p', '', items.join(', ')));
    line.append(icon(champion), loadout);
    units.append(line);
  }
  if (match.units.length) body.append(row('Final board', units));
  if (match.traits.length) body.append(row('Active traits', match.traits.map(trait => `${catalogEntry('traits', trait.id)?.name ?? shortName(trait.id)} ${trait.units}`).join(', ')));
  if (match.augments.length) body.append(row('Augments', match.augments.map(id => catalogEntry('augments', id)?.name ?? shortName(id)).join(', ')));
  const set = match.set ? ` / Set ${match.set}` : '';
  addSourceLine(body, `NA / ${match.queue}${set} / ${match.version ?? 'Version unavailable'}`, [
    { name: 'Riot match history', url: 'https://developer.riotgames.com/apis#tft-match-v1' },
  ]);
  const writeNote = element('button', 'button secondary', 'Add review note');
  writeNote.type = 'button';
  writeNote.addEventListener('click', () => {
    $('#note-match').value = match.id;
    $('#note').focus();
  });
  body.append(writeNote);
  details.append(body);
  return details;
}

function renderMatches() {
  const queue = $('#queue').value;
  const selected = matches.filter(match => match.queue === queue);
  const stats = $('#review-stats');
  const average = selected.reduce((total, match) => total + match.placement, 0) / selected.length;
  const top4 = selected.filter(match => match.placement <= 4).length / selected.length;
  stats.replaceChildren(metric('NA sample', selected.length), metric('Avg. place', selected.length ? average.toFixed(2) : '—'),
    metric('Top 4', selected.length ? `${Math.round(top4 * 100)}%` : '—'));
  $('#matches').replaceChildren(...(selected.length ? selected.map(matchCard) : [element('p', 'empty', `No ${queue.toLowerCase()} games in this import.`)]));
  const message = $('#review-message');
  message.textContent = skipped ? `${skipped} games had incomplete results.` : '';
  message.hidden = skipped === 0;
}

async function importMatches(event) {
  event.preventDefault();
  const button = forms.review.querySelector('button[type=submit]');
  const message = $('#review-message');
  button.disabled = true;
  message.hidden = false;
  message.textContent = 'Importing recent matches from Riot…';
  try {
    const review = await getJson('/api/review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ riotId: $('#riot-id').value }),
    });
    matches = review.matches;
    skipped = review.skipped;
    const select = $('#note-match');
    select.options.length = 1;
    for (const match of matches) select.add(new Option(`${formatDate(match.playedAt)} / #${match.placement} / ${match.queue}`, match.id));
    $('#queue').value = matches.length && !matches.some(match => match.queue === 'Ranked') ? 'Normal' : 'Ranked';
    $('#match-review').hidden = false;
    renderMatches();
  } catch (error) {
    message.textContent = error.message;
  } finally {
    button.disabled = false;
  }
}

function readNotes() {
  try {
    const records = JSON.parse(localStorage.getItem(notesKey) ?? '[]');
    return Array.isArray(records) ? records.filter(note => note && typeof note.text === 'string') : [];
  } catch {
    return [];
  }
}

function saveNotes(records) {
  try {
    localStorage.setItem(notesKey, JSON.stringify(records));
    renderNotes();
    return true;
  } catch {
    $('#note-status').textContent = 'This browser could not save the note.';
    return false;
  }
}

function renderNotes() {
  $('#notes').replaceChildren(...readNotes().map((note, index) => {
    const card = element('article', 'panel note-card');
    card.append(element('p', 'provenance', note.match ?? formatDate(note.createdAt)), element('p', 'note-text', note.text));
    const remove = element('button', 'quiet-button', 'Delete note');
    remove.type = 'button';
    remove.addEventListener('click', () => {
      const notes = readNotes();
      const current = notes.findIndex(record => record.createdAt === note.createdAt && record.text === note.text);
      if (current >= 0) notes.splice(current, 1);
      if (saveNotes(notes)) $('#note-status').textContent = 'Note deleted.';
    });
    remove.setAttribute('aria-label', `Delete note ${index + 1}`);
    card.append(remove);
    return card;
  }));
}

function saveNote(event) {
  event.preventDefault();
  const input = $('#note');
  const text = input.value.trim();
  if (!text) {
    $('#note-status').textContent = 'Write a note before saving.';
    return;
  }
  const select = $('#note-match');
  const match = select.value ? select.selectedOptions[0].textContent : undefined;
  if (saveNotes([{ text, match, createdAt: new Date().toISOString() }, ...readNotes()])) {
    input.value = '';
    $('#note-status').textContent = 'Note saved.';
  }
}

function syncEconomyInputs() {
  const fields = forms.economy.elements;
  const cost = levelCosts[fields.level.value];
  $('#xp-cap').textContent = `/ ${cost}`;
  fields.xp.max = cost - 1;
  fields.streakLength.disabled = fields.streakOutcome.value === 'none';
  $('#streak-length').hidden = fields.streakLength.disabled;

  const count = fields.rounds.valueAsNumber;
  if (!Number.isInteger(count) || count < 1 || count > 8) return;
  const rows = $('#fight-outcomes');
  while (rows.rows.length > count) rows.deleteRow(-1);
  for (let index = rows.rows.length; index < count; index++) {
    const fight = rows.insertRow();
    const label = element('th', '', index + 1);
    label.scope = 'row';
    fight.append(label);
    for (const plan of ['Level now', 'Wait']) {
      const choice = document.createElement('select');
      choice.setAttribute('aria-label', `${plan}, fight ${index + 1}`);
      for (const [value, text] of Object.entries(outcomeLabels)) choice.add(new Option(text, value));
      fight.insertCell().append(choice);
    }
  }
}

const outcomeLabels = { win: 'Win', loss: 'Loss', none: 'No bonus' };

function renderTwoFightSummary(input) {
  const section = $('#two-fight-summary');
  section.hidden = input.nowOutcomes.length !== 2;
  if (section.hidden) return;
  const sequences = [['win', 'win'], ['win', 'loss'], ['loss', 'win'], ['loss', 'loss']];
  $('#two-fight-rows').replaceChildren(...sequences.map(sequence => {
    const row = element('tr');
    const label = element('th', '', sequence.map(outcome => outcomeLabels[outcome]).join(' → '));
    label.scope = 'row';
    const plans = comparePlans({ ...input, nowOutcomes: sequence, waitOutcomes: sequence });
    row.append(label, ...plans.map(plan => element('td', '', plan.affordable ? `${plan.balance}g` : 'Unaffordable')));
    return row;
  }));
}

function renderEconomy(event) {
  event?.preventDefault();
  syncEconomyInputs();
  if (!forms.economy.checkValidity()) return;
  const fields = forms.economy.elements;
  const message = $('#economy-message');
  const plans = $('#plans');
  try {
    const choices = [...$('#fight-outcomes').rows].map(row => row.querySelectorAll('select'));
    const input = {
      level: Number(fields.level.value),
      gold: fields.gold.valueAsNumber,
      xp: fields.xp.valueAsNumber,
      nowOutcomes: choices.map(([now]) => now.value),
      waitOutcomes: choices.map(([, wait]) => wait.value),
      streak: {
        outcome: fields.streakOutcome.value,
        length: fields.streakLength.disabled ? 0 : fields.streakLength.valueAsNumber,
      },
      reserve: fields.reserve.valueAsNumber,
    };
    const comparison = comparePlans(input);
    message.hidden = true;
    plans.replaceChildren(...comparison.map((result, index) => {
      const card = element('article', 'panel plan');
      const name = result.wait ? `Wait ${result.wait} ${result.wait === 1 ? 'fight' : 'fights'}` : `Level to ${input.level + 1} now`;
      card.append(element('h2', '', name));
      if (!result.affordable) {
        card.append(element('p', 'muted', `Needs ${result.xpGold} gold for XP. Available at purchase: ${result.balance}.`));
        return card;
      }
      const values = element('div', 'metrics');
      values.append(metric('XP cost', `${result.xpGold}g`), metric('Interest', `+${result.interest}g`), metric('Gold left', `${result.balance}g`));
      card.append(values, element('p', 'refresh-count', `${result.refreshes} paid ${result.refreshes === 1 ? 'refresh' : 'refreshes'} in budget`));
      const timeline = element('details', 'timeline');
      timeline.open = Boolean(plans.children[index]?.querySelector('.timeline')?.open);
      timeline.append(element('summary', '', 'Fight-by-fight income'));
      const list = element('ol', 'plain-list');
      for (const fight of result.timeline) {
        const payout = [`${fight.startingGold}g`];
        if (fight.winGold) payout.push(`${fight.winGold}g win`);
        payout.push(`${fight.baseGold}g base`, `${fight.interest}g interest`);
        if (fight.streakGold) payout.push(`${fight.streakGold}g streak`);
        const item = element('li');
        item.append(element('strong', '', `${outcomeLabels[fight.outcome]} · ${fight.balance}g held`),
          element('span', '', payout.join(' + ')));
        list.append(item);
      }
      timeline.append(list);
      card.append(timeline);
      return card;
    }));
    renderTwoFightSummary(input);
  } catch (error) {
    plans.replaceChildren();
    $('#two-fight-summary').hidden = true;
    message.textContent = error.message;
    message.hidden = false;
  }
}

lookupTabs.addEventListener('click', event => {
  const button = event.target.closest('button[data-category]');
  if (button) setCategory(button.dataset.category);
});
augmentFilters.addEventListener('click', event => {
  const button = event.target.closest('button[data-augment-tier]');
  if (!button || button.dataset.augmentTier === augmentTier) return;
  saveLookupScrollPosition();
  setAugmentTier(button.dataset.augmentTier);
  saveLookupPreference('augments:rarity', augmentTier);
  search.value = lookupQueries.get(lookupBrowsingScope()) ?? '';
  visibleCount = defaultPageSize;
  renderLookupAtSavedPosition();
});
unitFilters.addEventListener('click', event => {
  const button = event.target.closest('button[data-unit-cost]');
  if (!button) return;
  setUnitCost(button.dataset.unitCost);
  visibleCount = defaultPageSize;
  renderLookup();
});
unitTrait.addEventListener('change', () => {
  visibleCount = defaultPageSize;
  renderLookup();
});
itemFilters.addEventListener('click', event => {
  const button = event.target.closest('button[data-item-type]');
  if (!button || button.dataset.itemType === itemType) return;
  saveLookupScrollPosition();
  setItemType(button.dataset.itemType);
  saveLookupPreference('items:type', itemType);
  search.value = lookupQueries.get(lookupBrowsingScope()) ?? '';
  visibleCount = defaultPageSize;
  renderLookupAtSavedPosition();
});
lookupSort.addEventListener('change', () => {
  const scope = lookupRatingScope();
  sortByScope[scope] = lookupSort.value;
  saveLookupPreference(`${scope}:sort`, lookupSort.value);
  visibleCount = defaultPageSize;
  renderLookup();
});
minimumTierScore.addEventListener('change', () => {
  const scope = lookupRatingScope();
  minimumScores[scope] = Number(minimumTierScore.value);
  saveLookupPreference(`${scope}:minimum`, minimumTierScore.value);
  visibleCount = defaultPageSize;
  renderLookup();
});
search.addEventListener('input', () => {
  saveLookupQuery();
  visibleCount = defaultPageSize;
  renderLookup();
});
$('#more').addEventListener('click', () => {
  visibleCount += defaultPageSize;
  renderLookup(true);
});
lookupResults.addEventListener('toggle', event => syncExpandedLookupEntries([event.target]), true);
window.addEventListener('pagehide', () => {
  syncExpandedLookupEntries(lookupResults.querySelectorAll('details[data-entry-key]'));
  saveLookupScrollPosition();
});
window.addEventListener('hashchange', renderRoute);
document.addEventListener('keydown', event => {
  if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey &&
      !event.target.closest?.('input, textarea, select, [contenteditable]') && !$('#lookup').hidden) {
    event.preventDefault();
    search.focus();
  }
});
forms.review.addEventListener('submit', importMatches);
forms.note.addEventListener('submit', saveNote);
$('#queue').addEventListener('change', renderMatches);
forms.economy.addEventListener('change', renderEconomy);
forms.economy.addEventListener('submit', renderEconomy);

renderRoute();
renderNotes();
renderEconomy();
restoreLookupPreferences();
loadLookup();
getJson('./api/status.json').then(({ riotReady, staticSite }) => {
  $('#riot-import').disabled = !riotReady;
  const status = $('#riot-status');
  if (staticSite) {
    status.textContent = 'Match import is available in the local app. You can save review notes here.';
  } else if (riotReady) {
    status.textContent = 'Loads up to 12 recent games and shows NA standard queues.';
  } else {
    status.textContent = 'Riot import needs a server API key. Review notes are ready to use.';
  }
}).catch(() => {
  $('#riot-status').textContent = 'Could not check Riot access.';
});
