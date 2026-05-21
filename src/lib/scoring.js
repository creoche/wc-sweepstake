// Compute leaderboard + tie-break-aware prize winners from match data.
//
// A match: { id, stage, home, away, homeScore, awayScore,
//            status: 'scheduled'|'live'|'finished', kickoff, winner? }
// `winner` is set explicitly on draws in knockouts (penalty-shootout outcome).

const STAGE_IDX = { group: 0, r32: 1, r16: 2, qf: 3, sf: 4, final: 5 };

export function computeScoreboard(matches, participants, assignments, scoring) {
  const STAGE_POINTS_FOR_REACHING = {
    1: scoring.r32,    // reached R32 (won group)
    2: scoring.r16,    // reached R16
    3: scoring.qf,
    4: scoring.sf,
    5: scoring.final,
    6: scoring.winner,
  };

  const stats = {};
  function get(name) {
    if (!stats[name]) {
      stats[name] = {
        name, alive: true, eliminatedAt: null, furthestStageIdx: 0,
        wins: 0, draws: 0, groupPlayed: 0,
        goalsFor: 0, goalsAgainst: 0,
      };
    }
    return stats[name];
  }

  for (const m of matches) {
    if (!m.home || !m.away) continue;
    const home = get(m.home);
    const away = get(m.away);

    if (m.status === 'finished' || m.status === 'live') {
      home.goalsFor += Number(m.homeScore) || 0;
      home.goalsAgainst += Number(m.awayScore) || 0;
      away.goalsFor += Number(m.awayScore) || 0;
      away.goalsAgainst += Number(m.homeScore) || 0;
    }

    if (m.status !== 'finished') continue;

    if (m.stage === 'group') {
      home.groupPlayed++;
      away.groupPlayed++;
      if (m.homeScore > m.awayScore) home.wins++;
      else if (m.homeScore < m.awayScore) away.wins++;
      else { home.draws++; away.draws++; }
    } else {
      const homeWon = m.winner ? m.winner === m.home : m.homeScore > m.awayScore;
      const winner = homeWon ? home : away;
      const loser = homeWon ? away : home;
      const idx = STAGE_IDX[m.stage];
      winner.furthestStageIdx = Math.max(winner.furthestStageIdx, idx + 1);
      loser.alive = false;
      loser.eliminatedAt = m.stage;
      loser.furthestStageIdx = Math.max(loser.furthestStageIdx, idx);
    }
  }

  const rows = participants.map(p => {
    const teams = assignments[p.id] || [];
    let points = 0;
    let goalsFor = 0;
    let goalsAgainst = 0;
    let teamsAlive = 0;
    let highestStageReached = 0;
    const teamStates = [];

    for (const t of teams) {
      const s = stats[t.name] || {
        name: t.name, alive: true, wins: 0, draws: 0, furthestStageIdx: 0,
        goalsFor: 0, goalsAgainst: 0, eliminatedAt: null,
      };
      points += s.wins * scoring.groupWin + s.draws * scoring.groupDraw;
      for (let stage = 1; stage <= s.furthestStageIdx; stage++) {
        points += STAGE_POINTS_FOR_REACHING[stage] || 0;
      }
      goalsFor += s.goalsFor;
      goalsAgainst += s.goalsAgainst;
      if (s.alive) teamsAlive++;
      highestStageReached = Math.max(highestStageReached, s.furthestStageIdx);
      teamStates.push({ ...t, ...s });
    }

    const ppt = teams.length > 0 ? points / teams.length : 0;
    return {
      id: p.id,
      name: p.name,
      points: Number(points.toFixed(2)),
      pointsPerTeam: Number(ppt.toFixed(2)),
      teams: teamStates,
      teamsAlive,
      teamsTotal: teams.length,
      goalsFor,
      goalsAgainst,
      goalDiff: goalsFor - goalsAgainst,
      goalDiffPerTeam: teams.length > 0 ? (goalsFor - goalsAgainst) / teams.length : 0,
      goalsForPerTeam: teams.length > 0 ? goalsFor / teams.length : 0,
      highestStageReached,
    };
  });

  // Primary ranking: points-per-team (normalises for uneven team counts).
  // Aggregate points is the tie-breaker before the structured tie-break rules.
  rows.sort((a, b) =>
    b.pointsPerTeam - a.pointsPerTeam || b.points - a.points
  );
  return { rows, teamStats: stats };
}

// Tie-break rules: most teams alive → highest stage reached → goal diff → goals for → coin flip.
// `reverse=true` flips each rule for the wooden spoon (fewest alive, etc.).
function resolveTie(candidates, reverse = false) {
  if (candidates.length === 1) return { row: candidates[0], rule: null };

  const checks = [
    { key: 'teamsAlive',          label: reverse ? 'fewest teams remaining'    : 'most teams remaining' },
    { key: 'highestStageReached', label: reverse ? 'team progressed least far' : 'team progressed furthest' },
    { key: 'goalDiffPerTeam',     label: reverse ? 'worst GD per team'          : 'best GD per team' },
    { key: 'goalsForPerTeam',     label: reverse ? 'fewest goals per team'      : 'most goals per team' },
  ];

  let pool = candidates;
  for (const { key, label } of checks) {
    const sorted = [...pool].sort((a, b) => reverse ? a[key] - b[key] : b[key] - a[key]);
    const top = sorted[0][key];
    pool = sorted.filter(r => r[key] === top);
    if (pool.length === 1) return { row: pool[0], rule: label };
  }

  return { row: null, rule: 'coin-flip needed', tied: pool };
}

export function computePrizes(scoreboard, matches, coinFlipResults = {}) {
  const rows = scoreboard.rows;
  if (!rows.length) return { overall: null, topScorer: null, woodenSpoon: null };

  const finalMatch = matches.find(m => m.stage === 'final' && m.status === 'finished');
  let overall = null;
  if (finalMatch) {
    const champTeam = finalMatch.winner
      || (finalMatch.homeScore > finalMatch.awayScore ? finalMatch.home : finalMatch.away);
    const owner = rows.find(r => r.teams.some(t => t.name === champTeam));
    if (owner) overall = { row: owner, team: champTeam };
  }

  // Top scorer: highest points-per-team, skipping the overall winner.
  const eligibleForTop = overall ? rows.filter(r => r.id !== overall.row.id) : rows;
  let topScorer = null;
  if (eligibleForTop.length) {
    const topPpt = Math.max(...eligibleForTop.map(r => r.pointsPerTeam));
    const tied = eligibleForTop.filter(r => r.pointsPerTeam === topPpt);
    let resolved = resolveTie(tied, false);
    if (!resolved.row && coinFlipResults.topScorer) {
      resolved = { row: tied.find(t => t.id === coinFlipResults.topScorer) || null, rule: 'coin-flip' };
    }
    topScorer = { ...resolved, tied };
  }

  // Wooden spoon: lowest points-per-team.
  let woodenSpoon = null;
  if (rows.length) {
    const bottomPpt = Math.min(...rows.map(r => r.pointsPerTeam));
    const tied = rows.filter(r => r.pointsPerTeam === bottomPpt);
    let resolved = resolveTie(tied, true);
    if (!resolved.row && coinFlipResults.woodenSpoon) {
      resolved = { row: tied.find(t => t.id === coinFlipResults.woodenSpoon) || null, rule: 'coin-flip' };
    }
    woodenSpoon = { ...resolved, tied };
  }

  return { overall, topScorer, woodenSpoon };
}
