/**
 * @jest-environment node
 *
 * Route handlers use NextRequest/NextResponse which depend on the Web Fetch API
 * (Request, Response, Headers). Node 22 exposes these as native globals, but
 * jest-environment-jsdom shadows them with an older jsdom polyfill that is
 * incompatible with Next.js's spec-extension wrapper. Using the node environment
 * lets Node 22's built-in Fetch API globals satisfy Next.js's import.
 */
import { NextRequest } from 'next/server';
import { GET } from '@/app/api/auth/callback/[provider]/route';
import { SESSION_COOKIE } from '@/lib/session';

/**
 * The API now completes the sign-in itself: it writes the httpOnly cookie and
 * redirects here with a clean URL. This route only checks that the cookie
 * actually landed — it never sees, decodes or sets a token.
 */
function makeRequest(provider: string, { signedIn }: { signedIn: boolean }): NextRequest {
  const req = new NextRequest(`http://localhost/api/auth/callback/${provider}`);
  if (signedIn) req.cookies.set(SESSION_COOKIE, 'cookie-jwt');
  return req;
}

const ctx = (provider: string) => ({ params: Promise.resolve({ provider }) });

const locationOf = (res: Response) => res.headers.get('location') ?? '';

describe('GET /api/auth/callback/[provider]', () => {
  it.each(['google', 'facebook'])('sends a signed-in %s visitor to /guests', async (provider) => {
    const res = await GET(makeRequest(provider, { signedIn: true }), ctx(provider));

    expect(res.status).toBeGreaterThanOrEqual(300);
    expect(res.status).toBeLessThan(400);
    expect(locationOf(res)).toContain('/guests');
  });

  it('never sets a cookie of its own — the API owns the session', async () => {
    const res = await GET(makeRequest('google', { signedIn: true }), ctx('google'));

    // It used to re-write the JWT as a JS-readable cookie, which is exactly
    // what made an XSS able to steal an admin session.
    expect(res.headers.get('set-cookie')).toBeNull();
  });

  it('bounces back to /login when the cookie never arrived', async () => {
    const res = await GET(makeRequest('google', { signedIn: false }), ctx('google'));

    expect(locationOf(res)).toContain('/login?error=oauth_failed');
  });

  it('covers the refusal path: a non-admin is redirected without a cookie', async () => {
    // The API sends non-admins to /login?error=forbidden and sets nothing, so
    // if one ever lands here the missing cookie is what stops them.
    const res = await GET(makeRequest('facebook', { signedIn: false }), ctx('facebook'));

    expect(locationOf(res)).toContain('/login');
    expect(locationOf(res)).not.toContain('/guests');
  });

  it('rejects an unknown provider outright', async () => {
    const res = await GET(makeRequest('twitter', { signedIn: true }), ctx('twitter'));

    expect(locationOf(res)).toContain('/login?error=oauth_failed');
  });
});
