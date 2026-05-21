import { useState } from 'react';
import {
  listInstances, switchToInstance, prettyInstance,
  sanitizeInstance, DEFAULT_INSTANCE,
} from '../lib/instance.js';

export default function InstanceSwitcher({ current }) {
  const [opening, setOpening] = useState(false);
  const all = Array.from(new Set([DEFAULT_INSTANCE, ...listInstances(), current])).sort();

  function handleSelect(value) {
    if (value === '__new__') {
      const raw = prompt('Name this sweepstake (e.g. "work", "family", "pub"):');
      if (!raw) return;
      const safe = sanitizeInstance(raw);
      if (safe === current) return;
      switchToInstance(safe);
    } else if (value !== current) {
      switchToInstance(value);
    }
  }

  return (
    <div className="flex items-center gap-1.5 text-xs px-2 py-1 rounded-lg"
      style={{ background: 'var(--bg-soft)', border: '1px solid var(--line)' }}>
      <span className="font-semibold" style={{ color: 'var(--ink-soft)' }}>📋</span>
      <select
        value={current}
        onChange={e => handleSelect(e.target.value)}
        onFocus={() => setOpening(true)}
        onBlur={() => setOpening(false)}
        className="bg-transparent outline-none font-semibold cursor-pointer"
        style={{ color: 'var(--ink)' }}
        title="Switch sweepstake"
      >
        {all.map(n => (
          <option key={n} value={n}>{prettyInstance(n)}</option>
        ))}
        <option value="__new__">+ New sweepstake…</option>
      </select>
    </div>
  );
}
