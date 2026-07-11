/**
 * 5.6 — /events/[eventId]/guests page tests
 * Mocks React.use() to supply params without async page unwrap.
 */
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import EventGuestsPage from '@/app/(dashboard)/events/[eventId]/guests/page';

// Mock React.use() to return the params object synchronously
jest.mock('react', () => ({
  ...jest.requireActual('react'),
  use: jest.fn(() => ({ eventId: 'abc123' })),
}));

// Mock next/navigation
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
}));

const mockGuests = [
  {
    id: 'g1',
    name: 'Ana García',
    phone: '555-1234',
    email: 'ana@example.com',
    tableId: null,
    rsvpStatus: 'PENDING',
    rsvpMessage: '¡Ahí estaremos, felicidades!',
    invitationSent: false,
    eventId: 'abc123',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
];

const mockEvent = {
  id: 'abc123',
  name: 'Boda García',
  slug: 'boda-garcia',
  date: '2026-06-15T00:00:00.000Z',
  userId: 'user-1',
  createdAt: '2026-01-01T00:00:00.000Z',
};

const mockGuestsFindAll = jest.fn();
const mockEventsFindOne = jest.fn();

jest.mock('@/lib/api', () => ({
  guestsApi: {
    findAll: (...args: unknown[]) => mockGuestsFindAll(...args),
    findOne: jest.fn().mockResolvedValue({ id: 'g1', name: 'Ana García', phone: '555-1234', email: 'ana@example.com', tableId: null, rsvpStatus: 'PENDING', invitationSent: false, eventId: 'abc123', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' }),
    create: jest.fn().mockResolvedValue({ id: 'g1', name: 'Ana García', phone: '555-1234', email: 'ana@example.com', tableId: null, rsvpStatus: 'PENDING', invitationSent: false, eventId: 'abc123', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' }),
    update: jest.fn().mockResolvedValue({ id: 'g1', name: 'Ana García', phone: '555-1234', email: 'ana@example.com', tableId: null, rsvpStatus: 'PENDING', invitationSent: false, eventId: 'abc123', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' }),
    remove: jest.fn().mockResolvedValue(undefined),
  },
  eventsApi: {
    findAll: jest.fn().mockResolvedValue([{ id: 'abc123', name: 'Boda García', slug: 'boda-garcia', date: '2026-06-15T00:00:00.000Z', userId: 'user-1', createdAt: '2026-01-01T00:00:00.000Z' }]),
    findOne: (...args: unknown[]) => mockEventsFindOne(...args),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  },
}));

// Provide a fake params Promise — the mock React.use will intercept and return { eventId: 'abc123' }
const fakeParams = Promise.resolve({ eventId: 'abc123' });

beforeEach(() => {
  jest.clearAllMocks();
  mockGuestsFindAll.mockResolvedValue(mockGuests);
  mockEventsFindOne.mockResolvedValue(mockEvent);
});

describe('EventGuestsPage', () => {
  describe('initial data loading', () => {
    it('calls guestsApi.findAll with the eventId from params', async () => {
      render(<EventGuestsPage params={fakeParams} />);
      await waitFor(() => expect(mockGuestsFindAll).toHaveBeenCalledWith('abc123'));
    });

    it('calls eventsApi.findOne with the eventId from params for the heading', async () => {
      render(<EventGuestsPage params={fakeParams} />);
      await waitFor(() => expect(mockEventsFindOne).toHaveBeenCalledWith('abc123'));
    });

    it('renders guest name after data loads', async () => {
      render(<EventGuestsPage params={fakeParams} />);
      await waitFor(() => expect(screen.getByText('Ana García')).toBeInTheDocument());
    });

    it('renders event name in the heading', async () => {
      render(<EventGuestsPage params={fakeParams} />);
      await waitFor(() =>
        expect(screen.getByText(/boda garcía/i)).toBeInTheDocument(),
      );
    });

    it('renders the guest RSVP message in the table', async () => {
      render(<EventGuestsPage params={fakeParams} />);
      await waitFor(() =>
        expect(
          screen.getByText('¡Ahí estaremos, felicidades!'),
        ).toBeInTheDocument(),
      );
    });
  });

  describe('back navigation', () => {
    it('renders a back link with href="/events"', async () => {
      render(<EventGuestsPage params={fakeParams} />);

      // Link is rendered immediately (not data-dependent)
      const backLink = screen.getByRole('link', { name: /volver a eventos/i });
      expect(backLink).toBeInTheDocument();
      expect(backLink).toHaveAttribute('href', '/events');
    });
  });

  describe('"Nuevo invitado" flow', () => {
    it('clicking "Nuevo invitado" opens a modal dialog', async () => {
      render(<EventGuestsPage params={fakeParams} />);

      // Wait for table to render (loading spinner gone)
      await waitFor(() => screen.getByText('Ana García'));

      fireEvent.click(screen.getByRole('button', { name: /nuevo invitado/i }));

      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });
    });
  });
});
