import React from 'react';
import { render, screen, act } from '@testing-library/react';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';

// Mock lib/api so authApi.login doesn't make real HTTP calls
jest.mock('@/lib/api', () => ({
  authApi: {
    login: jest.fn(),
    register: jest.fn(),
  },
  initiateOAuth: jest.fn(),
}));

// Mock lib/auth cookie/localStorage helpers to avoid jsdom limitations
jest.mock('@/lib/auth', () => {
  const actual = jest.requireActual('@/lib/auth');
  return {
    ...actual,
    setToken: jest.fn(),
    clearToken: jest.fn(),
    setUser: jest.fn(),
    clearUser: jest.fn(),
    getUser: jest.fn(() => null),
    getToken: jest.fn(() => null),
    getUserFromToken: jest.fn(() => null),
  };
});

import { authApi } from '@/lib/api';
import { getUser, getUserFromToken } from '@/lib/auth';

// Helper: a consumer component that exposes context values via test ids
function AuthConsumer() {
  const { user, token, isLoading, login, logout, loginWithToken } = useAuth();
  return (
    <div>
      <span data-testid="user">{user ? JSON.stringify(user) : 'null'}</span>
      <span data-testid="token">{token ?? 'null'}</span>
      <span data-testid="loading">{isLoading ? 'loading' : 'ready'}</span>
      <button
        onClick={() => login('a@b.com', 'pass')}
        data-testid="btn-login"
      >
        login
      </button>
      <button onClick={() => logout()} data-testid="btn-logout">
        logout
      </button>
      <button
        onClick={() => loginWithToken('TOKEN')}
        data-testid="btn-login-token"
      >
        loginWithToken
      </button>
    </div>
  );
}

function renderWithProvider() {
  return render(
    <AuthProvider>
      <AuthConsumer />
    </AuthProvider>
  );
}

// Helper: make a minimal valid JWT with given payload
function makeJwt(payload: Record<string, unknown>): string {
  const b64 = (obj: unknown) =>
    btoa(JSON.stringify(obj))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  return `${b64({ alg: 'HS256' })}.${b64(payload)}.sig`;
}

beforeEach(() => {
  jest.clearAllMocks();
  // Default: no saved user/token
  (getUser as jest.Mock).mockReturnValue(null);
  (getUserFromToken as jest.Mock).mockReturnValue(null);
  // Suppress window.location.href navigation errors in jsdom.
  // jsdom marks window.location non-configurable, so we delete it first then reassign.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  delete (window as any).location;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (window as any).location = { href: '' };
});

describe('AuthContext — login()', () => {
  it('calls authApi.login and sets user + token state', async () => {
    const fakeUser = { id: '1', email: 'a@b.com', name: 'Alice' };
    (authApi.login as jest.Mock).mockResolvedValueOnce({
      access_token: 'tok123',
      user: fakeUser,
    });

    renderWithProvider();

    await act(async () => {
      screen.getByTestId('btn-login').click();
    });

    expect(authApi.login).toHaveBeenCalledWith('a@b.com', 'pass');
    expect(screen.getByTestId('user').textContent).toContain('Alice');
  });
});

describe('AuthContext — logout()', () => {
  it('clears user and token after logout', async () => {
    const fakeUser = { id: '1', email: 'a@b.com', name: 'Alice' };
    (authApi.login as jest.Mock).mockResolvedValueOnce({
      access_token: 'tok123',
      user: fakeUser,
    });

    renderWithProvider();

    await act(async () => {
      screen.getByTestId('btn-login').click();
    });

    act(() => {
      screen.getByTestId('btn-logout').click();
    });

    expect(screen.getByTestId('user').textContent).toBe('null');
    expect(screen.getByTestId('token').textContent).toBe('null');
  });
});

describe('AuthContext — loginWithToken()', () => {
  it('decodes a valid JWT and sets user + token state', async () => {
    const payload = { sub: 'u-99', email: 'tok@test.com', name: 'Token User' };
    const validToken = makeJwt(payload);

    // Override the btn-login-token so we can pass our specific token
    function TokenConsumer() {
      const { user, loginWithToken } = useAuth();
      return (
        <div>
          <span data-testid="user2">{user ? JSON.stringify(user) : 'null'}</span>
          <button onClick={() => loginWithToken(validToken)} data-testid="btn-lt">
            lt
          </button>
        </div>
      );
    }

    render(
      <AuthProvider>
        <TokenConsumer />
      </AuthProvider>
    );

    await act(async () => {
      screen.getByTestId('btn-lt').click();
    });

    const userText = screen.getByTestId('user2').textContent;
    expect(userText).toContain('tok@test.com');
    expect(userText).toContain('Token User');
  });

  it('does nothing when token is invalid (no crash)', async () => {
    function BadTokenConsumer() {
      const { user, loginWithToken } = useAuth();
      return (
        <div>
          <span data-testid="user3">{user ? JSON.stringify(user) : 'null'}</span>
          <button onClick={() => loginWithToken('not.valid')} data-testid="btn-bad">
            bad
          </button>
        </div>
      );
    }

    render(
      <AuthProvider>
        <BadTokenConsumer />
      </AuthProvider>
    );

    await act(async () => {
      screen.getByTestId('btn-bad').click();
    });

    expect(screen.getByTestId('user3').textContent).toBe('null');
  });
});

describe('AuthContext — mount hydration', () => {
  it('hydrates user from localStorage on mount when getUser() returns a value', async () => {
    const savedUser = { id: 'ls-1', email: 'saved@test.com', name: 'Saved' };
    (getUser as jest.Mock).mockReturnValueOnce(savedUser);

    renderWithProvider();

    // Wait for useEffect to fire
    await act(async () => {});

    expect(screen.getByTestId('user').textContent).toContain('Saved');
  });

  it('falls back to getUserFromToken() when getUser() is null', async () => {
    const cookieUser = { id: 'ck-1', email: 'cookie@test.com', name: 'Cookie' };
    (getUser as jest.Mock).mockReturnValueOnce(null);
    (getUserFromToken as jest.Mock).mockReturnValueOnce(cookieUser);

    renderWithProvider();

    await act(async () => {});

    expect(screen.getByTestId('user').textContent).toContain('Cookie');
  });
});
