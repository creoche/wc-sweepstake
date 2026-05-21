// POST /api/publish?instance=<name> — writes a per-instance snapshot to Vercel Blob.
// Auth: `Authorization: Bearer <PUBLISH_TOKEN>` (set as env var on Vercel).

import { put } from '@vercel/blob';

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
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const expected = process.env.PUBLISH_TOKEN;
  if (!expected) {
    return res.status(500).json({
      error: 'PUBLISH_TOKEN env var not configured. Add it in the Vercel dashboard.',
    });
  }

  const auth = req.headers.authorization || '';
  const provided = auth.replace(/^Bearer\s+/i, '');
  if (provided !== expected) {
    return res.status(401).json({ error: 'Invalid publish token' });
  }

  const url = new URL(req.url, `http://${req.headers.host}`);
  const instance = sanitizeInstance(url.searchParams.get('instance'));

  try {
    const snapshot = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    snapshot.publishedAt = Date.now();
    snapshot.instance = instance;

    const blob = await put(blobKey(instance), JSON.stringify(snapshot), {
      access: 'private',
      contentType: 'application/json',
      allowOverwrite: true,
      addRandomSuffix: false,
      cacheControlMaxAge: 0,
    });

    return res.status(200).json({
      url: blob.url,
      instance,
      publishedAt: snapshot.publishedAt,
      size: blob.size,
    });
  } catch (err) {
    console.error('Publish failed:', err);
    return res.status(500).json({ error: err.message || 'Publish failed' });
  }
}
