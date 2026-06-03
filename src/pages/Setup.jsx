import { useState, useMemo } from 'react';
import { useStore } from '../lib/store.jsx';
import { previewDraw, runDraw } from '../lib/draw.js';
import DrawReveal from '../components/DrawReveal.jsx';
import Flag from '../components/Flag.jsx';

export default function Setup() {
  const { state, dispatch } = useStore();
  const [newName, setNewName] = useState('');

  function addParticipant(e) {
    e.preventDefault();
    const name = newName.trim();
    if (!name) return;
    dispatch({
      type: 'ADD_PARTICIPANT',
      payload: { id: crypto.randomUUID(), name },
    });
    setNewName('');
  }

  const preview = useMemo(
    () => previewDraw(state.teams, state.participants.length),
    [state.teams, state.participants.length]
  );

  const teamsByPot = useMemo(() => {
    const groups = {};
    for (const t of state.teams) (groups[t.pot] ||= []).push(t);
    return groups;
  }, [state.teams]);

  const [reveal, setReveal] = useState(null);

  function startDraw() {
    if (!state.participants.length) return;
    if (state.drawComplete && !confirm('Re-run the draw? This will replace existing team assignments.')) return;
    const result = runDraw(state.participants, state.teams);
    setReveal(result);
  }

  function commitDraw() {
    if (!reveal) return;
    dispatch({ type: 'SET_ASSIGNMENTS', assignments: reveal.assignments, excluded: reveal.excluded });
    setReveal(null);
  }

  return (
    <div className="space-y-6">
      <section className="card p-5">
        <h2 className="text-xl font-bold mb-1">Participants</h2>
        <p className="text-sm text-stone-500 mb-4">Add everyone in the sweepstake before running the draw.</p>

        <form onSubmit={addParticipant} className="flex gap-2 mb-4">
          <input
            value={newName}
            onChange={e => setNewName(e.target.value)}
            placeholder="Player name"
            className="input flex-1"
          />
          <button type="submit" className="btn-primary">Add</button>
        </form>

        {state.participants.length === 0 ? (
          <p className="text-stone-500 text-sm italic">No participants yet.</p>
        ) : (
          <ul className="space-y-1">
            {state.participants.map(p => (
              <li key={p.id} className="flex items-center justify-between px-3 py-2 rounded-lg" style={{ background: 'var(--bg-soft)' }}>
                <input
                  value={p.name}
                  onChange={e => dispatch({ type: 'RENAME_PARTICIPANT', id: p.id, name: e.target.value })}
                  className="bg-transparent flex-1 outline-none"
                />
                <button
                  className="text-sm font-medium" style={{ color: 'var(--mex-red)' }}
                  onClick={() => {
                    if (confirm(`Remove ${p.name}?`)) dispatch({ type: 'REMOVE_PARTICIPANT', id: p.id });
                  }}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card p-5">
        <h2 className="text-xl font-bold mb-1">Draw Preview</h2>
        {state.participants.length === 0 ? (
          <p className="text-sm" style={{ color: 'var(--ink-soft)' }}>Add participants to see the draw preview.</p>
        ) : (
          <>
            {preview.min === preview.max ? (
              <p className="text-sm mb-4" style={{ color: 'var(--ink-soft)' }}>
                Each of the {state.participants.length} players will receive{' '}
                <strong style={{ color: 'var(--ink)' }}>{preview.min} teams</strong> — perfect split,
                all {preview.totalTeams} teams used.
              </p>
            ) : (
              <p className="text-sm mb-4" style={{ color: 'var(--ink-soft)' }}>
                <strong style={{ color: 'var(--ink)' }}>{preview.atMax}</strong> player{preview.atMax !== 1 ? 's' : ''} will get{' '}
                <strong style={{ color: 'var(--ink)' }}>{preview.max} teams</strong>, the other{' '}
                <strong style={{ color: 'var(--ink)' }}>{preview.atMin}</strong> will get{' '}
                <strong style={{ color: 'var(--ink)' }}>{preview.min} teams</strong>. All {preview.totalTeams} teams
                are used; everyone still gets a balanced spread across pots.
              </p>
            )}

            {preview.notEnoughTeams && (
              <div className="mb-4 p-3 rounded-lg text-sm" style={{ background: 'rgba(206, 17, 38, 0.08)', border: '1px solid rgba(206, 17, 38, 0.3)' }}>
                <p className="font-medium" style={{ color: 'var(--mex-red)' }}>
                  ⚠️ More participants ({state.participants.length}) than teams ({preview.totalTeams}).{' '}
                  Some players will end up with no team.
                </p>
              </div>
            )}

            <div className="flex gap-2">
              <button
                onClick={startDraw}
                disabled={state.participants.length === 0 || preview.max === 0}
                className="btn-primary"
              >
                {state.drawComplete ? '🎬 Re-run draw' : '🎬 Start the draw'}
              </button>
              {state.drawComplete && (
                <button className="btn-secondary" onClick={() => dispatch({ type: 'RESET_DRAW' })}>
                  Clear assignments
                </button>
              )}
            </div>
          </>
        )}
      </section>

      {state.drawComplete && (
        <section className="card p-5">
          <h2 className="text-xl font-bold mb-3">Assignments</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {state.participants.map(p => (
              <div key={p.id} className="bg-stone-100 rounded-lg p-3">
                <h3 className="font-semibold mb-2">{p.name}</h3>
                <ul className="space-y-1 text-sm">
                  {(state.assignments[p.id] || []).map(t => (
                    <li key={t.name} className="flex items-center gap-2">
                      <Flag flag={t.flag} name={t.name} w={20} style={{ height: '1em', width: 'auto' }} />
                      <span>{t.name}</span>
                      <span className="badge-pot ml-auto">P{t.pot}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          {state.excludedTeams.length > 0 && (
            <div className="mt-4 p-3 bg-stone-50 border border-stone-200 rounded-lg">
              <p className="text-sm text-stone-500 mb-1">Excluded from draw:</p>
              <div className="flex flex-wrap gap-2">
                {state.excludedTeams.map(t => (
                  <span key={t.name} className="badge-pot inline-flex items-center gap-1">
                    <Flag flag={t.flag} name={t.name} w={20} style={{ height: '0.9em', width: 'auto' }} />
                    {t.name}
                  </span>
                ))}
              </div>
            </div>
          )}
          {(() => {
            const sizes = state.participants.map(p => (state.assignments[p.id] || []).length);
            if (!sizes.length) return null;
            const min = Math.min(...sizes);
            const max = Math.max(...sizes);
            return (
              <p className="mt-3 text-xs" style={{ color: 'var(--ink-soft)' }}>
                {min === max
                  ? <>Every player has <strong>{min} team{min !== 1 ? 's' : ''}</strong>.</>
                  : <>Players have between <strong>{min}</strong> and <strong>{max}</strong> teams (differ by 1 to use all 48).</>}
              </p>
            );
          })()}
        </section>
      )}

      <section className="card p-5">
        <h2 className="text-xl font-bold mb-3">Teams &amp; Pots</h2>
        <p className="text-sm text-stone-500 mb-4">
          {state.teams.length} teams across {Object.keys(teamsByPot).length} pots. Click a pot badge to change a team's pot.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map(pot => (
            <div key={pot} className="bg-stone-50 border border-stone-200 rounded-lg p-3">
              <h3 className="font-semibold mb-2">Pot {pot} <span className="text-stone-500 text-sm">({(teamsByPot[pot] || []).length})</span></h3>
              <ul className="space-y-1 text-sm">
                {(teamsByPot[pot] || []).map(t => (
                  <li key={t.name} className="flex items-center gap-2">
                    <Flag flag={t.flag} name={t.name} w={20} style={{ height: '1em', width: 'auto' }} />
                    <span className="flex-1">{t.name}</span>
                    <select
                      value={t.pot}
                      onChange={e => dispatch({ type: 'UPDATE_TEAM_POT', name: t.name, pot: Number(e.target.value) })}
                      className="bg-white border border-stone-300 rounded px-2 py-0.5 text-xs"
                    >
                      {[1, 2, 3, 4].map(n => <option key={n} value={n}>Pot {n}</option>)}
                    </select>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {reveal && (
        <DrawReveal
          picks={reveal.picks}
          participants={state.participants}
          onComplete={commitDraw}
          onCancel={() => setReveal(null)}
        />
      )}
    </div>
  );
}
