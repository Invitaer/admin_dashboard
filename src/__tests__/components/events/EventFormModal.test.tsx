/**
 * 5.4 — EventFormModal component tests
 */
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import EventFormModal from '@/components/events/EventFormModal';
import type { Event } from '@/types';

const mockEvent: Event = {
  id: 'evt-1',
  name: 'Boda García',
  slug: 'boda-garcia',
  date: '2026-06-15T00:00:00.000Z',
  eventType: 'wedding',
  userId: 'user-1',
  createdAt: '2026-01-01T00:00:00.000Z',
};

function renderModal(overrides?: Partial<React.ComponentProps<typeof EventFormModal>>) {
  const props = {
    open: true,
    onClose: jest.fn(),
    onSubmit: jest.fn().mockResolvedValue(undefined),
    event: null,
    loading: false,
    ...overrides,
  };
  return { ...render(<EventFormModal {...props} />), props };
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('EventFormModal', () => {
  describe('rendering', () => {
    it('renders name input when open', () => {
      renderModal();
      expect(screen.getByLabelText(/nombre del evento/i)).toBeInTheDocument();
    });

    it('renders date input when open', () => {
      renderModal();
      expect(screen.getByLabelText(/fecha/i)).toBeInTheDocument();
    });

    it('renders "Nuevo evento" title in create mode', () => {
      renderModal();
      expect(screen.getByText('Nuevo evento')).toBeInTheDocument();
    });

    it('renders "Editar evento" title in edit mode', () => {
      renderModal({ event: mockEvent });
      expect(screen.getByText('Editar evento')).toBeInTheDocument();
    });

    it('does not render anything when closed', () => {
      renderModal({ open: false });
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  describe('validation', () => {
    it('empty name blocks submit and shows validation error', async () => {
      const onSubmit = jest.fn().mockResolvedValue(undefined);
      renderModal({ onSubmit });

      // Submit without filling name
      fireEvent.click(screen.getByRole('button', { name: /crear evento/i }));

      await waitFor(() => {
        expect(screen.getByText(/el nombre es requerido/i)).toBeInTheDocument();
      });

      expect(onSubmit).not.toHaveBeenCalled();
    });

    it('empty date blocks submit and shows validation error', async () => {
      const onSubmit = jest.fn().mockResolvedValue(undefined);
      renderModal({ onSubmit });

      // Fill name but not date
      await userEvent.type(screen.getByLabelText(/nombre del evento/i), 'My Event');
      fireEvent.click(screen.getByRole('button', { name: /crear evento/i }));

      await waitFor(() => {
        expect(screen.getByText(/la fecha es requerida/i)).toBeInTheDocument();
      });

      expect(onSubmit).not.toHaveBeenCalled();
    });
  });

  describe('valid submit', () => {
    it('calls onSubmit with correct dto when name and date are filled', async () => {
      const onSubmit = jest.fn().mockResolvedValue(undefined);
      renderModal({ onSubmit });

      await userEvent.type(screen.getByLabelText(/nombre del evento/i), 'Mi Boda');
      await userEvent.type(screen.getByLabelText(/fecha/i), '2026-08-01');
      await userEvent.selectOptions(screen.getByLabelText(/tipo de evento/i), 'wedding');

      fireEvent.click(screen.getByRole('button', { name: /crear evento/i }));

      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalled();
        const [firstArg] = onSubmit.mock.calls[0];
        expect(firstArg).toMatchObject({ name: 'Mi Boda', date: '2026-08-01', eventType: 'wedding' });
      });
    });
  });

  describe('edit mode prefill', () => {
    it('pre-populates name field from event prop', async () => {
      renderModal({ event: mockEvent });

      const nameInput = screen.getByLabelText(/nombre del evento/i) as HTMLInputElement;
      expect(nameInput.value).toBe(mockEvent.name);
    });

    it('pre-populates date field sliced to 10 chars (YYYY-MM-DD)', async () => {
      renderModal({ event: mockEvent });

      const dateInput = screen.getByLabelText(/fecha/i) as HTMLInputElement;
      expect(dateInput.value).toBe(mockEvent.date.slice(0, 10));
    });
  });

  describe('cancel', () => {
    it('cancel button calls onClose', () => {
      const onClose = jest.fn();
      renderModal({ onClose });

      fireEvent.click(screen.getByRole('button', { name: /cancelar/i }));
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });
});
