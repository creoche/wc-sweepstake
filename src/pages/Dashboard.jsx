import { Link } from 'react-router-dom';
import { useStore } from '../lib/store.jsx';
import Flag from '../components/Flag.jsx';

const STAGE_LABEL = ['Group', 'R32', 'R16', 'QF', 'SF', 'Final', 'Champion'];

function PrizeCard({ title, icon, accent, winner, subtitle, ruleLabel, tied }) {
  return (
    <div className={`card p-5 ${accent}`}>
      <div className="flex items-center gap-2 mb-3">
        <span className="text-2xl">{icon}</span>
        <h3 className="font-bold uppercase text-xs tracking-widest" style={{ color: 'var(--ink-soft)' }}>{title}</h3>
      </div>
      {winner ? (
        <>
          <p className="text-2xl font-bold leading-tight">{winner.name}</p>
          {subtitle && <p className="text-sm mt-1" style={{ color: 'var(--ink-soft)' }}>{subtitle}</p>}
          {ruleLabel && (
            <div className="mt-2 inline-block text-xs px-2 py-1 rounded"
              style={{ background: 'var(--bg-soft)', color: 'var(--ink-soft)' }}>
              tie-break: {ruleLabel}
            </div>
          )}
          {tied && tied.length > 1 && !ruleLabel && (
            <div className="mt-2 text-xs" style={{ color: '#b45309' }}>
              ⚠ tied with {tied.length - 1} other — coin-flip needed
            </div>
          )}
        </>
      ) : (
        <p className="italic" style={{ color: 'var(--ink-soft)' }}>Awaiting results…</p>
      )}
    </div>
  );
}

function LiveMatches() {
  const { state } = useStore();
  const live = state.matches.filter(m => m.status === 'live');
  if (!live.length) return null;
  return (
    <div className="card p-4 pitch-hero" style={{ borderLeft: '4px solid var(--mex-red)' }}>
      <div className="flex items-center gap-2 mb-3">
        <span className="pulse-dot"></span>
        <h3 className="font-bold" style={{ color: 'var(--mex-red)' }}>Live now</h3>
      </div>
      <div className="space-y-2">
        {live.map(m => (
          <div key={m.id} className="flex items-center justify-between rounded-lg px-3 py-2"
            style={{ background: 'var(--bg-soft)' }}>
            <span className="font-medium">{m.home}</span>
            <span className="font-mono font-bold" style={{ color: 'var(--mex-green)' }}>
              {m.homeScore ?? 0} – {m.awayScore ?? 0}
            </span>
            <span className="font-medium">{m.away}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { state, scoreboard, prizes } = useStore();

  if (!state.drawComplete) {
    return (
      <div className="card pitch-hero p-10 text-center">
        <div className="text-5xl mb-3">⚽</div>
        <h2 className="text-2xl font-bold mb-2">No draw yet</h2>
        <p className="mb-4" style={{ color: 'var(--ink-soft)' }}>
          Head to Setup to add participants and run the team draw.
        </p>
        <Link to="/setup" className="btn-primary inline-flex">Go to Setup</Link>
      </div>
    );
  }

  const overallSubtitle = prizes.overall ? `Owner of ${prizes.overall.team}` : null;
  const topRow = prizes.topScorer?.row;
  const spoonRow = prizes.woodenSpoon?.row;
  const topSub = topRow
    ? `${topRow.pointsPerTeam.toFixed(2)} ppt · ${topRow.points} total · ${topRow.teamsAlive}/${topRow.teamsTotal} alive`
    : null;
  const spoonSub = spoonRow
    ? `${spoonRow.pointsPerTeam.toFixed(2)} ppt · ${spoonRow.points} total · ${spoonRow.teamsAlive}/${spoonRow.teamsTotal} alive`
    : null;

  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-3 gap-4">
        <PrizeCard
          title="Overall Winner"
          icon="🏆"
          accent="prize-overall"
          winner={prizes.overall?.row}
          subtitle={overallSubtitle}
        />
        <PrizeCard
          title="Top Scorer"
          icon="📊"
          accent="prize-top"
          winner={prizes.topScorer?.row}
          subtitle={topSub}
          ruleLabel={prizes.topScorer?.rule}
          tied={prizes.topScorer?.tied}
        />
        <PrizeCard
          title="Wooden Spoon"
          icon="🥄"
          accent="prize-spoon"
          winner={prizes.woodenSpoon?.row}
          subtitle={spoonSub}
          ruleLabel={prizes.woodenSpoon?.rule}
          tied={prizes.woodenSpoon?.tied}
        />
      </div>

      <LiveMatches />

      <section className="card p-5">
        <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
          <h2 className="text-xl font-bold">Leaderboard</h2>
          <span className="text-xs" style={{ color: 'var(--ink-soft)' }}>
            {state.lastSync ? `live · synced ${new Date(state.lastSync).toLocaleTimeString()}` : 'manual mode'}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Player</th>
                <th>Teams</th>
                <th className="text-right">Alive</th>
                <th className="text-right">GF</th>
                <th className="text-right">GD</th>
                <th className="text-right">Best</th>
                <th className="text-right" title="Points per team — primary ranking">PPT ★</th>
                <th className="text-right" title="Aggregate points across all owned teams">Total</th>
              </tr>
            </thead>
            <tbody>
              {scoreboard.rows.map((r, i) => (
                <tr key={r.id}>
                  <td style={{ color: 'var(--ink-soft)' }}>{i + 1}</td>
                  <td className="font-semibold">{r.name}</td>
                  <td>
                    <div className="flex flex-wrap gap-1 max-w-md">
                      {r.teams.map(t => (
                        <span key={t.name} className={`inline-flex items-center gap-1 ${t.alive ? 'badge-alive' : 'badge-out'}`}>
                          <Flag flag={t.flag} name={t.name} w={20} style={{ height: '0.9em', width: 'auto' }} />
                          {t.name}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="text-right">{r.teamsAlive}/{r.teamsTotal}</td>
                  <td className="text-right">{r.goalsFor}</td>
                  <td className="text-right">{r.goalDiff > 0 ? '+' : ''}{r.goalDiff}</td>
                  <td className="text-right text-xs" style={{ color: 'var(--ink-soft)' }}>
                    {STAGE_LABEL[r.highestStageReached] || 'Group'}
                  </td>
                  <td className="text-right font-bold" style={{ color: 'var(--mex-green)' }}>
                    {r.pointsPerTeam.toFixed(2)}
                  </td>
                  <td className="text-right" style={{ color: 'var(--ink-soft)' }}>{r.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-xs" style={{ color: 'var(--ink-soft)' }}>
            <strong>PPT</strong> = points per team. Used as the primary ranking so players with
            uneven team counts compete fairly. <strong>Total</strong> is the raw aggregate.
          </p>
        </div>
      </section>
    </div>
  );
}
