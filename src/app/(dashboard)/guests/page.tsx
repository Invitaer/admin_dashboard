'use client';

import { useCallback, useEffect, useState } from 'react';
import { Users } from 'lucide-react';
import { guestsApi } from '@/lib/api';
import GuestsTable from '@/components/guests/GuestsTable';
import GuestFormModal from '@/components/guests/GuestFormModal';
import DeleteConfirmModal from '@/components/guests/DeleteConfirmModal';
import type { CreateGuestDto, Guest, UpdateGuestDto } from '@/types';

type ModalState =
  | { type: 'closed' }
  | { type: 'create' }
  | { type: 'edit'; guest: Guest }
  | { type: 'delete'; guest: Guest };

export default function GuestsPage() {
  const [guests, setGuests] = useState<Guest[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalState>({ type: 'closed' });

  const fetchGuests = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await guestsApi.findAll();
      setGuests(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar invitados');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGuests();
  }, [fetchGuests]);

  const handleCreate = async (values: CreateGuestDto) => {
    setActionLoading(true);
    try {
      const guest = await guestsApi.create({
        name: values.name,
        phone: values.phone,
        ...(values.email ? { email: values.email } : {}),
        ...(values.tableId ? { tableId: values.tableId } : {}),
      });
      setGuests((prev) => [guest, ...prev]);
      setModal({ type: 'closed' });
    } catch (err) {
      throw err;
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdate = async (values: UpdateGuestDto) => {
    if (modal.type !== 'edit') return;
    setActionLoading(true);
    try {
      const updated = await guestsApi.update(modal.guest.id, {
        ...(values.name ? { name: values.name } : {}),
        ...(values.phone ? { phone: values.phone } : {}),
        ...(values.email !== undefined ? { email: values.email || undefined } : {}),
        ...(values.tableId !== undefined ? { tableId: values.tableId || undefined } : {}),
        ...(values.invitationSent !== undefined ? { invitationSent: values.invitationSent } : {}),
      });
      setGuests((prev) => prev.map((g) => (g.id === updated.id ? updated : g)));
      setModal({ type: 'closed' });
    } catch (err) {
      throw err;
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (modal.type !== 'delete') return;
    setActionLoading(true);
    try {
      await guestsApi.remove(modal.guest.id);
      setGuests((prev) => prev.filter((g) => g.id !== modal.guest.id));
      setModal({ type: 'closed' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al eliminar invitado');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <>
      {/* Page header */}
      <div className="mb-6 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100">
            <Users size={20} className="text-indigo-600" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">Invitados</h1>
            <p className="text-sm text-gray-500">
              {loading ? 'Cargando…' : `${guests.length} registrados`}
            </p>
          </div>
        </div>
      </div>

      {/* Error alert */}
      {error && (
        <div className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Loading skeleton */}
      {loading ? (
        <div className="flex flex-col gap-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-12 animate-pulse rounded-xl bg-gray-200" />
          ))}
        </div>
      ) : (
        <GuestsTable
          data={guests}
          onAdd={() => setModal({ type: 'create' })}
          onEdit={(guest) => setModal({ type: 'edit', guest })}
          onDelete={(guest) => setModal({ type: 'delete', guest })}
        />
      )}

      {/* Create modal */}
      <GuestFormModal
        open={modal.type === 'create'}
        onClose={() => setModal({ type: 'closed' })}
        onSubmit={handleCreate}
        loading={actionLoading}
      />

      {/* Edit modal */}
      <GuestFormModal
        open={modal.type === 'edit'}
        onClose={() => setModal({ type: 'closed' })}
        onSubmit={handleUpdate}
        guest={modal.type === 'edit' ? modal.guest : null}
        loading={actionLoading}
      />

      {/* Delete modal */}
      <DeleteConfirmModal
        open={modal.type === 'delete'}
        onClose={() => setModal({ type: 'closed' })}
        onConfirm={handleDelete}
        guest={modal.type === 'delete' ? modal.guest : null}
        loading={actionLoading}
      />
    </>
  );
}
