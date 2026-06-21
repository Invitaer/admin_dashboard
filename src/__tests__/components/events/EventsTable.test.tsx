/**
 * 5.3 — EventsTable component tests
 */
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import EventsTable from '@/components/events/EventsTable';
import type { Event } from '@/types';

const mockEvents: Event[] = [
  {
    id: 'evt-1',
    name: 'Boda García',
    slug: 'boda-garcia',
    date: '2026-06-15T00:00:00.000Z',
    eventType: 'wedding',
    userId: 'user-1',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'evt-2',
    name: 'Cumpleaños López',
    slug: 'cumpleanos-lopez',
    date: '2026-07-20T00:00:00.000Z',
    eventType: 'birthday',
    userId: 'user-1',
    createdAt: '2026-02-01T00:00:00.000Z',
  },
];

const noop = jest.fn();

function renderTable(overrides?: Partial<React.ComponentProps<typeof EventsTable>>) {
  const props = {
    data: mockEvents,
    onAdd: noop,
    onEdit: noop,
    onDelete: noop,
    onViewGuests: noop,
    ...overrides,
  };
  return render(<EventsTable {...props} />);
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('EventsTable', () => {
  describe('rendering', () => {
    it('renders the first event name', () => {
      renderTable();
      expect(screen.getByText('Boda García')).toBeInTheDocument();
    });

    it('renders both event names', () => {
      renderTable();
      expect(screen.getByText('Boda García')).toBeInTheDocument();
      expect(screen.getByText('Cumpleaños López')).toBeInTheDocument();
    });

    it('renders "Nuevo evento" button', () => {
      renderTable();
      expect(screen.getByRole('button', { name: /nuevo evento/i })).toBeInTheDocument();
    });
  });

  describe('callbacks', () => {
    it('"Nuevo evento" button calls onAdd', () => {
      const onAdd = jest.fn();
      renderTable({ onAdd });
      fireEvent.click(screen.getByRole('button', { name: /nuevo evento/i }));
      expect(onAdd).toHaveBeenCalledTimes(1);
    });

    it('edit button calls onEdit with the correct event', () => {
      const onEdit = jest.fn();
      renderTable({ onEdit });

      // Get all "Editar evento" buttons — first one belongs to first row
      const editButtons = screen.getAllByRole('button', { name: /editar evento/i });
      fireEvent.click(editButtons[0]);
      expect(onEdit).toHaveBeenCalledWith(mockEvents[0]);
    });

    it('delete button calls onDelete with the correct event', () => {
      const onDelete = jest.fn();
      renderTable({ onDelete });

      const deleteButtons = screen.getAllByRole('button', { name: /eliminar evento/i });
      fireEvent.click(deleteButtons[0]);
      expect(onDelete).toHaveBeenCalledWith(mockEvents[0]);
    });

    it('"Ver invitados" button calls onViewGuests with the correct event', () => {
      const onViewGuests = jest.fn();
      renderTable({ onViewGuests });

      const guestButtons = screen.getAllByRole('button', { name: /ver invitados/i });
      fireEvent.click(guestButtons[0]);
      expect(onViewGuests).toHaveBeenCalledWith(mockEvents[0]);
    });

    it('edit button for second row calls onEdit with second event', () => {
      const onEdit = jest.fn();
      renderTable({ onEdit });

      const editButtons = screen.getAllByRole('button', { name: /editar evento/i });
      fireEvent.click(editButtons[1]);
      expect(onEdit).toHaveBeenCalledWith(mockEvents[1]);
    });
  });

  describe('empty state', () => {
    it('shows empty message when data is empty', () => {
      renderTable({ data: [] });
      expect(screen.getByText(/no se encontraron eventos/i)).toBeInTheDocument();
    });
  });
});
