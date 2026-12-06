const API_ROOT = 'https://americas.api.riotgames.com';

export class ReviewError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export async function getReview(riotId, apiKey, fetchRiot = fetch) {
  const parts = riotId?.trim().match(/^([^#\p{Cc}]{1,64})#([\p{L}\p{N}]{1,8})$/u);
  if (!parts || !parts[1].trim()) throw new ReviewError(400, 'Enter your Riot ID as Game Name#Tag.');
  if (!apiKey) throw new ReviewError(503, 'Set RIOT_API_KEY on the server to enable Riot match history. You can still keep review notes.');

  async function riot(path) {
    let response;
    try {
      response = await fetchRiot(`${API_ROOT}${path}`, {
        headers: { 'X-Riot-Token': apiKey },
        redirect: 'error',
        signal: AbortSignal.timeout(12000),
      });
    } catch {
      throw new ReviewError(502, 'The Riot API did not respond. Try again in a moment.');
    }
    if (response.status === 404) throw new ReviewError(404, 'Riot could not find this account or match. Check the Riot ID and try again.');
    if (response.status === 401 || response.status === 403) throw new ReviewError(503, 'Riot rejected the server API key. Check that it is valid and has TFT access.');
    if (response.status === 429) throw new ReviewError(429, 'Riot’s request limit was reached. Try again in a moment.');
    if (!response.ok) throw new ReviewError(502, 'Riot could not return match history right now.');
    try {
      return await response.json();
    } catch {
      throw new ReviewError(502, 'Riot returned an unreadable response. Try again in a moment.');
    }
  }

  const gameName = encodeURIComponent(parts[1].trim());
  const tag = encodeURIComponent(parts[2]);
  const account = await riot(`/riot/account/v1/accounts/by-riot-id/${gameName}/${tag}`);
  if (!account?.puuid) throw new ReviewError(502, 'Riot did not return an account identifier.');
  const root = '/tft/match/v1/matches';
  const ids = await riot(`${root}/by-puuid/${encodeURIComponent(account.puuid)}/ids?start=0&count=12`);
  if (!Array.isArray(ids)) throw new ReviewError(502, 'Riot did not return a match list.');

  const matches = [];
  let skipped = 0;
  for (const id of new Set(ids.filter(id => typeof id === 'string' && /^NA1_\d+$/.test(id)).slice(0, 12))) {
    let match;
    try {
      match = await riot(`${root}/${id}`);
    } catch (error) {
      if (error.status !== 404) throw error;
      skipped++;
      continue;
    }
    const info = match?.info;
    const queue = info?.queue_id ?? info?.queueId;
    if (queue !== 1100 && queue !== 1090) continue;
    const player = info.participants?.find(participant => participant.puuid === account.puuid);
    if (!Number.isInteger(player?.placement) || player.placement < 1 || player.placement > 8) {
      skipped++;
      continue;
    }
    matches.push({
      id,
      playedAt: info.game_datetime,
      version: info.game_version,
      set: info.tft_set_number,
      queue: queue === 1100 ? 'Ranked' : 'Normal',
      placement: player.placement,
      level: player.level,
      gold: player.gold_left,
      round: player.last_round,
      units: (player.units ?? []).map(unit => ({
        id: unit.character_id,
        name: unit.name,
        stars: unit.tier,
        items: unit.itemNames ?? unit.item_names ?? [],
      })),
      traits: (player.traits ?? []).filter(trait => trait.tier_current > 0).map(trait => ({ id: trait.name, units: trait.num_units })),
      augments: player.augments ?? [],
    });
  }

  return { region: 'NA', matches, skipped };
}
