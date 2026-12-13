import test from 'node:test';
import assert from 'node:assert/strict';
import { getAvailableChampions, recommendPicks } from '../src/scoutEngine.js';

test('getAvailableChampions excludes Fearless Draft locked champions', () => {
  const avail = getAvailableChampions(undefined, ['Azir', 'Vi'], ['Rell']);
  const names = avail.map((c) => c.name);
  assert.equal(names.includes('Azir'), false);
  assert.equal(names.includes('Vi'), false);
  assert.equal(names.includes('Rell'), false);
  assert.equal(names.includes('Orianna'), true);
});

test('recommendPicks boosts counter-picks and damage balance', () => {
  const recs = recommendPicks({
    priorPickedNames: ['Azir'],
    allyPicks: ['Rumble'],
    enemyPicks: ['Taliyah'],
    targetRole: 'Mid',
  });
  assert.equal(recs[0].name, 'Orianna');
  assert.equal(recs[0].counterHits, 1);
});
