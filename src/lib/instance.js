// Multi-instance support: each sweepstake (work, family, pub…) is scoped by an
// `instance` URL param. Data is partitioned in localStorage and in Vercel Blob.

export const DEFAULT_INSTANCE = 'default';
const INDEX_KEY = 'wc-sweepstake-instances';

export function sanitizeInstance(raw) {
  if (raw == null) return DEFAULT_INSTANCE;
  const s = String(raw)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return s || DEFAULT_INSTANCE;
}

export function useInstance() {
  const params = new URLSearchParams(window.location.search);
  return sanitizeInstance(params.get('instance'));
}

export function listInstances() {
  try {
    const arr = JSON.parse(localStorage.getItem(INDEX_KEY) || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch { return []; }
}

export function rememberInstance(name) {
  const list = listInstances();
  if (!list.includes(name)) {
    list.push(name);
    localStorage.setItem(INDEX_KEY, JSON.stringify(list));
  }
}

export function forgetInstance(name) {
  const list = listInstances().filter(n => n !== name);
  localStorage.setItem(INDEX_KEY, JSON.stringify(list));
}

export function switchToInstance(name) {
  const safe = sanitizeInstance(name);
  const params = new URLSearchParams(window.location.search);
  if (safe === DEFAULT_INSTANCE) params.delete('instance');
  else params.set('instance', safe);
  const query = params.toString();
  window.location.search = query ? `?${query}` : '';
}

export function buildInstanceUrl(instance, { share = false } = {}) {
  const params = new URLSearchParams();
  if (share) params.set('share', '');
  if (instance && instance !== DEFAULT_INSTANCE) params.set('instance', instance);
  const query = params.toString().replace('share=', 'share');
  return `${window.location.origin}${window.location.pathname}${query ? '?' + query : ''}`;
}

// Friendly display name: "work-team" → "Work Team"
export function prettyInstance(name) {
  return name
    .split('-')
    .filter(Boolean)
    .map(s => s[0].toUpperCase() + s.slice(1))
    .join(' ');
}
