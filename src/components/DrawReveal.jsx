import { useEffect, useMemo, useState } from 'react';
import Flag from './Flag.jsx';

const POT_LABEL = { 1: 'Pot 1 · Top seed', 2: 'Pot 2', 3: 'Pot 3', 4: 'Pot 4' };

export default function DrawReveal({ picks, participants, onComplete, onCancel }) {
  const [index, setIndex] = useState(0);
  const [started, setStarted] = useState(false);
  const [auto, setAuto] = useState(false);

  const pick = picks[index];
  const isLast = index === picks.length - 1;

  // Running tally — counts every pick up to (and including) the current one
  // once the draw has started.
  const tally = useMemo(() => {
    const t = {};
    for (const p of participants) t[p.id] = 0;
    if (!started) return t;
    for (let i = 0; i <= index; i++) t[picks[i].participantId]++;
    return t;
  }, [index, started, picks, participants]);

  // Auto-play: kicks off the draw after 1.2s, then advances every 6.4s
  // (~3.9s for the full animation + dwell time).
  useEffect(() => {
    if (!auto) return;
    if (!started) {
      const t = setTimeout(() => setStarted(true), 1200);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => advance(), 6400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto, started, index]);

  function advance() {
    if (isLast) onComplete();
    else setIndex(i => i + 1);
  }

  function handlePrimary() {
    if (!started) setStarted(true);
    else advance();
  }

  const primaryLabel = !started
    ? '🎲 Reveal first pick'
    : (isLast ? '✓ Finish draw' : 'Next pick →');

  return (
    <div className="reveal-backdrop">
      <div className="reveal-card">
        {/* Progress */}
        <div className="flex items-center justify-between mb-4">
          <div className="text-xs uppercase tracking-widest font-semibold" style={{ color: 'var(--ink-soft)' }}>
            Pick {started ? index + 1 : 1} of {picks.length}
          </div>
          <div className="text-xs font-mono" style={{ color: 'var(--ink-soft)' }}>
            {POT_LABEL[(started ? pick : picks[0]).team.pot]}
          </div>
        </div>

        {/* Progress bar */}
        <div className="h-1.5 rounded-full mb-6" style={{ background: 'var(--bg-soft)' }}>
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${((started ? index + 1 : 0) / picks.length) * 100}%`,
              background: 'var(--mex-green)',
            }}
          />
        </div>

        {started ? (
          <div key={`reveal-${index}`}>
            <div className="reveal-player mb-1">
              <div className="text-xs uppercase tracking-widest mb-1" style={{ color: 'var(--ink-soft)' }}>
                Next pick goes to
              </div>
              <div className="text-3xl font-extrabold" style={{ color: 'var(--mex-green)' }}>
                {pick.participantName}
              </div>
            </div>

            <div className="reveal-arrow text-xs uppercase font-semibold my-4" style={{ color: 'var(--ink-soft)' }}>
              · · ·  who gets  · · ·
            </div>

            <div className="reveal-flag mb-2 leading-none flex justify-center">
              <Flag flag={pick.team.flag} name={pick.team.name} w={160} style={{ height: '4rem', width: 'auto' }} />
            </div>
            <div className="reveal-team text-3xl font-extrabold tracking-tight">
              {pick.team.name}
            </div>
          </div>
        ) : (
          <div className="py-12 text-center">
            <div className="text-6xl mb-4 opacity-30">🎁</div>
            <div className="text-lg font-medium" style={{ color: 'var(--ink-soft)' }}>
              Ready for the first pick
            </div>
            <div className="text-xs mt-1" style={{ color: 'var(--ink-soft)' }}>
              {POT_LABEL[picks[0].team.pot]}
            </div>
          </div>
        )}

        {/* Running tally */}
        <div className="mt-6 pt-4 border-t" style={{ borderColor: 'var(--line)' }}>
          <div className="flex flex-wrap gap-1.5 justify-center text-xs">
            {participants.map(p => (
              <span
                key={p.id}
                className="px-2 py-1 rounded-full"
                style={{
                  background: started && p.id === pick.participantId
                    ? 'rgba(0, 104, 71, 0.15)' : 'var(--bg-soft)',
                  border: started && p.id === pick.participantId
                    ? '1px solid var(--mex-green)' : '1px solid var(--line)',
                  color: 'var(--ink)',
                  fontWeight: started && p.id === pick.participantId ? 600 : 400,
                }}
              >
                {p.name} · {tally[p.id] || 0}
              </span>
            ))}
          </div>
        </div>

        {/* Controls */}
        <div className="mt-6 flex gap-2 justify-center flex-wrap">
          <button className="btn-ghost text-sm" onClick={() => setAuto(a => !a)}>
            {auto ? '⏸ Pause auto' : '▶ Auto-play'}
          </button>
          <button className="btn-primary" onClick={handlePrimary}>
            {primaryLabel}
          </button>
          <button className="btn-ghost text-sm" onClick={onComplete}>
            Skip to end
          </button>
        </div>

        {onCancel && (
          <button
            className="absolute top-3 right-3 text-xl px-2 py-1 rounded hover:bg-stone-100"
            style={{ color: 'var(--ink-soft)' }}
            onClick={onCancel}
            aria-label="Close"
          >
            ×
          </button>
        )}
      </div>
    </div>
  );
}
