import { createContext, useContext, useEffect, useMemo, useReducer, useRef } from 'react';
import { DEFAULT_TEAMS, DEFAULT_SCORING } from '../data/teams.js';
import { loadState, saveState } from './storage.js';
import { computeScoreboard, computePrizes } from './scoring.js';
import { fetchSeason, fetchLive, mergeMatches } from './footballApi.js';
import { useShareMode } from './shareMode.js';
import { useInstance, rememberInstance } from './instance.js';

const initialState = {
  participants: [],
  teams: DEFAULT_TEAMS,
  assignments: {},
  excludedTeams: [],
  matches: [],
  scoring: DEFAULT_SCORING,
  coinFlipResults: {},
  drawComplete: false,
  lastSync: null,
  apiEnabled: true,
  snapshotPublishedAt: null, // when the organiser last saved a snapshot
};

function reducer(state, action) {
  switch (action.type) {
    case 'HYDRATE':
      return { ...state, ...action.payload };
    case 'ADD_PARTICIPANT':
      return { ...state, participants: [...state.participants, action.payload] };
    case 'REMOVE_PARTICIPANT': {
      const { [action.id]: _, ...rest } = state.assignments;
      return {
        ...state,
        participants: state.participants.filter(p => p.id !== action.id),
        assignments: rest,
      };
    }
    case 'RENAME_PARTICIPANT':
      return {
        ...state,
        participants: state.participants.map(p =>
          p.id === action.id ? { ...p, name: action.name } : p
        ),
      };
    case 'SET_TEAMS':
      return { ...state, teams: action.teams };
    case 'UPDATE_TEAM_POT':
      return {
        ...state,
        teams: state.teams.map(t => t.name === action.name ? { ...t, pot: action.pot } : t),
      };
    case 'SET_ASSIGNMENTS':
      return {
        ...state,
        assignments: action.assignments,
        excludedTeams: action.excluded || [],
        drawComplete: true,
      };
    case 'RESET_DRAW':
      return { ...state, assignments: {}, excludedTeams: [], drawComplete: false };
    case 'SET_MATCHES':
      return { ...state, matches: action.matches, lastSync: action.lastSync || state.lastSync };
    case 'UPSERT_MATCH': {
      const others = state.matches.filter(m => m.id !== action.match.id);
      return { ...state, matches: [...others, action.match] };
    }
    case 'UPDATE_MATCH':
      return {
        ...state,
        matches: state.matches.map(m =>
          m.id === action.id ? { ...m, ...action.patch, manualOverride: true } : m
        ),
      };
    case 'DELETE_MATCH':
      return { ...state, matches: state.matches.filter(m => m.id !== action.id) };
    case 'UPDATE_SCORING':
      return { ...state, scoring: { ...state.scoring, ...action.patch } };
    case 'SET_COIN_FLIP':
      return { ...state, coinFlipResults: { ...state.coinFlipResults, [action.prize]: action.winnerId } };
    case 'TOGGLE_API':
      return { ...state, apiEnabled: !state.apiEnabled };
    case 'IMPORT':
      return { ...initialState, ...action.payload };
    case 'MARK_PUBLISHED':
      return { ...state, snapshotPublishedAt: action.at };
    case 'RESET_ALL':
      return initialState;
    default:
      return state;
  }
}

const StoreContext = createContext(null);

// Strip organiser-only fields before publishing a snapshot.
function buildPublicSnapshot(state) {
  return {
    publishedAt: Date.now(),
    participants: state.participants,
    teams: state.teams,
    assignments: state.assignments,
    excludedTeams: state.excludedTeams,
    matches: state.matches,
    scoring: state.scoring,
    coinFlipResults: state.coinFlipResults,
    drawComplete: state.drawComplete,
    lastSync: state.lastSync,
  };
}

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const hydrated = useRef(false);
  const shareMode = useShareMode();
  const instance = useInstance();

  // Hydration
  useEffect(() => {
    if (shareMode) {
      // Share viewers read from the cloud snapshot (scoped by instance).
      let cancelled = false;
      const fetchSnapshot = async () => {
        const qs = `instance=${encodeURIComponent(instance)}&t=${Date.now()}`;
        const tryUrls = [`/api/snapshot?${qs}`, `./data.json?t=${Date.now()}`];
        for (const url of tryUrls) {
          try {
            const res = await fetch(url, { cache: 'no-store' });
            if (!res.ok) continue;
            const data = await res.json();
            if (cancelled) return;
            dispatch({ type: 'HYDRATE', payload: data });
            return;
          } catch {
            // try next
          }
        }
        console.warn('No snapshot source available — showing empty state');
      };
      const finish = async () => {
        await fetchSnapshot();
        hydrated.current = true;
      };
      finish();
      const id = setInterval(fetchSnapshot, 30_000);
      return () => { cancelled = true; clearInterval(id); };
    } else {
      const saved = loadState(instance);
      if (saved) dispatch({ type: 'HYDRATE', payload: saved });
      else dispatch({ type: 'RESET_ALL' });
      rememberInstance(instance);
      hydrated.current = true;
    }
  }, [shareMode, instance]);

  // Persist to localStorage (organiser only)
  useEffect(() => {
    if (hydrated.current && !shareMode) saveState(state, instance);
  }, [state, shareMode, instance]);

  // Football API polling — runs in BOTH organiser and share mode so viewers
  // get live scores without depending on the organiser publishing snapshots.
  // Manual overrides (organiser-corrected matches) survive because they
  // travel inside the snapshot and mergeMatches respects the flag.
  const matchesRef = useRef(state.matches);
  useEffect(() => { matchesRef.current = state.matches; }, [state.matches]);

  useEffect(() => {
    if (!state.apiEnabled) return;
    let cancelled = false;

    // Drop pre-2026 matches that were imported by older API endpoints. Manual
    // entries with no kickoff are kept; manually-edited matches stay regardless.
    function pruneStale(matches) {
      const cutoff = new Date('2026-01-01').getTime();
      return matches.filter(m => {
        if (m.manualOverride) return true;
        if (!m.kickoff) return true;
        return new Date(m.kickoff).getTime() >= cutoff;
      });
    }

    async function poll() {
      const [season, live] = await Promise.all([fetchSeason(), fetchLive()]);
      if (cancelled) return;
      const remote = [...season, ...live];
      const pruned = pruneStale(matchesRef.current);
      const merged = mergeMatches(pruned, remote);
      // Only dispatch when something actually changed to avoid render churn.
      if (merged.length !== matchesRef.current.length ||
          merged.some((m, i) => m !== matchesRef.current[i])) {
        dispatch({ type: 'SET_MATCHES', matches: merged, lastSync: Date.now() });
      }
    }

    poll();
    const id = setInterval(poll, 45_000);
    return () => { cancelled = true; clearInterval(id); };
  }, [state.apiEnabled]);

  function publishSnapshot() {
    const snapshot = buildPublicSnapshot(state);
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'data.json';
    a.click();
    URL.revokeObjectURL(url);
    dispatch({ type: 'MARK_PUBLISHED', at: snapshot.publishedAt });
  }

  async function publishToCloud(token) {
    const snapshot = buildPublicSnapshot(state);
    const res = await fetch(`/api/publish?instance=${encodeURIComponent(instance)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify(snapshot),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Publish failed (HTTP ${res.status})`);
    }
    dispatch({ type: 'MARK_PUBLISHED', at: data.publishedAt });
    return data;
  }

  const scoreboard = useMemo(
    () => computeScoreboard(state.matches, state.participants, state.assignments, state.scoring),
    [state.matches, state.participants, state.assignments, state.scoring]
  );

  const prizes = useMemo(
    () => computePrizes(scoreboard, state.matches, state.coinFlipResults),
    [scoreboard, state.matches, state.coinFlipResults]
  );

  const value = { state, dispatch, scoreboard, prizes, shareMode, instance, publishSnapshot, publishToCloud };
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
