import React from 'react';
import { render, screen } from '@testing-library/react';
import RegisterPage from '@/app/register/page';

// Mock next/navigation
jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: jest.fn(), push: jest.fn() }),
}));

// Mock AuthContext
jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    login: jest.fn(),
    register: jest.fn(),
    user: null,
    token: null,
    isLoading: false,
    logout: jest.fn(),
    loginWithToken: jest.fn(),
  }),
}));

// Mock lib/api
jest.mock('@/lib/api', () => ({
  authApi: { login: jest.fn(), register: jest.fn() },
  initiateOAuth: jest.fn(),
  guestsApi: {},
}));

describe('RegisterPage', () => {
  it('renders name input', () => {
    render(<RegisterPage />);
    expect(screen.getByLabelText(/nombre/i)).toBeInTheDocument();
  });

  it('renders email input', () => {
    render(<RegisterPage />);
    expect(screen.getByRole('textbox', { name: /correo/i })).toBeInTheDocument();
  });

  it('renders password input', () => {
    render(<RegisterPage />);
    expect(screen.getByLabelText(/contraseña/i)).toBeInTheDocument();
  });

  it('renders submit button', () => {
    render(<RegisterPage />);
    expect(screen.getByRole('button', { name: /crear cuenta/i })).toBeInTheDocument();
  });

  it('renders Google OAuth button', () => {
    render(<RegisterPage />);
    expect(screen.getByText(/sign up with google/i)).toBeInTheDocument();
  });

  it('renders Facebook OAuth button', () => {
    render(<RegisterPage />);
    expect(screen.getByText(/sign up with facebook/i)).toBeInTheDocument();
  });
});
