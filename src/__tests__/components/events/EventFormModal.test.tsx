/**
 * 5.4 — EventFormModal component tests
 */
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import EventFormModal from '@/components/events/EventFormModal';
import type { Event } from '@/types';

jest.mock('@/lib/api', () => ({
  usersApi: { findAll: jest.fn() },
  eventsApi: { findDesigns: jest.fn() },
}));
import { eventsApi, usersApi } from '@/lib/api';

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
  (usersApi.findAll as jest.Mock).mockResolvedValue({ data: [], total: 0 });
  (eventsApi.findDesigns as jest.Mock).mockResolvedValue({
    wedding: ['classic', 'rustic'],
    xv_birth: ['classic'],
    general: [],
  });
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

  describe('assigned users', () => {
    it('does not fetch users on open and shows no assigned chips by default', () => {
      renderModal();
      expect(usersApi.findAll).not.toHaveBeenCalled();
      expect(screen.getByText(/usuarios asignados/i)).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: /quitar/i }),
      ).not.toBeInTheDocument();
    });

    it('searches users and assigns one as a chip', async () => {
      (usersApi.findAll as jest.Mock).mockResolvedValue({
        data: [{ id: 'u1', name: 'Susan', email: 'susan@test.com' }],
        total: 1,
      });
      renderModal();

      await userEvent.type(
        screen.getByPlaceholderText(/buscar por nombre o email/i),
        'susan',
      );

      // Debounced search result appears and is clickable
      const result = await screen.findByRole('button', {
        name: /susan@test\.com/i,
      });
      await userEvent.click(result);

      // Becomes a removable chip
      expect(
        await screen.findByRole('button', { name: /quitar susan/i }),
      ).toBeInTheDocument();
      expect(usersApi.findAll).toHaveBeenCalledWith(
        expect.objectContaining({ search: 'susan' }),
      );
    });

    it('supports selecting multiple users and removing one', async () => {
      (usersApi.findAll as jest.Mock).mockResolvedValue({
        data: [
          { id: 'u1', name: 'Susan', email: 'susan@test.com' },
          { id: 'u2', name: 'Nacho', email: 'nacho@test.com' },
        ],
        total: 2,
      });
      renderModal();

      await userEvent.type(
        screen.getByPlaceholderText(/buscar por nombre o email/i),
        'a',
      );

      await userEvent.click(
        await screen.findByRole('button', { name: /susan@test\.com/i }),
      );
      await userEvent.click(
        await screen.findByRole('button', { name: /nacho@test\.com/i }),
      );

      expect(
        screen.getByRole('button', { name: /quitar susan/i }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /quitar nacho/i }),
      ).toBeInTheDocument();

      // Remove one — the other stays
      await userEvent.click(screen.getByRole('button', { name: /quitar susan/i }));

      expect(
        screen.queryByRole('button', { name: /quitar susan/i }),
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /quitar nacho/i }),
      ).toBeInTheDocument();
    });

    it('prefills assigned users as chips in edit mode', () => {
      const eventWithUsers: Event = {
        ...mockEvent,
        users: [{ id: 'u1', name: 'Susan', email: 'susan@test.com' }],
      };
      renderModal({ event: eventWithUsers });
      expect(
        screen.getByRole('button', { name: /quitar susan/i }),
      ).toBeInTheDocument();
    });
  });

  describe('slug generation', () => {
    it('auto-generates slug as <tipo>-<nombre>-<dd-mm-yyyy> on create', async () => {
      renderModal();

      await userEvent.type(
        screen.getByLabelText(/nombre del evento/i),
        'Susan Nacho',
      );
      await userEvent.selectOptions(
        screen.getByLabelText(/tipo de evento/i),
        'wedding',
      );
      await userEvent.type(screen.getByLabelText(/fecha/i), '2026-10-24');

      await waitFor(() => {
        expect(
          (screen.getByLabelText(/slug/i) as HTMLInputElement).value,
        ).toBe('boda-susan-nacho-24-10-2026');
      });
    });

    it('does not regenerate slug in edit mode', async () => {
      renderModal({ event: mockEvent });
      expect((screen.getByLabelText(/slug/i) as HTMLInputElement).value).toBe(
        mockEvent.slug,
      );
    });
  });

  describe('design selection', () => {
    async function fillRequired() {
      await userEvent.type(screen.getByLabelText(/nombre del evento/i), 'Mi Evento');
      await userEvent.type(screen.getByLabelText(/fecha/i), '2026-08-01');
    }

    it('offers the designs of the selected event type and submits the chosen one', async () => {
      const onSubmit = jest.fn().mockResolvedValue(undefined);
      renderModal({ onSubmit });

      await fillRequired();
      await userEvent.selectOptions(screen.getByLabelText(/tipo de evento/i), 'wedding');

      const designSelect = (await screen.findByLabelText(/diseño/i)) as HTMLSelectElement;
      await waitFor(() => expect(designSelect.value).toBe('classic'));
      expect(screen.getByRole('option', { name: 'Clásico' })).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /crear evento/i }));

      await waitFor(() => {
        expect(onSubmit.mock.calls[0][0]).toMatchObject({ eventType: 'wedding', design: 'classic' });
      });
    });

    it('labels the rustic wedding design and submits it when chosen', async () => {
      const onSubmit = jest.fn().mockResolvedValue(undefined);
      renderModal({ onSubmit });

      await fillRequired();
      await userEvent.selectOptions(screen.getByLabelText(/tipo de evento/i), 'wedding');

      const designSelect = (await screen.findByLabelText(/diseño/i)) as HTMLSelectElement;
      await waitFor(() => expect(designSelect.value).toBe('classic'));
      await userEvent.selectOptions(designSelect, screen.getByRole('option', { name: 'Rústico' }));

      fireEvent.click(screen.getByRole('button', { name: /crear evento/i }));

      await waitFor(() => {
        expect(onSubmit.mock.calls[0][0]).toMatchObject({ eventType: 'wedding', design: 'rustic' });
      });
    });

    it('shows no design choice and submits no design for a type without designs', async () => {
      const onSubmit = jest.fn().mockResolvedValue(undefined);
      renderModal({ onSubmit });

      await fillRequired();
      await userEvent.selectOptions(screen.getByLabelText(/tipo de evento/i), 'general');

      await waitFor(() => expect(eventsApi.findDesigns).toHaveBeenCalled());
      expect(screen.queryByLabelText(/diseño/i)).not.toBeInTheDocument();
      expect(screen.getByText(/este tipo de evento aún no tiene diseños/i)).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /crear evento/i }));

      await waitFor(() => expect(onSubmit).toHaveBeenCalled());
      expect(onSubmit.mock.calls[0][0].design).toBeUndefined();
    });

    it('still submits without a design when the catalog fails to load', async () => {
      (eventsApi.findDesigns as jest.Mock).mockRejectedValueOnce(new Error('network'));
      const onSubmit = jest.fn().mockResolvedValue(undefined);
      renderModal({ onSubmit, event: { ...mockEvent, design: 'classic' } });

      await waitFor(() => expect(eventsApi.findDesigns).toHaveBeenCalled());
      fireEvent.click(screen.getByRole('button', { name: /guardar|actualizar/i }));

      await waitFor(() => expect(onSubmit).toHaveBeenCalled());
      expect(onSubmit.mock.calls[0][0].design).toBeUndefined();
    });

    it('drops the design when switching to a type without designs', async () => {
      const onSubmit = jest.fn().mockResolvedValue(undefined);
      renderModal({ onSubmit });

      await fillRequired();
      await userEvent.selectOptions(screen.getByLabelText(/tipo de evento/i), 'wedding');
      await screen.findByLabelText(/diseño/i);
      await userEvent.selectOptions(screen.getByLabelText(/tipo de evento/i), 'general');

      fireEvent.click(screen.getByRole('button', { name: /crear evento/i }));

      await waitFor(() => expect(onSubmit).toHaveBeenCalled());
      expect(onSubmit.mock.calls[0][0]).toMatchObject({ eventType: 'general' });
      expect(onSubmit.mock.calls[0][0].design).toBeUndefined();
    });

    it('pre-selects the event design in edit mode', async () => {
      renderModal({ event: { ...mockEvent, design: 'classic' } });

      const designSelect = (await screen.findByLabelText(/diseño/i)) as HTMLSelectElement;
      expect(designSelect.value).toBe('classic');
    });
  });
});
