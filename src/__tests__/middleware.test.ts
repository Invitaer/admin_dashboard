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
