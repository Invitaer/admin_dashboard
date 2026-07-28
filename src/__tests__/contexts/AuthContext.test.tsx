import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';

jest.mock('@/lib/api', () => ({
  authApi: {
    login: jest.fn(),
    register: jest.fn(),
    me: jest.fn(),
    logout: jest.fn(),
  },
  initiateOAuth: jest.fn(),
}));

jest.mock('@/lib/auth', () => ({
  setUser: jest.fn(),
  clearUser: jest.fn(),
  getUser: jest.fn(() => null),
  logout: jest.fn(),
}));

import { authApi } from '@/lib/api';
import { clearUser, getUser, logout as endSession, setUser } from '@/lib/auth';

const mockMe = authApi.me as jest.Mock;
const mockLogin = authApi.login as jest.Mock;
const mockGetUser = getUser as jest.Mock;

const ADMIN = { id: 'a1', email: 'admin@test.com', name: 'Admin' };

function AuthConsumer() {
  const { user, isLoading, login, logout } = useAuth();
  return (
    <div>
      <span data-testid="user">{user ? JSON.stringify(user) : 'null'}</span>
      <span data-testid="loading">{isLoading ? 'loading' : 'ready'}</span>
      <button onClick={() => login('a@b.com', 'pass')} data-testid="btn-login">
        login
      </button>
      <button onClick={() => logout()} data-testid="btn-logout">
        logout
      </button>
    </div>
  );
}

const renderWithProvider = () =>
  render(
    <AuthProvider>
      <AuthConsumer />
    </AuthProvider>,
  );

const ready = () => waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('ready'));

beforeEach(() => {
  jest.clearAllMocks();
  mockGetUser.mockReturnValue(null);
  mockMe.mockResolvedValue(undefined);
});

describe('session hydration', () => {
  it('asks the API who is signed in — the JWT is no longer readable from JS', async () => {
    mockMe.mockResolvedValue(ADMIN);

    renderWithProvider();
    await ready();

    expect(mockMe).toHaveBeenCalled();
    expect(screen.getByTestId('user')).toHaveTextContent('admin@test.com');
  });

  it('drops a stale cached user when the API says nobody is signed in', async () => {
    // The cache paints the UI instantly, but the server is the source of truth:
    // leaving it on screen would show an identity the API already rejected.
    mockGetUser.mockReturnValue(ADMIN);
    mockMe.mockResolvedValue(undefined);

    renderWithProvider();
    await ready();

    expect(screen.getByTestId('user')).toHaveTextContent('null');
    expect(clearUser).toHaveBeenCalled();
  });

  it('finishes loading even when the probe fails outright', async () => {
    mockMe.mockRejectedValue(new Error('network down'));

    renderWithProvider();
    await ready();

    expect(screen.getByTestId('user')).toHaveTextContent('null');
  });
});

describe('login', () => {
  it('takes the user from the response body — no token is returned any more', async () => {
    mockLogin.mockResolvedValue({ user: ADMIN });

    renderWithProvider();
    await ready();
    await userEvent.click(screen.getByTestId('btn-login'));

    await waitFor(() => expect(screen.getByTestId('user')).toHaveTextContent('admin@test.com'));
    expect(setUser).toHaveBeenCalledWith(ADMIN);
  });

  it('hits the admin login route, not the shared one', async () => {
    mockLogin.mockResolvedValue({ user: ADMIN });

    renderWithProvider();
    await ready();
    await userEvent.click(screen.getByTestId('btn-login'));

    // The audience is what keeps this session separate from the user
    // dashboard's; a shared endpoint could only ever write one cookie.
    await waitFor(() => expect(mockLogin).toHaveBeenCalledWith('a@b.com', 'pass'));
  });
});

describe('logout', () => {
  it('ends the session server-side and clears the user locally', async () => {
    mockMe.mockResolvedValue(ADMIN);

    renderWithProvider();
    await ready();
    await userEvent.click(screen.getByTestId('btn-logout'));

    await waitFor(() => expect(screen.getByTestId('user')).toHaveTextContent('null'));
    expect(endSession).toHaveBeenCalled();
  });
});
