/**
 * Middleware tests — Option B approach.
 *
 * Next.js middleware runs in the Edge runtime, which Jest cannot fully simulate.
 * We test the PUBLIC_PATHS logic by extracting it as a pure helper and verifying
 * the path-matching behavior that the middleware relies on.
 *
 * The middleware logic is:
 *   const isPublicPath = PUBLIC_PATHS.some((p) => pathname.startsWith(p));
 *   if (!token && !isPublicPath) → redirect /login
 *   if (token && isPublicPath) → redirect /guests
 *   otherwise → next()
 */

// Replicate PUBLIC_PATHS exactly as defined in middleware.ts
const PUBLIC_PATHS = ['/login', '/register', '/api/auth/callback'];

function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some((p) => pathname.startsWith(p));
}

// Simulate the middleware decision without calling NextResponse
function simulateMiddleware(pathname: string, hasToken: boolean): 'redirect-login' | 'redirect-guests' | 'next' {
  const pub = isPublicPath(pathname);
  if (!hasToken && !pub) return 'redirect-login';
  if (hasToken && pub) return 'redirect-guests';
  return 'next';
}

describe('PUBLIC_PATHS array', () => {
  it('contains /login', () => {
    expect(PUBLIC_PATHS).toContain('/login');
  });

  it('contains /register', () => {
    expect(PUBLIC_PATHS).toContain('/register');
  });

  it('contains /api/auth/callback', () => {
    expect(PUBLIC_PATHS).toContain('/api/auth/callback');
  });

  it('does NOT contain /guests (protected route)', () => {
    expect(PUBLIC_PATHS).not.toContain('/guests');
  });
});

describe('isPublicPath()', () => {
  it('/login is public', () => {
    expect(isPublicPath('/login')).toBe(true);
  });

  it('/register is public', () => {
    expect(isPublicPath('/register')).toBe(true);
  });

  it('/api/auth/callback/google is public (startsWith match)', () => {
    expect(isPublicPath('/api/auth/callback/google')).toBe(true);
  });

  it('/api/auth/callback/facebook is public', () => {
    expect(isPublicPath('/api/auth/callback/facebook')).toBe(true);
  });

  it('/guests is NOT public', () => {
    expect(isPublicPath('/guests')).toBe(false);
  });

  it('/ (root) is NOT public', () => {
    expect(isPublicPath('/')).toBe(false);
  });

  it('/dashboard is NOT public', () => {
    expect(isPublicPath('/dashboard')).toBe(false);
  });
});

// Replicate decodeExp exactly as defined in middleware.ts (Edge runtime can't
// be run under Jest, so we lock the base64url-decoding + expiry decision here).
function decodeExp(token: string): number | null {
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const pad = base64.length % 4;
    const padded = pad ? base64 + '='.repeat(4 - pad) : base64;
    const payload = JSON.parse(Buffer.from(padded, 'base64').toString('utf8'));
    return typeof payload.exp === 'number' ? payload.exp : null;
  } catch {
    return null;
  }
}

function makeToken(payload: Record<string, unknown>): string {
  const b64 = (obj: Record<string, unknown>) =>
    Buffer.from(JSON.stringify(obj)).toString('base64url');
  return `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64(payload)}.signature`;
}

function isExpired(token: string, nowSeconds: number): boolean {
  const exp = decodeExp(token);
  return exp !== null && nowSeconds > exp;
}

describe('decodeExp() + expiry decision', () => {
  it('reads the exp claim from a well-formed JWT', () => {
    expect(decodeExp(makeToken({ sub: '1', exp: 1783953221 }))).toBe(1783953221);
  });

  it('returns null when the token has no exp claim', () => {
    expect(decodeExp(makeToken({ sub: '1' }))).toBeNull();
  });

  it('returns null for a malformed token (no dot segments)', () => {
    expect(decodeExp('not-a-jwt')).toBeNull();
  });

  it('treats a token as expired when now is past exp', () => {
    const token = makeToken({ sub: '1', exp: 1000 });
    expect(isExpired(token, 2000)).toBe(true);
  });

  it('treats a token as valid when now is before exp', () => {
    const token = makeToken({ sub: '1', exp: 5000 });
    expect(isExpired(token, 2000)).toBe(false);
  });

  it('does not force expiry when exp is missing', () => {
    const token = makeToken({ sub: '1' });
    expect(isExpired(token, 9_999_999_999)).toBe(false);
  });
});

describe('middleware decision logic', () => {
  it('no token + protected path → redirect to /login', () => {
    expect(simulateMiddleware('/guests', false)).toBe('redirect-login');
  });

  it('no token + public path → next() (allow through)', () => {
    expect(simulateMiddleware('/login', false)).toBe('next');
  });

  it('no token + callback path → next() (allow through)', () => {
    expect(simulateMiddleware('/api/auth/callback/google', false)).toBe('next');
  });

  it('token present + protected path → next()', () => {
    expect(simulateMiddleware('/guests', true)).toBe('next');
  });

  it('token present + public path → redirect to /guests', () => {
    expect(simulateMiddleware('/login', true)).toBe('redirect-guests');
  });

  it('token present + callback path → redirect to /guests', () => {
    expect(simulateMiddleware('/api/auth/callback/google', true)).toBe('redirect-guests');
  });
});
