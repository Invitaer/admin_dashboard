/**
 * 401 interceptor (TEST FIRST)
 * A 401 on an authenticated endpoint means the session is no longer valid:
 * clear it and redirect to /login so a stale token never leaves the admin
 * stuck on an empty table + error banner (requiring a manual logout/login).
 * A 401 on an /auth/ endpoint (e.g. wrong login credentials) must NOT trigger
 * logout — the error has to surface on the form instead.
 */

jest.mock('@/lib/auth', () => ({
  getToken: jest.fn(() => 'stale-token'),
  logout: jest.fn(),
}));

import { eventsApi, authApi } from '@/lib/api';
import { logout } from '@/lib/auth';

const mockLogout = logout as jest.MockedFunction<typeof logout>;

describe('api request() — 401 interceptor', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    global.fetch = jest.fn();
  });

  it('calls logout() and throws when an authenticated endpoint returns 401', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: async () => ({ message: 'Unauthorized' }),
    } as Response);

    await expect(eventsApi.findAll()).rejects.toThrow();
    expect(mockLogout).toHaveBeenCalledTimes(1);
  });

  it('does NOT call logout() for a 401 on /auth/login (surfaces the credentials error)', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: async () => ({ message: 'Invalid credentials' }),
    } as Response);

    await expect(authApi.login('a@b.com', 'wrong')).rejects.toThrow(
      'Invalid credentials',
    );
    expect(mockLogout).not.toHaveBeenCalled();
  });

  it('does NOT call logout() for non-401 errors (403)', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      status: 403,
      json: async () => ({ message: 'Forbidden' }),
    } as Response);

    await expect(eventsApi.findAll()).rejects.toThrow('Forbidden');
    expect(mockLogout).not.toHaveBeenCalled();
  });

  it('does NOT call logout() for 500 errors', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      status: 500,
      json: async () => ({ message: 'Internal Server Error' }),
    } as Response);

    await expect(eventsApi.findAll()).rejects.toThrow('Internal Server Error');
    expect(mockLogout).not.toHaveBeenCalled();
  });
});
