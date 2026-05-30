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

// Mock decodeJwtPayload BEFORE importing the route handler
jest.mock('@/lib/auth', () => ({
  decodeJwtPayload: jest.fn(),
}));

import { GET } from '@/app/api/auth/callback/[provider]/route';
import { decodeJwtPayload } from '@/lib/auth';

const mockDecode = decodeJwtPayload as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
});

function makeRequest(provider: string, token?: string): NextRequest {
  const url = token
    ? `http://localhost/api/auth/callback/${provider}?token=${token}`
    : `http://localhost/api/auth/callback/${provider}`;
  return new NextRequest(url);
}

async function resolveParams(provider: string): Promise<{ params: Promise<{ provider: string }> }> {
  return { params: Promise.resolve({ provider }) };
}

describe('GET /api/auth/callback/[provider]', () => {
  describe('valid token + valid provider', () => {
    it('redirects to /guests with 307/302 status', async () => {
      mockDecode.mockReturnValue({ id: 'u1', email: 'u@test.com', name: 'User' });
      const req = makeRequest('google', 'valid.jwt.token');
      const ctx = await resolveParams('google');
      const res = await GET(req, ctx);
      expect(res.status).toBeGreaterThanOrEqual(300);
      expect(res.status).toBeLessThan(400);
      expect(res.headers.get('location')).toContain('/guests');
    });

    it('sets auth_token cookie on success', async () => {
      mockDecode.mockReturnValue({ id: 'u1', email: 'u@test.com', name: 'User' });
      const req = makeRequest('google', 'valid.jwt.token');
      const ctx = await resolveParams('google');
      const res = await GET(req, ctx);
      const setCookie = res.headers.get('set-cookie');
      expect(setCookie).toContain('auth_token');
    });

    it('works with facebook provider', async () => {
      mockDecode.mockReturnValue({ id: 'u2', email: 'fb@test.com', name: 'FB User' });
      const req = makeRequest('facebook', 'fb.jwt.token');
      const ctx = await resolveParams('facebook');
      const res = await GET(req, ctx);
      expect(res.headers.get('location')).toContain('/guests');
    });
  });

  describe('missing token', () => {
    it('redirects to /login?error=oauth_failed when token param is absent', async () => {
      const req = makeRequest('google'); // no ?token
      const ctx = await resolveParams('google');
      const res = await GET(req, ctx);
      const location = res.headers.get('location') ?? '';
      expect(res.status).toBeGreaterThanOrEqual(300);
      expect(res.status).toBeLessThan(400);
      expect(location).toContain('/login');
      expect(location).toContain('oauth_failed');
    });

    it('does NOT set auth_token cookie on missing token', async () => {
      const req = makeRequest('google');
      const ctx = await resolveParams('google');
      const res = await GET(req, ctx);
      const setCookie = res.headers.get('set-cookie') ?? '';
      expect(setCookie).not.toContain('auth_token');
    });
  });

  describe('malformed token', () => {
    it('redirects to /login?error=oauth_failed when decodeJwtPayload returns null', async () => {
      mockDecode.mockReturnValue(null); // simulate malformed / bad signature
      const req = makeRequest('google', 'not-a-real-jwt');
      const ctx = await resolveParams('google');
      const res = await GET(req, ctx);
      const location = res.headers.get('location') ?? '';
      expect(location).toContain('/login');
      expect(location).toContain('oauth_failed');
    });
  });

  describe('invalid provider', () => {
    it('redirects to /login?error=oauth_failed for unknown provider (twitter)', async () => {
      const req = makeRequest('twitter', 'some.jwt.token');
      const ctx = await resolveParams('twitter');
      const res = await GET(req, ctx);
      const location = res.headers.get('location') ?? '';
      expect(location).toContain('/login');
      expect(location).toContain('oauth_failed');
    });

    it('does NOT call decodeJwtPayload for an invalid provider', async () => {
      const req = makeRequest('twitter', 'some.jwt.token');
      const ctx = await resolveParams('twitter');
      await GET(req, ctx);
      expect(mockDecode).not.toHaveBeenCalled();
    });
  });
});
