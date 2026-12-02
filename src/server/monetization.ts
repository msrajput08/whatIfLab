import type { Env } from './types';
export function approvedPublisher(env: Env) {
  return env.ADSENSE_APPROVED === 'true' &&
    /^ca-pub-\d{16}$/.test(env.ADSENSE_PUBLISHER_ID || '') &&
    env.CMP_PROVIDER === 'google'
    ? env.ADSENSE_PUBLISHER_ID!
    : null;
}
export async function publicConfiguration(env: Env) {
  const publisher = approvedPublisher(env);
  let enabled = false,
    analytics = false,
    placements: any[] = [];
  if (env.DB) {
    const rows = await env.DB.prepare(
      "SELECT key,value FROM settings WHERE key IN('ads_enabled','analytics_enabled')",
    ).all<{ key: string; value: string }>();
    enabled = rows.results.some((x) => x.key === 'ads_enabled' && x.value === 'true');
    analytics = rows.results.some((x) => x.key === 'analytics_enabled' && x.value === 'true');
    if (enabled && publisher)
      placements = (
        await env.DB.prepare('SELECT id,slot FROM ad_placements WHERE enabled=1 LIMIT 8').all()
      ).results;
  }
  return { analytics, ads: publisher && enabled ? { publisher, cmp: 'google', placements } : null };
}
export async function adsTxt(env: Env) {
  const publisher = approvedPublisher(env);
  if (!publisher) return new Response('Advertising is not configured.\n', { status: 404 });
  return new Response(`google.com, ${publisher.replace('ca-', '')}, DIRECT, f08c47fec0942fa0\n`, {
    headers: { 'Content-Type': 'text/plain', 'Cache-Control': 'public,max-age=3600' },
  });
}
