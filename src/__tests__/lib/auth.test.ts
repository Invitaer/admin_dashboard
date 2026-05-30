import { decodeJwtPayload, getUserFromToken } from '@/lib/auth';

// Helper: build a real base64url-encoded JWT with the given payload
function makeJwt(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  const body = btoa(JSON.stringify(payload))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return `${header}.${body}.fake-signature`;
}

describe('decodeJwtPayload', () => {
  it('returns correct User shape from a valid JWT using sub claim', () => {
    const token = makeJwt({ sub: 'user-123', email: 'test@example.com', name: 'Test User' });
    const result = decodeJwtPayload(token);
    expect(result).toEqual({ id: 'user-123', email: 'test@example.com', name: 'Test User' });
  });

  it('falls back to id claim when sub is absent', () => {
    const token = makeJwt({ id: 'user-456', email: 'other@example.com', name: 'Other User' });
    const result = decodeJwtPayload(token);
    expect(result).toEqual({ id: 'user-456', email: 'other@example.com', name: 'Other User' });
  });

  it('handles base64url tokens that require padding (length % 4 != 0)', () => {
    // The makeJwt helper already strips padding — this tests the re-padding logic
    const token = makeJwt({ sub: 'pad-test', email: 'pad@example.com', name: 'Pad' });
    // Strip any trailing = to ensure unpadded input hits the padding branch
    const [h, b, s] = token.split('.');
    const unpadded = `${h}.${b.replace(/=+$/, '')}.${s}`;
    const result = decodeJwtPayload(unpadded);
    expect(result).toEqual({ id: 'pad-test', email: 'pad@example.com', name: 'Pad' });
  });

  it('returns null when token has fewer than 2 segments', () => {
    expect(decodeJwtPayload('onlyone')).toBeNull();
  });

  it('returns null for empty string', () => {
    expect(decodeJwtPayload('')).toBeNull();
  });

  it('returns null when the payload segment is not valid base64', () => {
    expect(decodeJwtPayload('header.!!!invalid!!!.sig')).toBeNull();
  });

  it('returns null when the payload is valid base64 but not JSON', () => {
    const badPayload = btoa('not-json').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    expect(decodeJwtPayload(`header.${badPayload}.sig`)).toBeNull();
  });
});

describe('getUserFromToken', () => {
  beforeEach(() => {
    // Clear any auth_token cookie before each test
    Object.defineProperty(document, 'cookie', {
      writable: true,
      value: '',
    });
  });

  it('returns null when no auth_token cookie is present', () => {
    // document.cookie is empty — getToken() returns null
    const result = getUserFromToken();
    expect(result).toBeNull();
  });

  it('returns decoded User when auth_token cookie holds a valid JWT', () => {
    const token = makeJwt({ sub: 'cookie-user', email: 'cookie@example.com', name: 'Cookie' });
    Object.defineProperty(document, 'cookie', {
      writable: true,
      value: `auth_token=${token}`,
    });
    const result = getUserFromToken();
    expect(result).toEqual({ id: 'cookie-user', email: 'cookie@example.com', name: 'Cookie' });
  });
});
