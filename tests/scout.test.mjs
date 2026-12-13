import test from 'node:test';
import assert from 'node:assert/strict';
import { SAMPLE_CHAMPION_POOL, fetchGridSeriesStats } from '../src/gridClient.js';
import { getAvailableChampions, recommendPicks } from '../src/scoutEngine.js';

test('01: sample champion pool contains all 5 LoL roles', () => {
  const roles = new Set(SAMPLE_CHAMPION_POOL.map((c) => c.role));
  assert.deepEqual([...roles].sort(), ['ADC', 'Jungle', 'Mid', 'Support', 'Top']);
});

test('02: getAvailableChampions returns full pool when nothing is locked', () => {
  const avail = getAvailableChampions(SAMPLE_CHAMPION_POOL, [], []);
  assert.equal(avail.length, SAMPLE_CHAMPION_POOL.length);
});

test('03: getAvailableChampions excludes prior series picks', () => {
  const avail = getAvailableChampions(SAMPLE_CHAMPION_POOL, ['Azir', 'Vi'], []);
  assert.equal(avail.some((c) => c.name === 'Azir'), false);
  assert.equal(avail.some((c) => c.name === 'Vi'), false);
});

test('04: getAvailableChampions excludes current draft picks', () => {
  const avail = getAvailableChampions(SAMPLE_CHAMPION_POOL, [], ['Rell', 'Rumble']);
  assert.equal(avail.some((c) => c.name === 'Rell'), false);
  assert.equal(avail.some((c) => c.name === 'Rumble'), false);
});

test('05: getAvailableChampions handles duplicate names across prior and current lists', () => {
  const avail = getAvailableChampions(SAMPLE_CHAMPION_POOL, ['Azir'], ['Azir']);
  assert.equal(avail.length, SAMPLE_CHAMPION_POOL.length - 1);
});

test('06: getAvailableChampions ignores unknown champion names safely', () => {
  const avail = getAvailableChampions(SAMPLE_CHAMPION_POOL, ['NonExistentChamp'], []);
  assert.equal(avail.length, SAMPLE_CHAMPION_POOL.length);
});

test('07: recommendPicks filters strictly by targetRole', () => {
  const recs = recommendPicks({ targetRole: 'Jungle' });
  assert.ok(recs.length > 0);
  assert.ok(recs.every((r) => r.role === 'Jungle'));
});

test('08: recommendPicks sorts results descending by scoutScore', () => {
  const recs = recommendPicks({});
  for (let i = 1; i < recs.length; i++) {
    assert.ok(recs[i - 1].scoutScore >= recs[i].scoutScore);
  }
});

test('09: recommendPicks boosts counter-picks against enemyPicks', () => {
  const recs = recommendPicks({
    priorPickedNames: ['Azir'],
    enemyPicks: ['Taliyah'],
    targetRole: 'Mid',
  });
  assert.equal(recs[0].name, 'Orianna');
  assert.equal(recs[0].counterHits, 1);
});

test('10: recommendPicks rewards AP champion when ally team is AD-heavy', () => {
  const recs = recommendPicks({
    allyPicks: ['Gnar', 'Vi', 'Yone'],
    targetRole: 'Support',
  });
  assert.equal(recs[0].damage, 'AP');
});

test('11: recommendPicks rewards AD champion when ally team is AP-heavy', () => {
  const recs = recommendPicks({
    allyPicks: ['Rumble', 'Sejuani', 'Azir'],
    targetRole: 'ADC',
  });
  assert.equal(recs[0].damage, 'AD');
});

test('12: recommendPicks excludes champions picked in allyPicks', () => {
  const recs = recommendPicks({ allyPicks: ['Rell'], targetRole: 'Support' });
  assert.equal(recs.some((r) => r.name === 'Rell'), false);
});

test('13: recommendPicks excludes champions picked in enemyPicks', () => {
  const recs = recommendPicks({ enemyPicks: ['Nautilus'], targetRole: 'Support' });
  assert.equal(recs.some((r) => r.name === 'Nautilus'), false);
});

test('14: recommendPicks returns empty array when entire role pool is locked', () => {
  const recs = recommendPicks({
    priorPickedNames: ['Azir', 'Orianna', 'Yone'],
    targetRole: 'Mid',
  });
  assert.deepEqual(recs, []);
});

test('15: recommendPicks handles multiple counterHits simultaneously', () => {
  const customPool = [
    { name: 'FlexPick', role: 'Top', damage: 'AD', winRate: 0.50, engage: 5, counters: ['E1', 'E2'] },
    { name: 'PlainPick', role: 'Top', damage: 'AD', winRate: 0.55, engage: 5, counters: [] },
  ];
  const recs = recommendPicks({ pool: customPool, enemyPicks: ['E1', 'E2'], targetRole: 'Top' });
  assert.equal(recs[0].name, 'FlexPick');
  assert.equal(recs[0].counterHits, 2);
});

test('16: recommendPicks uses engage rating as tiebreaker when winRate matches', () => {
  const customPool = [
    { name: 'LowEngage', role: 'Support', damage: 'AP', winRate: 0.55, engage: 2, counters: [] },
    { name: 'HighEngage', role: 'Support', damage: 'AP', winRate: 0.55, engage: 10, counters: [] },
  ];
  const recs = recommendPicks({ pool: customPool, targetRole: 'Support' });
  assert.equal(recs[0].name, 'HighEngage');
});

test('17: fetchGridSeriesStats returns offline-dataset when apiKey is omitted', async () => {
  const res = await fetchGridSeriesStats('');
  assert.equal(res.source, 'offline-dataset');
  assert.equal(res.series.length, SAMPLE_CHAMPION_POOL.length);
});

test('18: fetchGridSeriesStats calls GRID GraphQL endpoint when apiKey is given', async () => {
  const origFetch = globalThis.fetch;
  let capturedHeaders = null;
  globalThis.fetch = async (_url, opts) => {
    capturedHeaders = opts.headers;
    return {
      ok: true,
      json: async () => ({ data: { allSeries: { edges: [{ node: { id: 's-1' } }] } } }),
    };
  };
  try {
    const res = await fetchGridSeriesStats('test-grid-key', 'cloud9');
    assert.equal(res.source, 'grid-live');
    assert.equal(capturedHeaders['x-api-key'], 'test-grid-key');
  } finally {
    globalThis.fetch = origFetch;
  }
});

test('19: fetchGridSeriesStats throws on GRID non-OK HTTP status', async () => {
  const origFetch = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: false, status: 401 });
  try {
    await assert.rejects(() => fetchGridSeriesStats('bad-key'), /GRID API error: 401/);
  } finally {
    globalThis.fetch = origFetch;
  }
});

test('20: scoutScore is always formatted to at most 1 decimal place', () => {
  const recs = recommendPicks({});
  assert.ok(recs.every((r) => Number(r.scoutScore.toFixed(1)) === r.scoutScore));
});
