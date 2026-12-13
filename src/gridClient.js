/**
 * GRID Esports GraphQL client + offline pro-meta fallback for Fearless Draft scouting.
 */

export const GRID_ENDPOINT = 'https://api-op.grid.gg/central-data/graphql';

export async function fetchGridSeriesStats(apiKey, teamId = 'cloud9') {
  if (!apiKey) {
    return { source: 'offline-dataset', series: SAMPLE_CHAMPION_POOL };
  }
  const query = `
    query TeamRecentSeries($teamId: ID!) {
      allSeries(filter: { teamId: $teamId }, first: 10) {
        edges {
          node {
            id
            startTimeScheduled
            teams { baseInfo { name } }
          }
        }
      }
    }
  `;
  const res = await fetch(GRID_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
    },
    body: JSON.stringify({ query, variables: { teamId } }),
  });
  if (!res.ok) {
    throw new Error(`GRID API error: ${res.status}`);
  }
  const data = await res.json();
  return { source: 'grid-live', series: data };
}

export const SAMPLE_CHAMPION_POOL = [
  { name: 'K\'Sante', role: 'Top', damage: 'AD', winRate: 0.56, engage: 8, counters: ['Aatrox', 'Gnar'] },
  { name: 'Rumble', role: 'Top', damage: 'AP', winRate: 0.58, engage: 7, counters: ['Renekton'] },
  { name: 'Gnar', role: 'Top', damage: 'AD', winRate: 0.53, engage: 8, counters: ['Rumble'] },
  { name: 'Vi', role: 'Jungle', damage: 'AD', winRate: 0.55, engage: 9, counters: ['Sejuani'] },
  { name: 'Sejuani', role: 'Jungle', damage: 'AP', winRate: 0.54, engage: 9, counters: ['Maokai'] },
  { name: 'Viego', role: 'Jungle', damage: 'AD', winRate: 0.52, engage: 6, counters: ['Vi'] },
  { name: 'Azir', role: 'Mid', damage: 'AP', winRate: 0.57, engage: 7, counters: ['Orianna'] },
  { name: 'Orianna', role: 'Mid', damage: 'AP', winRate: 0.55, engage: 7, counters: ['Taliyah'] },
  { name: 'Yone', role: 'Mid', damage: 'AD', winRate: 0.54, engage: 8, counters: ['Azir'] },
  { name: 'Kai\'Sa', role: 'ADC', damage: 'AP', winRate: 0.56, engage: 4, counters: ['Jhin'] },
  { name: 'Jhin', role: 'ADC', damage: 'AD', winRate: 0.54, engage: 5, counters: ['Ashe'] },
  { name: 'Ashe', role: 'ADC', damage: 'AD', winRate: 0.55, engage: 8, counters: ['Kai\'Sa'] },
  { name: 'Rell', role: 'Support', damage: 'AP', winRate: 0.57, engage: 10, counters: ['Nautilus'] },
  { name: 'Nautilus', role: 'Support', damage: 'AP', winRate: 0.54, engage: 9, counters: ['Braum'] },
  { name: 'Braum', role: 'Support', damage: 'AD', winRate: 0.53, engage: 6, counters: ['Rell'] },
];
