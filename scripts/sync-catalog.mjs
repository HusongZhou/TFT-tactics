import { mkdir, rename, writeFile } from 'node:fs/promises';

const cdn = 'https://ddragon.leagueoflegends.com';
const files = {
  augments: 'tft-augments',
  champions: 'tft-champion',
  traits: 'tft-trait',
  items: 'tft-item',
};

async function getJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(`${response.status} from ${url}`);
  return response.json();
}

const version = process.argv[2] ?? (await getJson(`${cdn}/api/versions.json`))[0];
if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error('Expected a Data Dragon version such as 16.23.1.');

const records = await Promise.all(Object.entries(files).map(async ([category, filename]) => {
  const snapshot = await getJson(`${cdn}/cdn/${version}/data/en_US/${filename}.json`);
  const entries = Object.entries(snapshot.data ?? {}).flatMap(([key, entry]) => {
    if (!entry.name?.trim()) return [];
    const { id = key, name, description, cost, image } = entry;
    const iconName = image?.icon || image?.full;
    const icon = iconName && image.group
      ? `${cdn}/cdn/${version}/img/${image.group}/${encodeURIComponent(iconName)}`
      : undefined;
    return [{ id, name, description, cost, icon }];
  });
  if (!entries.length) throw new Error(`Empty catalog category ${category} in ${version}.`);
  entries.sort((a, b) => a.name.localeCompare(b.name, 'en'));
  return [category, entries];
}));

const data = { version, language: 'en_US', fetchedAt: new Date().toISOString(), ...Object.fromEntries(records) };
const directory = new URL('../public/data/', import.meta.url);
await mkdir(directory, { recursive: true });
const temporary = new URL(`catalog.${process.pid}.tmp`, directory);
await writeFile(temporary, JSON.stringify(data, null, 2) + '\n', { flag: 'wx' });
await rename(temporary, new URL('catalog.json', directory));
console.log(`Data Dragon ${version}: ${records.map(([name, entries]) => `${entries.length} ${name}`).join(', ')}`);
