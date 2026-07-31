/**
 * lib/auth — cached identity and sign-out.
 *
 * The JWT is deliberately absent from this module now: it lives in an httpOnly
 * cookie the browser attaches on its own. What used to be here (setToken /
 * getToken / decodeJwtPayload) put a 7-day admin credential within reach of
 * any script running on the page.
 */
import { clearUser, getUser, logout, setUser } from '@/lib/auth';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

const USER = { id: 'u1', email: 'admin@test.com', name: 'Admin' };

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 200 });
});

describe('cached user', () => {
  it('round-trips through localStorage', () => {
    setUser(USER);
    expect(getUser()).toEqual(USER);
  });

  it('returns null when nothing was cached', () => {
    expect(getUser()).toBeNull();
  });

  it('returns null instead of throwing on corrupted JSON', () => {
    localStorage.setItem('auth_user', '{not json');
    expect(getUser()).toBeNull();
  });

  it('clears the cache', () => {
    setUser(USER);
    clearUser();
    expect(getUser()).toBeNull();
  });
});

describe('logout', () => {
  it('asks the server to drop the cookie — JS cannot clear an httpOnly one', async () => {
    setUser(USER);

    await logout();

    expect(fetch).toHaveBeenCalledWith(
      `${API_URL}/auth/admin/logout`,
      expect.objectContaining({ method: 'POST', credentials: 'include' }),
    );
  });

  it('signs out of the admin app only, leaving the user dashboard session alone', async () => {
    await logout();

    const [url] = (fetch as jest.Mock).mock.calls[0];
    expect(url).toContain('/auth/admin/logout');
    expect(url).not.toContain('/auth/user/');
  });

  it('clears local state even when the request fails', async () => {
    // Otherwise a network blip strands the user on an authenticated screen.
    (global.fetch as jest.Mock).mockRejectedValue(new Error('offline'));
    setUser(USER);

    await logout();

    expect(getUser()).toBeNull();
  });
});
