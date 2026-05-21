// GET /api/snapshot?instance=<name> — returns the most-recently-published snapshot
// for the given instance (defaults to "default").

import { get } from '@vercel/blob';

function sanitizeInstance(raw) {
  if (raw == null) return 'default';
  const s = String(raw).toLowerCase().trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return s || 'default';
}

function blobKey(instance) {
  return `sweepstake-${instance}.json`;
}

export default async function handler(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const instance = sanitizeInstance(url.searchParams.get('instance'));

  try {
    const result = await get(blobKey(instance), {
      access: 'private',
      useCache: false,
    });
    if (!result || result.statusCode !== 200) {
      return res.status(404).json({ error: `No snapshot for instance "${instance}"` });
    }
    const text = await new Response(result.stream).text();
    res.setHeader('Cache-Control', 'no-store, max-age=0, must-revalidate');
    res.setHeader('Content-Type', 'application/json');
    return res.status(200).send(text);
  } catch (err) {
    if (err?.name === 'BlobNotFoundError') {
      return res.status(404).json({ error: `No snapshot for instance "${instance}"` });
    }
    console.error('Snapshot fetch failed:', err);
    return res.status(500).json({ error: err.message || 'Snapshot fetch failed' });
  }
}
