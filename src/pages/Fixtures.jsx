import { useEffect, useMemo, useState } from 'react';
import { useStore } from '../lib/store.jsx';
import { STAGES } from '../data/teams.js';

function ownerOf(name, participants, assignments) {
  for (const p of participants) {
    if ((assignments[p.id] || []).some(t => t.name === name)) return p;
  }
  return null;
}

function MatchRow({ m, participants, assignments, highlightId }) {
  const ownerHome = ownerOf(m.home, participants, assignments);
  const ownerAway = ownerOf(m.away, participants, assignments);
  const kickoff = m.kickoff ? new Date(m.kickoff) : null;
  const isHighlightedHome = highlightId && ownerHome?.id === highlightId;
  const isHighlightedAway = highlightId && ownerAway?.id === highlightId;

  return (
    <li
      className="grid grid-cols-[1fr_auto_1fr] gap-3 items-center py-2 px-3 rounded-lg"
      style={
        m.status === 'live'
          ? { background: 'rgba(206, 17, 38, 0.06)', border: '1px solid rgba(206, 17, 38, 0.25)' }
          : { background: 'var(--bg-soft)' }
      }
    >
      <div className="text-right">
        <div className="font-medium" style={isHighlightedHome ? { color: 'var(--mex-green)' } : undefined}>
          {m.home}
        </div>
        {ownerHome && (
          <div className="text-xs font-semibold" style={{ color: 'var(--mex-green)' }}>
            {ownerHome.name}
          </div>
        )}
      </div>
      <div className="text-center">
        {m.status === 'finished' || m.status === 'live' ? (
          <div className="font-mono font-bold" style={{ color: m.status === 'live' ? 'var(--mex-red)' : 'var(--ink)' }}>
            {m.homeScore ?? 0} – {m.awayScore ?? 0}
          </div>
        ) : (
          <div className="text-xs" style={{ color: 'var(--ink-soft)' }}>
            {kickoff ? kickoff.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'TBD'}
          </div>
        )}
        {m.status === 'live' && (
          <div className="text-[10px] font-bold mt-0.5 inline-flex items-center gap-1" style={{ color: 'var(--mex-red)' }}>
            <span className="pulse-dot" style={{ width: 6, height: 6 }}></span> LIVE
          </div>
        )}
      </div>
      <div className="text-left">
        <div className="font-medium" style={isHighlightedAway ? { color: 'var(--mex-green)' } : undefined}>
          {m.away}
        </div>
        {ownerAway && (
          <div className="text-xs font-semibold" style={{ color: 'var(--mex-green)' }}>
            {ownerAway.name}
          </div>
        )}
      </div>
    </li>
  );
}

function filterKey(instance) {
  return `wc-sweepstake-fixtures-filter:${instance}`;
}

export default function Fixtures() {
  const { state, instance } = useStore();

  // Persist filter per instance so each viewer keeps their selection.
  const [filterId, setFilterId] = useState(() => localStorage.getItem(filterKey(instance)) || '');

  useEffect(() => {
    if (filterId) localStorage.setItem(filterKey(instance), filterId);
    else localStorage.removeItem(filterKey(instance));
  }, [filterId, instance]);

  // Reset filter if the selected participant no longer exists in this instance.
  useEffect(() => {
    if (filterId && !state.participants.some(p => p.id === filterId)) setFilterId('');
  }, [filterId, state.participants]);

  const ownedTeamsByParticipant = useMemo(() => {
    const map = {};
    for (const p of state.participants) {
      map[p.id] = new Set((state.assignments[p.id] || []).map(t => t.name));
    }
    return map;
  }, [state.participants, state.assignments]);

  const filteredMatches = useMemo(() => {
    if (!filterId) return state.matches;
    const owned = ownedTeamsByParticipant[filterId] || new Set();
    return state.matches.filter(m => owned.has(m.home) || owned.has(m.away));
  }, [filterId, state.matches, ownedTeamsByParticipant]);

  const grouped = useMemo(() => {
    const g = {};
    for (const m of filteredMatches) (g[m.stage] ||= []).push(m);
    for (const s of Object.keys(g)) {
      g[s].sort((a, b) => new Date(a.kickoff || 0) - new Date(b.kickoff || 0));
    }
    return g;
  }, [filteredMatches]);

  const filteredCount = filteredMatches.length;
  const hasMatches = state.matches.length > 0;
  const hasParticipants = state.participants.length > 0;

  return (
    <div className="space-y-6">
      <div className="card p-4 flex items-center justify-between gap-3 flex-wrap" style={{ background: 'var(--bg-soft)' }}>
        <div>
          <p className="text-sm font-semibold">Full fixtures, scores & match reports</p>
          <p className="text-xs" style={{ color: 'var(--ink-soft)' }}>
            We show what's relevant to the sweepstake — head to a dedicated site for the complete schedule and reports.
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <a
            href="https://www.bbc.co.uk/sport/football/world-cup/scores-fixtures"
            target="_blank"
            rel="noreferrer"
            className="btn-secondary text-sm"
          >
            BBC Sport ↗
          </a>
          <a
            href="https://www.fifa.com/en/tournaments/mens/worldcup/canadamexicousa2026"
            target="_blank"
            rel="noreferrer"
            className="btn-secondary text-sm"
          >
            FIFA ↗
          </a>
        </div>
      </div>

      {hasParticipants && hasMatches && (
        <div className="card p-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs uppercase tracking-widest font-semibold mr-1" style={{ color: 'var(--ink-soft)' }}>
              Filter:
            </span>
            <button
              onClick={() => setFilterId('')}
              className="px-3 py-1 rounded-full text-sm transition"
              style={
                filterId === ''
                  ? { background: 'var(--mex-green)', color: 'white', fontWeight: 600 }
                  : { background: 'var(--bg-soft)', color: 'var(--ink)', border: '1px solid var(--line)' }
              }
            >
              All ({state.matches.length})
            </button>
            {state.participants.map(p => {
              const count = state.matches.filter(m =>
                (ownedTeamsByParticipant[p.id] || new Set()).has(m.home) ||
                (ownedTeamsByParticipant[p.id] || new Set()).has(m.away)
              ).length;
              return (
                <button
                  key={p.id}
                  onClick={() => setFilterId(p.id)}
                  className="px-3 py-1 rounded-full text-sm transition"
                  style={
                    filterId === p.id
                      ? { background: 'var(--mex-green)', color: 'white', fontWeight: 600 }
                      : { background: 'var(--bg-soft)', color: 'var(--ink)', border: '1px solid var(--line)' }
                  }
                >
                  {p.name} ({count})
                </button>
              );
            })}
          </div>
        </div>
      )}

      {!hasMatches ? (
        <div className="card p-8 text-center">
          <div className="text-4xl mb-3">📅</div>
          <h2 className="text-2xl font-bold mb-2">Fixtures will populate here</h2>
          <p className="mb-4" style={{ color: 'var(--ink-soft)' }}>
            Sweepstake-relevant matches (with owner tags + scores) will appear as kick-off
            approaches. For the full schedule and live updates, use the links above.
          </p>
        </div>
      ) : filteredCount === 0 ? (
        <div className="card p-8 text-center">
          <p style={{ color: 'var(--ink-soft)' }}>
            None of your teams have fixtures listed yet.
          </p>
        </div>
      ) : (
        STAGES.map(stage => {
          const matches = grouped[stage.key] || [];
          if (!matches.length) return null;
          return (
            <section key={stage.key} className="card p-5">
              <h2 className="text-xl font-bold mb-3">{stage.label}</h2>
              <ul className="space-y-1">
                {matches.map(m => (
                  <MatchRow
                    key={m.id}
                    m={m}
                    participants={state.participants}
                    assignments={state.assignments}
                    highlightId={filterId}
                  />
                ))}
              </ul>
            </section>
          );
        })
      )}
    </div>
  );
}
