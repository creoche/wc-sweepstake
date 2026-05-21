// Tiered draw with rotating start position per pot.
//
// Distributes all teams across participants such that:
// - The number of teams per person differs by at most 1.
// - Each pot's "first served" participant rotates, so picks from the strongest
//   pots are spread fairly even when participants > pot size.
// - Works for any participant count (handles 1 player through to N > teams).

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Build the by-pot map and return [pots, byPot, totalTeams].
function indexByPot(teams) {
  const byPot = {};
  for (const t of teams) (byPot[t.pot] ||= []).push(t);
  const pots = Object.keys(byPot).sort();
  return { pots, byPot, total: teams.length };
}

// Cheap simulation of the rotation pattern — returns counts only.
// Used by the Setup preview.
export function previewDraw(teams, participantCount) {
  if (participantCount <= 0) {
    return { perPerson: 0, min: 0, max: 0, atMin: 0, atMax: 0, excluded: 0, totalTeams: teams.length };
  }
  const { pots, byPot, total } = indexByPot(teams);

  // Track count per participant index 0..N-1
  const counts = new Array(participantCount).fill(0);
  let offset = 0;
  for (const pot of pots) {
    const n = byPot[pot].length;
    for (let i = 0; i < n; i++) {
      counts[(offset + i) % participantCount]++;
    }
    offset = (offset + n) % participantCount;
  }

  const min = Math.min(...counts);
  const max = Math.max(...counts);
  const atMin = counts.filter(c => c === min).length;
  const atMax = counts.filter(c => c === max).length;
  return {
    perPerson: min === max ? min : null,
    min,
    max,
    atMin,
    atMax,
    excluded: 0,
    totalTeams: total,
    notEnoughTeams: min === 0 && participantCount > total,
  };
}

export function runDraw(participants, teams) {
  if (!participants.length) return { picks: [], assignments: {}, excluded: [] };

  const shuffledParticipants = shuffle(participants);
  const N = shuffledParticipants.length;

  const assignments = {};
  for (const p of shuffledParticipants) assignments[p.id] = [];

  const picks = [];
  const { pots, byPot } = indexByPot(teams);
  let offset = 0;
  for (const pot of pots) {
    const shuffled = shuffle(byPot[pot]);
    for (let i = 0; i < shuffled.length; i++) {
      const recipient = shuffledParticipants[(offset + i) % N];
      assignments[recipient.id].push(shuffled[i]);
      picks.push({
        team: shuffled[i],
        participantId: recipient.id,
        participantName: recipient.name,
      });
    }
    offset = (offset + shuffled.length) % N;
  }

  return { picks, assignments, excluded: [] };
}
