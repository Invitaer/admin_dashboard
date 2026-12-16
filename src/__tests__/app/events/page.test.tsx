/**
 * 5.5 — /events page integration tests
 */
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import EventsPage from '@/app/(dashboard)/events/page';

// Mock next/navigation
const mockPush = jest.fn();
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: jest.fn() }),
}));

// Mock eventsApi
const mockEvents = [
  {
    id: 'evt-1',
    name: 'Boda García',
    slug: 'boda-garcia',
    date: '2026-06-15T00:00:00.000Z',
    userId: 'user-1',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'evt-2',
    name: 'Cumpleaños López',
    slug: 'cumpleanos-lopez',
    date: '2026-07-20T00:00:00.000Z',
    userId: 'user-1',
    createdAt: '2026-02-01T00:00:00.000Z',
  },
];

const mockFindAll = jest.fn();
const mockCreate = jest.fn();
const mockUpdate = jest.fn();
const mockRemove = jest.fn();

jest.mock('@/lib/api', () => ({
  eventsApi: {
    findAll: (...args: unknown[]) => mockFindAll(...args),
    findOne: jest.fn().mockResolvedValue({ id: 'evt-1', name: 'Boda García', slug: 'boda-garcia', date: '2026-06-15T00:00:00.000Z', userId: 'user-1', createdAt: '2026-01-01T00:00:00.000Z' }),
    create: (...args: unknown[]) => mockCreate(...args),
    update: (...args: unknown[]) => mockUpdate(...args),
    remove: (...args: unknown[]) => mockRemove(...args),
    findDesigns: jest.fn().mockResolvedValue({ wedding: ['classic'] }),
  },
  guestsApi: {
    findAll: jest.fn().mockResolvedValue([]),
    findOne: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  },
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockFindAll.mockResolvedValue(mockEvents);
  mockCreate.mockResolvedValue(mockEvents[0]);
  mockUpdate.mockResolvedValue(mockEvents[0]);
  mockRemove.mockResolvedValue(undefined);
});

describe('EventsPage', () => {
  describe('initial load', () => {
    it('calls eventsApi.findAll on mount', async () => {
      render(<EventsPage />);
      await waitFor(() => expect(mockFindAll).toHaveBeenCalledTimes(1));
    });

    it('renders event names after data loads', async () => {
      render(<EventsPage />);
      await waitFor(() => {
        expect(screen.getByText('Boda García')).toBeInTheDocument();
        expect(screen.getByText('Cumpleaños López')).toBeInTheDocument();
      });
    });
  });

  describe('"Nuevo evento" flow', () => {
    it('clicking "Nuevo evento" opens the EventFormModal dialog', async () => {
      render(<EventsPage />);

      // Wait for loading to finish so table is shown
      await waitFor(() => screen.getByText('Boda García'));

      fireEvent.click(screen.getByRole('button', { name: /nuevo evento/i }));

      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });
    });

    it('dialog shows "Nuevo evento" as modal heading', async () => {
      render(<EventsPage />);
      await waitFor(() => screen.getByText('Boda García'));

      fireEvent.click(screen.getByRole('button', { name: /nuevo evento/i }));

      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
        // The modal title is rendered as an h2 inside the dialog
        expect(screen.getByRole('heading', { name: 'Nuevo evento' })).toBeInTheDocument();
      });
    });
  });

  describe('delete flow', () => {
    it('clicking delete opens confirmation dialog', async () => {
      render(<EventsPage />);
      await waitFor(() => screen.getByText('Boda García'));

      const deleteButtons = screen.getAllByRole('button', { name: /eliminar evento/i });
      fireEvent.click(deleteButtons[0]);

      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });
    });

    it('confirming delete calls eventsApi.remove with correct id', async () => {
      render(<EventsPage />);
      await waitFor(() => screen.getByText('Boda García'));

      const deleteButtons = screen.getAllByRole('button', { name: /eliminar evento/i });
      fireEvent.click(deleteButtons[0]);

      await waitFor(() => screen.getByRole('button', { name: /sí, eliminar/i }));
      fireEvent.click(screen.getByRole('button', { name: /sí, eliminar/i }));

      await waitFor(() => {
        expect(mockRemove).toHaveBeenCalledWith('evt-1');
      });
    });
  });
});
