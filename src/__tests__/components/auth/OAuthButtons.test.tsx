import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { OAuthButtons } from '@/components/auth/OAuthButtons';

jest.mock('@/lib/api', () => ({
  initiateOAuth: jest.fn(),
  authApi: { login: jest.fn(), register: jest.fn() },
  guestsApi: {},
}));

import { initiateOAuth } from '@/lib/api';

beforeEach(() => {
  jest.clearAllMocks();
});

describe('OAuthButtons', () => {
  describe('rendering', () => {
    it('renders Google button', () => {
      render(<OAuthButtons />);
      expect(screen.getByText(/google/i)).toBeInTheDocument();
    });

    it('renders Facebook button', () => {
      render(<OAuthButtons />);
      expect(screen.getByText(/facebook/i)).toBeInTheDocument();
    });

    it('mode="login" uses "Sign in with..." labels', () => {
      render(<OAuthButtons mode="login" />);
      expect(screen.getByText('Sign in with Google')).toBeInTheDocument();
      expect(screen.getByText('Sign in with Facebook')).toBeInTheDocument();
    });

    it('mode="register" uses "Sign up with..." labels', () => {
      render(<OAuthButtons mode="register" />);
      expect(screen.getByText('Sign up with Google')).toBeInTheDocument();
      expect(screen.getByText('Sign up with Facebook')).toBeInTheDocument();
    });

    it('defaults to login mode labels when mode is not specified', () => {
      render(<OAuthButtons />);
      expect(screen.getByText('Sign in with Google')).toBeInTheDocument();
      expect(screen.getByText('Sign in with Facebook')).toBeInTheDocument();
    });
  });

  describe('interactions', () => {
    it('clicking Google button calls initiateOAuth("google")', () => {
      render(<OAuthButtons mode="login" />);
      fireEvent.click(screen.getByText('Sign in with Google'));
      expect(initiateOAuth).toHaveBeenCalledWith('google');
    });

    it('clicking Facebook button calls initiateOAuth("facebook")', () => {
      render(<OAuthButtons mode="login" />);
      fireEvent.click(screen.getByText('Sign in with Facebook'));
      expect(initiateOAuth).toHaveBeenCalledWith('facebook');
    });

    it('initiateOAuth is NOT called on render (only on click)', () => {
      render(<OAuthButtons />);
      expect(initiateOAuth).not.toHaveBeenCalled();
    });
  });
});
