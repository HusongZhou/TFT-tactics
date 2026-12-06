import { comparePlans, levelCosts } from './economy.js';

const $ = selector => document.querySelector(selector);
const number = new Intl.NumberFormat('en-US');
const date = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' });
const dateTime = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' });
const categories = { augments: 'Augment', champions: 'Unit', traits: 'Trait', compositions: 'Comp', items: 'Item' };
const search = $('#search');
const itemFilters = $('#item-filters');
const itemTypeButtons = [...itemFilters.querySelectorAll('button[data-item-type]')];
const itemTypeLabels = Object.fromEntries(itemTypeButtons.map(button => [button.dataset.itemType, button.textContent]));
const lookupSort = $('#lookup-sort');
const minimumTierScore = $('#minimum-tier-score');
const sortByScope = {};
const minimumScores = { items: 3 };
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
      search.value = comp.name;
      setCategory('compositions');
      const card = $('#results details');
      if (card) {
        card.open = true;
        card.querySelector('summary').focus();
      }
    });
    results.append(button);
  }
  return results;
}

function addSourceLine(parent, text, sources) {
  const line = element('p', 'provenance', text);
  for (const source of sources) line.append(link(source.name, source.url));
  parent.append(line);
}

function appendComp(body, comp) {
  if (comp.opening) body.append(row('When it fits', comp.opening));
  const champs = element('div', 'unit-strip');
  for (const name of comp.units) {
    const champ = catalog.champions?.find(entry => entry.name === name);
    const tile = element('span', 'unit-token');
    tile.append(icon(champ ?? { name }), element('span', '', name));
    champs.append(tile);
  }
  body.append(row('Core units', champs));
  if (comp.traits.length) body.append(row('Traits', comp.traits.join(', ')));
  if (comp.items?.length) {
    const list = element('ul', 'plain-list');
    for (const item of comp.items) list.append(element('li', '', `${item.unit}: ${item.names.join(', ')}`));
    body.append(row('Core items', list));
  }

  const source = guide.sources[comp.source];
  const author = comp.editorial ? `Guide rating ${comp.editorial.rating} by ${source.name}` : 'Comp guide';
  const guideName = comp.editorial?.name && comp.editorial.name !== comp.name ? ` (${comp.editorial.name})` : '';
  addSourceLine(body, `${author}${guideName} • Patch ${comp.patch ?? guide.patch}`, [source]);
  if (comp.stats) {
    const { stats } = comp;
    const sample = guide.statistics;
    const metrics = element('div', 'metrics');
    metrics.append(metric('Avg. place', stats.average.toFixed(2)), metric('Top 4', `${stats.top4}%`), metric('Win', `${stats.win}%`));
    body.append(row('Ranked snapshot', metrics));
    addSourceLine(body, `Patch ${sample.patch} • ${sample.region} • ${sample.rank} • ${number.format(stats.boards)} boards • ${sample.window} • Source updated ${dateTime.format(new Date(sample.updatedAt))}`, [guide.sources[sample.source]]);
  }
}

function scoreRatings(ratings) {
  const points = ratings.map(({ tier }) => tierPoints[tier]).filter(Number.isFinite);
  if (!points.length) return;
  return { value: points.reduce((total, point) => total + point, 0) / points.length, count: points.length };
}

function buildEntry(entry, showTierScore) {
  const details = element('details', 'entry');
  const summary = document.createElement('summary');
  const heading = element('span', 'entry-heading');
  const usage = guide.augments[entry.id];
  const { ratings, tierScore } = entry;
  const info = [categories[entry.category], itemTypeLabels[entry.itemType], usage?.tier,
    entry.cost ? `${entry.cost} gold` : entry.plan].filter(Boolean);
  heading.append(element('strong', '', entry.name), element('span', '', info.join(' / ')));
  summary.append(icon(entry, entry.category === 'compositions' ? '▦' : undefined), heading);
  if (showTierScore || ratings.length) {
    const ratingStack = element('span', 'entry-rating-stack');
    if (showTierScore) {
      const score = element('span', 'entry-score');
      const label = tierScore ? `Tier score · ${tierScore.count} ${tierScore.count === 1 ? 'source' : 'sources'}` : 'Tier score';
      score.append(element('strong', '', tierScore ? `${tierScore.value.toFixed(2)} / 4` : '—'), element('span', '', label));
      ratingStack.append(score);
    }
    for (const { name, tier } of ratings) {
      const rating = element('span', 'source-rating');
      const grade = element('strong', 'source-grade', tier);
      grade.dataset.grade = tier;
      grade.setAttribute('aria-label', tier === 'X' ? 'Tier X, Situational' : `Tier ${tier}`);
      rating.append(element('span', '', name), grade);
      ratingStack.append(rating);
    }
    summary.append(ratingStack);
  } else if (entry.stats) {
    const score = element('span', 'entry-score');
    score.append(element('strong', '', entry.stats.average.toFixed(2)), element('span', '', 'Avg. place'));
    summary.append(score);
  } else if (usage?.rating) {
    summary.append(element('span', 'entry-rating', usage.rating));
  }
  summary.append(element('span', 'chevron', '⌄'));
  details.append(summary);

  const body = element('div', 'entry-body');
  if (entry.category === 'compositions') {
    appendComp(body, entry);
  } else {
    const description = plainDescription(entry.description);
    if (description) body.append(row('Effect', description));
    if (usage) {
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
      if (compIds.length) body.append(row('In these starter comps', suggestedCompLinks(compIds)));
      addSourceLine(body, `Data Dragon ${catalog.version}`, [guide.sources.riot, guide.sources.tacticsTools]);
    }
    if (description) addSourceLine(body, `Effect from Data Dragon ${catalog.version}`, [guide.sources.riot]);
  }
  for (const { name, tier, patch, scope, url, title } of ratings) {
    const tierLabel = tier === 'X' ? 'Tier X (Situational)' : `Tier ${tier}`;
    const sourceScope = scope ? ` • ${scope}` : '';
    const linkName = title && title !== entry.name ? `${name} · ${title}` : name;
    addSourceLine(body, `${tierLabel} • Patch ${patch}${sourceScope} • Snapshot ${guide.ratingSnapshot.capturedOn}`, [{ name: linkName, url }]);
  }
  details.append(body);
  return details;
}

function lookupRatingScope() {
  return category === 'items' && itemType !== 'all' ? `items:${itemType}` : category;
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

function renderLookup(append = false) {
  if (!lookupReady) return;
  const scope = lookupRatingScope();
  const groupItems = scope === 'items';
  const sort = groupItems ? 'tier-score' : sortByScope[scope];
  const minimum = minimumScores[scope] ?? 0;
  lookupSort.closest('label').hidden = groupItems;
  lookupSort.value = sort ?? 'name';
  minimumTierScore.value = String(minimum);
  const byTierScore = sort === 'tier-score';
  $('#lookup-rating-controls').hidden = !sort;
  $('#tier-score-note').hidden = !byTierScore;
  itemFilters.hidden = category !== 'items';
  const selectedItemType = itemFilters.hidden ? 'all' : itemType;
  const query = normalize(search.value);
  const filtered = entries.filter(entry => (category === 'all' || entry.category === category) &&
    (selectedItemType === 'all' || entry.itemType === selectedItemType) &&
    (entry.tierScore?.value ?? 0) >= minimum &&
    query.split(/\s+/).every(word => entry.searchText.includes(word)));
  const quick = !query && category === 'all';
  const results = quick ? filtered.filter(entry => guide.augments[entry.id] || entry.category === 'compositions') : filtered;
  if (byTierScore) {
    results.sort((a, b) => (b.tierScore?.value ?? 0) - (a.tierScore?.value ?? 0));
  } else if (query && !sort) {
    results.sort((a, b) => Number(b.searchName.startsWith(query)) - Number(a.searchName.startsWith(query)));
  }
  $('#results-title').textContent = quick ? 'Quick picks' : 'Search results';
  $('#results-count').textContent = `${number.format(results.length)} ${results.length === 1 ? 'entry' : 'entries'}`;
  const container = $('#results');
  const more = $('#more');
  const start = append ? container.children.length : 0;
  if (!append || groupItems) container.replaceChildren();
  if (!results.length) container.append(element('p', 'empty', 'No matches. Try a shorter name or a different filter.'));
  if (groupItems) {
    renderItemGroups(container, results);
    more.hidden = true;
    return;
  }

  const limit = visibleCount;
  container.append(...results.slice(start, limit).map(entry => buildEntry(entry, byTierScore)));
  more.hidden = results.length <= limit;
}

function setCategory(value) {
  if (value !== category) saveLookupPreference('category', value);
  category = value;
  visibleCount = defaultPageSize;
  for (const button of $('#filters').querySelectorAll('button')) button.setAttribute('aria-pressed', String(button.dataset.category === value));
  renderLookup();
}

function restoreLookupPreferences() {
  try {
    for (const type of Object.keys(sortByScope)) {
      const sort = localStorage.getItem(`${lookupPreferencesKey}:${type}:sort`);
      if ([...lookupSort.options].some(option => option.value === sort)) sortByScope[type] = sort;
    }

    for (const type of Object.keys(minimumScores)) {
      const minimum = localStorage.getItem(`${lookupPreferencesKey}:${type}:minimum`);
      if ([...minimumTierScore.options].some(option => option.value === minimum)) minimumScores[type] = Number(minimum);
    }

    const savedCategory = localStorage.getItem(`${lookupPreferencesKey}:category`);
    if (savedCategory === 'all' || Object.hasOwn(categories, savedCategory)) category = savedCategory;
    setItemType(localStorage.getItem(`${lookupPreferencesKey}:items:type`));
    search.value = (localStorage.getItem(`${lookupPreferencesKey}:query`) ?? '').slice(0, search.maxLength);
  } catch {
    // Ignore preferences the browser could not read or parse.
  }
  setCategory(category);
}

function saveLookupPreference(name, value) {
  try {
    localStorage.setItem(`${lookupPreferencesKey}:${name}`, value);
  } catch {
    // Keep the current selection in memory if browser storage is unavailable.
  }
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
  try {
    [catalog, guide] = await Promise.all([getJson('/data/catalog.json'), getJson('/data/guides.json')]);
    const guideMatchesCatalog = catalog.version === guide.catalogVersion;
    if (!guideMatchesCatalog) guide.augments = {};
    const snapshot = guideMatchesCatalog ? guide.ratingSnapshot : undefined;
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
          return { ...source[type], name: source.name, patch: source.patch, ...rating };
        });
        const aliases = ratings.map(rating => rating.title);
        const searchText = normalize([entry.name, title, ...aliases, ...(entry.units ?? []), ...(entry.traits ?? []),
          ...(entry.items ?? []).flatMap(item => item.names)].join(' '));
        const itemType = type === 'items' ? classifyItem(entry.id, completedIds) : undefined;
        entries.push({ ...entry, category: type, searchName, searchText, itemType, ratings, tierScore: scoreRatings(ratings) });
      }
    }
    entries.sort((a, b) => a.name.localeCompare(b.name, 'en'));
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
    renderLookup();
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

$('#filters').addEventListener('click', event => {
  const button = event.target.closest('button[data-category]');
  if (button) setCategory(button.dataset.category);
});
itemFilters.addEventListener('click', event => {
  const button = event.target.closest('button[data-item-type]');
  if (!button) return;
  setItemType(button.dataset.itemType);
  saveLookupPreference('items:type', itemType);
  visibleCount = defaultPageSize;
  renderLookup();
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
  saveLookupPreference('query', search.value);
  visibleCount = defaultPageSize;
  renderLookup();
});
$('#more').addEventListener('click', () => {
  visibleCount += defaultPageSize;
  renderLookup(true);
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
getJson('/api/status').then(({ riotReady }) => {
  $('#riot-status').textContent = riotReady ? 'Loads up to 12 recent games and shows NA standard queues.' : 'Riot import needs a server API key. Review notes are ready to use.';
}).catch(() => {
  $('#riot-status').textContent = 'Could not check Riot access.';
});
