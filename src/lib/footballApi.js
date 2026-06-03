// TheSportsDB client (free, no key required). League 4429 = FIFA World Cup.
// Source of truth is the season endpoint (full 2026 schedule once published);
// the live endpoint tops up in-progress scores.

const BASE = 'https://www.thesportsdb.com/api/v1/json/3';
const LEAGUE_ID = '4429';
const SEASON = '2026';

async function safeFetch(url) {
  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn('API call failed:', err.message);
    return null;
  }
}

const NAME_MAP = {
  'USA': 'United States',
  'Korea Republic': 'South Korea',
  'IR Iran': 'Iran',
  'Turkey': 'Türkiye',
  'Czechia': 'Czech Republic',
  'Ivory Coast': "Côte d'Ivoire",
  "Cote d'Ivoire": "Côte d'Ivoire",
  'Bosnia-Herzegovina': 'Bosnia and Herzegovina',
  'Bosnia & Herzegovina': 'Bosnia and Herzegovina',
};
export function canonName(name) {
  return NAME_MAP[name] || name;
}

// Full 2026 schedule (past + upcoming). Populated as TheSportsDB publishes it.
// The season endpoint lags behind the per-round endpoints (e.g. season may show
// 15 of 24 round-1 fixtures while eventsround returns all 24), so we merge both
// and dedupe downstream in mergeMatches.
export async function fetchSeason() {
  const seasonReq = safeFetch(`${BASE}/eventsseason.php?id=${LEAGUE_ID}&s=${SEASON}`);
  const roundReqs = [1, 2, 3].map(r =>
    safeFetch(`${BASE}/eventsround.php?id=${LEAGUE_ID}&r=${r}&s=${SEASON}`)
  );
  const responses = await Promise.all([seasonReq, ...roundReqs]);
  const events = responses.flatMap(d => d?.events || []);
  return events.map(toMatch).filter(Boolean);
}

export async function fetchLive() {
  const data = await safeFetch(`${BASE}/eventslive.php?id=${LEAGUE_ID}`);
  if (!data?.events) return [];
  return data.events.map(toMatch).filter(Boolean);
}

function toMatch(ev) {
  if (!ev?.strHomeTeam || !ev?.strAwayTeam) return null;
  // Only 2026 events — filter just in case the API returns stragglers.
  if (ev.strSeason && ev.strSeason !== SEASON) return null;
  const round = String(ev.intRound || '').toLowerCase();
  const stage = inferStage(ev.strEvent || '', round);
  return {
    id: `api-${ev.idEvent}`,
    home: canonName(ev.strHomeTeam),
    away: canonName(ev.strAwayTeam),
    homeScore: ev.intHomeScore != null ? Number(ev.intHomeScore) : null,
    awayScore: ev.intAwayScore != null ? Number(ev.intAwayScore) : null,
    kickoff: ev.strTimestamp || `${ev.dateEvent}T${ev.strTime || '00:00:00'}Z`,
    status: ev.strStatus === 'Match Finished' ? 'finished'
          : ev.strStatus === 'In Progress' ? 'live'
          : 'scheduled',
    stage,
    apiSource: 'thesportsdb',
  };
}

function inferStage(eventName, round) {
  const s = (eventName + ' ' + round).toLowerCase();
  if (s.includes('final') && !s.includes('semi') && !s.includes('quarter')) return 'final';
  if (s.includes('semi')) return 'sf';
  if (s.includes('quarter')) return 'qf';
  if (s.includes('round of 16') || s.includes('r16') || s.includes('1/8')) return 'r16';
  if (s.includes('round of 32') || s.includes('r32') || s.includes('1/16')) return 'r32';
  return 'group';
}

// Merge API matches with locally-stored matches; manual overrides win.
export function mergeMatches(local, remote) {
  const byKey = new Map();
  const keyFor = m => `${m.stage}:${[m.home, m.away].sort().join('|')}`;
  for (const m of local) byKey.set(keyFor(m), m);
  for (const m of remote) {
    const k = keyFor(m);
    const existing = byKey.get(k);
    if (!existing) {
      byKey.set(k, m);
    } else if (!existing.manualOverride) {
      byKey.set(k, {
        ...existing,
        homeScore: m.homeScore ?? existing.homeScore,
        awayScore: m.awayScore ?? existing.awayScore,
        status: m.status,
        kickoff: m.kickoff || existing.kickoff,
      });
    }
  }
  return Array.from(byKey.values());
}
