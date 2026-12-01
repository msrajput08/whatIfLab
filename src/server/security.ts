import { createRemoteJWKSet, jwtVerify, type JWTPayload, type JWTVerifyGetKey } from 'jose';
import type { Env } from './types';
const keys = new Map<string, ReturnType<typeof createRemoteJWKSet>>();
export async function verifyAdminToken(
  token: string,
  env: Pick<Env, 'ACCESS_TEAM_DOMAIN' | 'ACCESS_AUD' | 'ADMIN_EMAILS'>,
  key?: JWTVerifyGetKey,
) {
  if (
    !env.ACCESS_TEAM_DOMAIN ||
    !/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(env.ACCESS_TEAM_DOMAIN) ||
    !env.ACCESS_AUD ||
    !env.ADMIN_EMAILS
  )
    throw Error('Administration is not configured.');
  let verifier = key || keys.get(env.ACCESS_TEAM_DOMAIN);
  if (!verifier) {
    verifier = createRemoteJWKSet(new URL(env.ACCESS_TEAM_DOMAIN + '/cdn-cgi/access/certs'), {
      timeoutDuration: 5000,
    });
    keys.set(env.ACCESS_TEAM_DOMAIN, verifier as ReturnType<typeof createRemoteJWKSet>);
  }
  const { payload } = await jwtVerify(token, verifier, {
    issuer: env.ACCESS_TEAM_DOMAIN,
    audience: env.ACCESS_AUD,
    algorithms: ['RS256'],
    requiredClaims: ['exp', 'iat', 'email', 'sub'],
  });
  const allowed = env.ADMIN_EMAILS.split(',').map((s) => s.trim().toLowerCase());
  if (typeof payload.email !== 'string' || !allowed.includes(payload.email.toLowerCase()))
    throw Error('Not authorized.');
  return payload as JWTPayload & { email: string };
}
export async function requireAdmin(request: Request, env: Env) {
  const token = request.headers.get('cf-access-jwt-assertion');
  if (!token) throw Error('Authentication required.');
  return verifyAdminToken(token, env);
}
export function sameOrigin(request: Request) {
  const origin = request.headers.get('origin');
  return (
    origin === new URL(request.url).origin &&
    request.headers.get('content-type')?.split(';')[0] === 'application/json'
  );
}
export function securityHeaders(response: Response, path: string, production = false, ads = false) {
  const h = new Headers(response.headers);
  const embed = path.startsWith('/en/embed/') && path !== '/en/embed/';
  const vendors = ads
    ? ' https://*.googlesyndication.com https://*.doubleclick.net https://*.google.com https://*.googleadservices.com https://*.googletagservices.com'
    : '';
  h.set('X-Content-Type-Options', 'nosniff');
  h.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  h.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  h.set(
    'Content-Security-Policy',
    `default-src 'self'; script-src 'self'${vendors}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:${vendors}; font-src 'self'; connect-src 'self'${vendors}; object-src 'none'; base-uri 'none'; form-action 'self'; frame-src 'self'${vendors}; frame-ancestors ${embed ? '*' : "'self'"}`,
  );
  if (!embed) h.set('X-Frame-Options', 'SAMEORIGIN');
  if (production) h.set('Strict-Transport-Security', 'max-age=31536000');
  if (path.startsWith('/admin') || path.startsWith('/api/admin')) {
    h.set('Cache-Control', 'no-store');
    h.set('X-Robots-Tag', 'noindex, nofollow');
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: h,
  });
}
export async function readJson(request: Request, maxBytes = 32768) {
  if (Number(request.headers.get('content-length')) > maxBytes) throw Error('Request too large.');
  const reader = request.body?.getReader();
  if (!reader) throw Error('JSON body required.');
  let size = 0;
  const chunks: Uint8Array[] = [];
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      throw Error('Request too large.');
    }
    chunks.push(value);
  }
  const data = new Uint8Array(size);
  let offset = 0;
  for (const c of chunks) {
    data.set(c, offset);
    offset += c.byteLength;
  }
  return JSON.parse(new TextDecoder().decode(data));
}
export function safeOutbound(value: string) {
  try {
    const u = new URL(value);
    return u.protocol === 'https:' &&
      !u.username &&
      !u.password &&
      !u.port &&
      u.hostname.includes('.')
      ? u.href
      : null;
  } catch {
    return null;
  }
}
