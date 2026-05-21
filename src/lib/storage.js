const PREFIX = 'wc-sweepstake-v1';
const LEGACY_KEY = 'wc-sweepstake-v1';

function keyFor(instance) {
  return `${PREFIX}:${instance}`;
}

// One-time migration of pre-multi-instance data → the "default" instance.
function migrateLegacyIfNeeded(instance) {
  if (instance !== 'default') return;
  if (localStorage.getItem(keyFor('default'))) return;
  const legacy = localStorage.getItem(LEGACY_KEY);
  if (!legacy) return;
  try {
    JSON.parse(legacy);
    localStorage.setItem(keyFor('default'), legacy);
    localStorage.removeItem(LEGACY_KEY);
  } catch {
    // Not valid JSON — leave it alone.
  }
}

export function loadState(instance = 'default') {
  migrateLegacyIfNeeded(instance);
  try {
    const raw = localStorage.getItem(keyFor(instance));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveState(state, instance = 'default') {
  try {
    localStorage.setItem(keyFor(instance), JSON.stringify(state));
  } catch (err) {
    console.warn('Failed to save state', err);
  }
}

export function deleteInstanceData(instance) {
  localStorage.removeItem(keyFor(instance));
}

export function exportJSON(state) {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `wc-sweepstake-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function importJSON(file) {
  const text = await file.text();
  return JSON.parse(text);
}
