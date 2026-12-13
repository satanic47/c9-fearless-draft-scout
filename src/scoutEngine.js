import { SAMPLE_CHAMPION_POOL } from './gridClient.js';

/**
 * Fearless Draft logic: champions picked in prior games of a series are locked out.
 */
export function getAvailableChampions(pool = SAMPLE_CHAMPION_POOL, priorPickedNames = [], currentDraftNames = []) {
  const locked = new Set([...priorPickedNames, ...currentDraftNames]);
  return pool.filter((c) => !locked.has(c.name));
}

export function recommendPicks({
  pool = SAMPLE_CHAMPION_POOL,
  priorPickedNames = [],
  allyPicks = [],
  enemyPicks = [],
  targetRole = null,
}) {
  const available = getAvailableChampions(pool, priorPickedNames, [...allyPicks, ...enemyPicks]);
  const candidates = targetRole ? available.filter((c) => c.role === targetRole) : available;

  const allyAd = allyPicks.filter((n) => pool.find((c) => c.name === n)?.damage === 'AD').length;
  const allyAp = allyPicks.filter((n) => pool.find((c) => c.name === n)?.damage === 'AP').length;

  return candidates
    .map((champ) => {
      let score = champ.winRate * 100;
      const counterHits = enemyPicks.filter((e) => champ.counters.includes(e)).length;
      score += counterHits * 6;
      // Reward damage-profile balance
      if (allyAd > allyAp && champ.damage === 'AP') score += 5;
      if (allyAp > allyAd && champ.damage === 'AD') score += 5;
      score += champ.engage * 0.6;
      return {
        ...champ,
        scoutScore: Number(score.toFixed(1)),
        counterHits,
      };
    })
    .sort((a, b) => b.scoutScore - a.scoutScore);
}
