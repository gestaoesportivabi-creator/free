import { createHash } from 'node:crypto';

// A lookup hint, never a session or permission. Do not expose stored video URLs.
export function waVideoRef(value?: string | null): string | undefined {
  if (!value || value.length > 2048) return;
  try {
    const u = new URL(value);
    if (u.protocol !== 'https:' || u.username || u.password || u.port) return;
    const host = u.hostname.replace(/^(www|m)\./, '');
    const id = host === 'youtu.be' ? u.pathname.slice(1) : host !== 'youtube.com' ? null
      : u.pathname === '/watch' ? u.searchParams.get('v')
      : /^\/(?:live|embed|shorts)\/([\w-]{11})\/?$/.exec(u.pathname)?.[1];
    if (!id || !/^[\w-]{11}$/.test(id)) return;
    return createHash('sha256').update('scout21:video:'+id).digest('hex');
  } catch { return; }
}
