import React from 'react';
import { render, screen } from '@testing-library/react';
import LoginPage from '@/app/login/page';

// Mock next/navigation
jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: jest.fn(), push: jest.fn() }),
}));

// Mock AuthContext
jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    login: jest.fn(),
    user: null,
    token: null,
    isLoading: false,
    logout: jest.fn(),
    loginWithToken: jest.fn(),
    register: jest.fn(),
  }),
}));

// Mock lib/api so no real HTTP calls fire
jest.mock('@/lib/api', () => ({
  authApi: { login: jest.fn(), register: jest.fn() },
  initiateOAuth: jest.fn(),
  guestsApi: {},
}));

describe('LoginPage', () => {
  it('renders email input', () => {
    render(<LoginPage />);
    expect(screen.getByRole('textbox', { name: /correo/i })).toBeInTheDocument();
  });

  it('renders password input', () => {
    render(<LoginPage />);
    // password inputs don't have role="textbox" — query by label text
    expect(screen.getByLabelText(/contraseña/i)).toBeInTheDocument();
  });

  it('renders submit button', () => {
    render(<LoginPage />);
    expect(screen.getByRole('button', { name: /iniciar sesión/i })).toBeInTheDocument();
  });

  it('renders Google OAuth button', () => {
    render(<LoginPage />);
    expect(screen.getByText(/sign in with google/i)).toBeInTheDocument();
  });

  it('renders Facebook OAuth button', () => {
    render(<LoginPage />);
    expect(screen.getByText(/sign in with facebook/i)).toBeInTheDocument();
  });
});
