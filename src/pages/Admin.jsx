import { useState, useMemo, useRef, useEffect } from 'react';
import { useStore } from '../lib/store.jsx';
import { STAGES } from '../data/teams.js';
import { exportJSON, importJSON, deleteInstanceData } from '../lib/storage.js';
import { buildInstanceUrl, forgetInstance, DEFAULT_INSTANCE, prettyInstance } from '../lib/instance.js';

const TOKEN_KEY = 'wc-sweepstake-publish-token';

function CloudPublishPanel({ publishToCloud, publishedAt }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || '');
  const [status, setStatus] = useState({ kind: 'idle' });

  useEffect(() => {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  }, [token]);

  async function publish() {
    if (!token) {
      setStatus({ kind: 'error', message: 'Enter your publish token first.' });
      return;
    }
    setStatus({ kind: 'publishing' });
    try {
      const result = await publishToCloud(token);
      setStatus({ kind: 'success', at: result.publishedAt });
    } catch (err) {
      setStatus({ kind: 'error', message: err.message });
    }
  }

  return (
    <div className="rounded-lg p-4 mb-4" style={{ background: 'var(--bg-soft)', border: '1px solid var(--line)' }}>
      <p className="text-xs uppercase tracking-wider font-semibold mb-2" style={{ color: 'var(--ink-soft)' }}>
        Cloud publish (recommended)
      </p>
      <p className="text-sm mb-3" style={{ color: 'var(--ink-soft)' }}>
        One click pushes the current state to Vercel Blob. Share viewers pick it up
        within 30 seconds — no redeploy needed.
      </p>
      <div className="flex gap-2 flex-wrap items-center mb-2">
        <input
          type="password"
          value={token}
          onChange={e => setToken(e.target.value)}
          placeholder="Publish token (matches PUBLISH_TOKEN env var)"
          className="input flex-1 min-w-[240px]"
        />
        <button
          className="btn-primary"
          onClick={publish}
          disabled={status.kind === 'publishing'}
        >
          {status.kind === 'publishing' ? 'Publishing…' : '☁ Publish to cloud'}
        </button>
      </div>

      {status.kind === 'success' && (
        <p className="text-xs" style={{ color: 'var(--mex-green)' }}>
          ✓ Published at {new Date(status.at).toLocaleTimeString()}
        </p>
      )}
      {status.kind === 'error' && (
        <p className="text-xs" style={{ color: 'var(--mex-red)' }}>
          ✗ {status.message}
        </p>
      )}
      {publishedAt && status.kind === 'idle' && (
        <p className="text-xs" style={{ color: 'var(--ink-soft)' }}>
          Last published: {new Date(publishedAt).toLocaleString()}
        </p>
      )}

      <details className="mt-3 text-xs" style={{ color: 'var(--ink-soft)' }}>
        <summary className="cursor-pointer font-medium">Setup (one-time)</summary>
        <ol className="list-decimal pl-5 mt-2 space-y-1">
          <li>Deploy to Vercel: <code className="font-mono bg-white px-1 rounded">vercel deploy --prod</code></li>
          <li>Open the project in the Vercel dashboard → <strong>Storage</strong> → Create a Blob store</li>
          <li>Add an env var <code className="font-mono bg-white px-1 rounded">PUBLISH_TOKEN</code> with any secret string</li>
          <li>Redeploy, then enter that same token above</li>
        </ol>
      </details>
    </div>
  );
}

function ScoreEditor({ m, onSave, onDelete }) {
  const [home, setHome] = useState(m.homeScore ?? '');
  const [away, setAway] = useState(m.awayScore ?? '');
  const [status, setStatus] = useState(m.status);
  const [winner, setWinner] = useState(m.winner || '');
  const needsWinner = m.stage !== 'group' && status === 'finished' && Number(home) === Number(away);

  function save() {
    const patch = {
      homeScore: home === '' ? null : Number(home),
      awayScore: away === '' ? null : Number(away),
      status,
    };
    if (needsWinner) patch.winner = winner;
    onSave(patch);
  }

  return (
    <div className="grid grid-cols-[1fr_auto_1fr_auto_auto] gap-2 items-center text-sm">
      <div className="text-right truncate">{m.home}</div>
      <div className="flex gap-1 items-center">
        <input
          type="number" min="0" value={home} onChange={e => setHome(e.target.value)}
          className="w-12 input text-center"
        />
        <span>–</span>
        <input
          type="number" min="0" value={away} onChange={e => setAway(e.target.value)}
          className="w-12 input text-center"
        />
      </div>
      <div className="truncate">{m.away}</div>
      <select value={status} onChange={e => setStatus(e.target.value)} className="input py-1 text-xs w-28">
        <option value="scheduled">Scheduled</option>
        <option value="live">Live</option>
        <option value="finished">Finished</option>
      </select>
      <div className="flex gap-1">
        {needsWinner && (
          <select value={winner} onChange={e => setWinner(e.target.value)} className="input py-1 text-xs w-32">
            <option value="">Winner?</option>
            <option value={m.home}>{m.home}</option>
            <option value={m.away}>{m.away}</option>
          </select>
        )}
        <button className="btn-primary py-1 px-2 text-xs" onClick={save}>Save</button>
        <button className="btn-ghost py-1 px-2 text-xs" onClick={onDelete}>×</button>
      </div>
    </div>
  );
}

function AddMatch({ onAdd }) {
  const [stage, setStage] = useState('group');
  const [home, setHome] = useState('');
  const [away, setAway] = useState('');
  const [kickoff, setKickoff] = useState('');
  return (
    <div className="bg-stone-50 border border-stone-200 p-3 rounded-lg space-y-2">
      <h4 className="font-semibold text-sm">Add match manually</h4>
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-sm">
        <select value={stage} onChange={e => setStage(e.target.value)} className="input">
          {STAGES.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
        </select>
        <input className="input" placeholder="Home team" value={home} onChange={e => setHome(e.target.value)} />
        <input className="input" placeholder="Away team" value={away} onChange={e => setAway(e.target.value)} />
        <input type="datetime-local" className="input" value={kickoff} onChange={e => setKickoff(e.target.value)} />
        <button
          className="btn-primary"
          onClick={() => {
            if (!home || !away) return;
            onAdd({ stage, home, away, kickoff: kickoff ? new Date(kickoff).toISOString() : null });
            setHome(''); setAway(''); setKickoff('');
          }}
        >Add</button>
      </div>
    </div>
  );
}

function LoadFromCloudButton({ loadFromCloud, instance }) {
  const [status, setStatus] = useState({ kind: 'idle' });
  async function load() {
    if (!confirm(`Replace this device's "${prettyInstance(instance)}" data with the latest published snapshot? Any unsaved local changes here will be lost.`)) return;
    setStatus({ kind: 'loading' });
    try {
      await loadFromCloud();
      setStatus({ kind: 'success' });
    } catch (err) {
      setStatus({ kind: 'error', message: err.message });
    }
  }
  return (
    <>
      <button className="btn-secondary" onClick={load} disabled={status.kind === 'loading'}>
        {status.kind === 'loading' ? 'Loading…' : '☁ Load from cloud'}
      </button>
      {status.kind === 'success' && (
        <span className="text-xs self-center" style={{ color: 'var(--mex-green)' }}>✓ Loaded — now edit and republish.</span>
      )}
      {status.kind === 'error' && (
        <span className="text-xs self-center" style={{ color: 'var(--mex-red)' }}>✗ {status.message}</span>
      )}
    </>
  );
}

export default function Admin() {
  const { state, dispatch, scoreboard, prizes, publishSnapshot, publishToCloud, loadFromCloud, instance } = useStore();
  const shareUrl = buildInstanceUrl(instance, { share: true });
  const ownerUrl = buildInstanceUrl(instance, { share: false });
  const fileRef = useRef(null);

  const grouped = useMemo(() => {
    const g = {};
    for (const m of state.matches) (g[m.stage] ||= []).push(m);
    return g;
  }, [state.matches]);

  function addMatch(data) {
    dispatch({
      type: 'UPSERT_MATCH',
      match: {
        id: `manual-${crypto.randomUUID()}`,
        homeScore: null, awayScore: null,
        status: 'scheduled',
        manualOverride: true,
        ...data,
      },
    });
  }

  function flipCoin(prize, tied) {
    const winner = tied[Math.floor(Math.random() * tied.length)];
    dispatch({ type: 'SET_COIN_FLIP', prize, winnerId: winner.id });
    alert(`🪙 Coin flip: ${winner.name} wins the ${prize === 'topScorer' ? 'Top Scorer' : 'Wooden Spoon'} tie-break!`);
  }

  return (
    <div className="space-y-6">
      <section className="card p-5">
        <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
          <h2 className="text-xl font-bold">Scoring Rules</h2>
          <button
            className="btn-ghost text-sm"
            onClick={() => dispatch({ type: 'TOGGLE_API' })}
          >
            API auto-sync: <strong style={{ color: state.apiEnabled ? 'var(--mex-green)' : 'var(--ink-soft)' }}>
              {state.apiEnabled ? 'ON' : 'OFF'}
            </strong>
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            ['groupWin', 'Group Win'],
            ['groupDraw', 'Group Draw'],
            ['r32', 'Reach R32'],
            ['r16', 'Reach R16'],
            ['qf', 'Reach QF'],
            ['sf', 'Reach SF'],
            ['final', 'Reach Final'],
            ['winner', 'Win Tournament'],
          ].map(([key, label]) => (
            <label key={key} className="block">
              <span className="block text-xs text-stone-500 mb-1">{label}</span>
              <input
                type="number" step="0.5"
                value={state.scoring[key]}
                onChange={e => dispatch({ type: 'UPDATE_SCORING', patch: { [key]: Number(e.target.value) } })}
                className="input"
              />
            </label>
          ))}
        </div>
      </section>

      <section className="card p-5">
        <h2 className="text-xl font-bold mb-3">Tie-break Tools</h2>
        <div className="space-y-3 text-sm">
          {[
            ['topScorer', 'Top Scorer', prizes.topScorer],
            ['woodenSpoon', 'Wooden Spoon', prizes.woodenSpoon],
          ].map(([key, label, prize]) => (
            <div key={key} className="flex items-center justify-between bg-stone-50 border border-stone-200 rounded-lg p-3">
              <div>
                <div className="font-medium">{label}</div>
                {prize?.row ? (
                  <div className="text-xs text-stone-500">
                    Current: <span style={{ color: 'var(--ink)' }}>{prize.row.name}</span>
                    {prize.rule && <span className="ml-2" style={{ color: 'var(--mex-green)' }}>({prize.rule})</span>}
                  </div>
                ) : (
                  <div className="text-xs text-stone-500">No data yet</div>
                )}
              </div>
              {prize?.tied && prize.tied.length > 1 && !prize.rule && (
                <button className="btn-secondary text-xs py-1" onClick={() => flipCoin(key, prize.tied)}>
                  🪙 Coin-flip ({prize.tied.length} tied)
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="card p-5">
        <h2 className="text-xl font-bold mb-3">Match Results</h2>
        <AddMatch onAdd={addMatch} />
        <div className="mt-4 space-y-5">
          {STAGES.map(stage => {
            const matches = grouped[stage.key] || [];
            if (!matches.length) return null;
            return (
              <div key={stage.key}>
                <h3 className="font-semibold mb-2 text-sm uppercase text-stone-500 tracking-wider">{stage.label}</h3>
                <div className="space-y-1">
                  {matches.map(m => (
                    <ScoreEditor
                      key={m.id}
                      m={m}
                      onSave={patch => dispatch({ type: 'UPDATE_MATCH', id: m.id, patch })}
                      onDelete={() => {
                        if (confirm(`Delete match ${m.home} vs ${m.away}?`)) {
                          dispatch({ type: 'DELETE_MATCH', id: m.id });
                        }
                      }}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="card p-5">
        <h2 className="text-xl font-bold mb-3">Data</h2>
        <div className="flex flex-wrap gap-2">
          <button className="btn-secondary" onClick={() => exportJSON(state)}>Export JSON</button>
          <button className="btn-secondary" onClick={() => fileRef.current?.click()}>Import JSON</button>
          <LoadFromCloudButton loadFromCloud={loadFromCloud} instance={instance} />
          <input
            ref={fileRef} type="file" accept="application/json" className="hidden"
            onChange={async e => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                const data = await importJSON(f);
                if (confirm('Replace all current data with imported file?')) {
                  dispatch({ type: 'IMPORT', payload: data });
                }
              } catch {
                alert('Invalid JSON file.');
              }
              e.target.value = '';
            }}
          />
          <button
            className="btn-danger ml-auto"
            onClick={() => {
              if (confirm(`Reset everything in "${prettyInstance(instance)}"? This cannot be undone.`)) {
                dispatch({ type: 'RESET_ALL' });
              }
            }}
          >Reset this sweepstake</button>
          {instance !== DEFAULT_INSTANCE && (
            <button
              className="btn-danger"
              onClick={() => {
                if (confirm(`Delete the entire "${prettyInstance(instance)}" sweepstake and switch to Default?`)) {
                  deleteInstanceData(instance);
                  forgetInstance(instance);
                  window.location.search = '';
                }
              }}
            >Delete sweepstake</button>
          )}
        </div>
        <p className="text-xs mt-3" style={{ color: 'var(--ink-soft)' }}>
          Currently editing: <strong>{prettyInstance(instance)}</strong>
          {' · '}
          <a href={ownerUrl} className="underline">organiser URL</a>
        </p>
      </section>

      <section className="card p-5">
        <h2 className="text-xl font-bold mb-3">Share with players</h2>

        <CloudPublishPanel
          publishToCloud={publishToCloud}
          publishedAt={state.snapshotPublishedAt}
        />

        <details className="mb-4">
          <summary className="cursor-pointer text-sm font-medium" style={{ color: 'var(--ink-soft)' }}>
            Manual snapshot (no Vercel Blob)
          </summary>
          <div className="mt-3 rounded-lg p-3 text-sm" style={{ background: 'var(--bg-soft)' }}>
            <p className="mb-2" style={{ color: 'var(--ink-soft)' }}>
              Downloads <code className="font-mono text-xs px-1 rounded bg-white">data.json</code>.
              Drop it into <code className="font-mono text-xs px-1 rounded bg-white">public/</code> and redeploy.
            </p>
            <button className="btn-secondary" onClick={publishSnapshot}>
              ⬇ Download data.json
            </button>
          </div>
        </details>

        <div>
          <p className="text-xs uppercase tracking-wider font-semibold mb-2" style={{ color: 'var(--ink-soft)' }}>
            Share link for players
          </p>
          <div className="flex gap-2 items-center flex-wrap">
            <input
              readOnly
              value={shareUrl}
              className="input flex-1 font-mono text-xs"
              onFocus={e => e.target.select()}
            />
            <button
              className="btn-secondary"
              onClick={() => {
                navigator.clipboard.writeText(shareUrl);
              }}
            >Copy</button>
            <a
              className="btn-secondary"
              href={`${window.location.pathname}?share`}
              target="_blank"
              rel="noreferrer"
            >Preview</a>
          </div>
        </div>
      </section>
    </div>
  );
}
