import { NavLink } from 'react-router-dom';
import { useStore } from '../lib/store.jsx';
import { useShareMode } from '../lib/shareMode.js';
import { prettyInstance, DEFAULT_INSTANCE } from '../lib/instance.js';
import InstanceSwitcher from './InstanceSwitcher.jsx';
import Flag from './Flag.jsx';

const ALL_TABS = [
  { to: '/', label: 'Dashboard', end: true, public: true },
  { to: '/fixtures', label: 'Fixtures', public: true },
  { to: '/setup', label: 'Setup', public: false },
  { to: '/admin', label: 'Admin', public: false },
];

export default function Layout({ children }) {
  const { state, instance } = useStore();
  const liveCount = state.matches.filter(m => m.status === 'live').length;
  const shareMode = useShareMode();
  const tabs = ALL_TABS.filter(t => t.public || !shareMode);
  const instanceLabel = prettyInstance(instance);

  return (
    <div className="min-h-screen flex flex-col">
      <div className="host-stripe h-1.5"></div>
      <header className="bg-white/90 backdrop-blur sticky top-0 z-10 border-b" style={{ borderColor: 'var(--line)' }}>
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="relative">
              <span className="text-3xl">⚽</span>
            </div>
            <div>
              <h1 className="text-lg font-bold leading-tight tracking-tight flex items-center gap-2 flex-wrap">
                <span>{instanceLabel} Sweepstake</span>
                <span className="inline-flex items-center gap-1 align-middle text-xs font-semibold px-2 py-0.5 rounded-full" style={{ background: 'var(--bg-soft)', color: 'var(--ink-soft)' }}>
                  2026
                </span>
              </h1>
              <p className="text-xs flex items-center gap-1.5" style={{ color: 'var(--ink-soft)' }}>
                <Flag flag="🇺🇸" name="United States" w={20} style={{ height: '0.85em', width: 'auto' }} />
                <Flag flag="🇲🇽" name="Mexico" w={20} style={{ height: '0.85em', width: 'auto' }} />
                <Flag flag="🇨🇦" name="Canada" w={20} style={{ height: '0.85em', width: 'auto' }} />
                <span className="opacity-50">·</span>
                <span>{state.participants.length} players</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {!shareMode && <InstanceSwitcher current={instance} />}
            {liveCount > 0 && (
              <div className="flex items-center gap-2 text-sm px-3 py-1.5 rounded-full"
                style={{ background: 'rgba(206, 17, 38, 0.08)', border: '1px solid rgba(206, 17, 38, 0.25)' }}>
                <span className="pulse-dot"></span>
                <span className="font-medium" style={{ color: 'var(--mex-red)' }}>{liveCount} live</span>
              </div>
            )}
          </div>

          <nav className="flex gap-1 overflow-x-auto">
            {tabs.map(t => (
              <NavLink
                key={t.to}
                to={t.to}
                end={t.end}
                className={({ isActive }) =>
                  `px-3 py-2 rounded-lg text-sm font-medium transition whitespace-nowrap ${
                    isActive
                      ? 'text-white shadow-sm'
                      : 'hover:bg-slate-100'
                  }`
                }
                style={({ isActive }) => isActive ? { background: 'var(--mex-green)' } : { color: 'var(--ink-soft)' }}
              >
                {t.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 py-6">{children}</main>

      <footer className="border-t py-4 text-center text-xs"
        style={{ borderColor: 'var(--line)', color: 'var(--ink-soft)' }}>
        {shareMode
          ? <>📡 Read-only · live scores every 45s · snapshot every 30s</>
          : <>Local-only · data in your browser</>} ·{' '}
        {state.lastSync ? `synced ${new Date(state.lastSync).toLocaleTimeString()}` : 'manual mode'}
      </footer>
    </div>
  );
}
