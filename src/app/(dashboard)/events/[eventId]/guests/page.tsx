'use client';

import { use, useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { ArrowLeft, Users } from 'lucide-react';
import GuestsTable from '@/components/guests/GuestsTable';
import GuestFormModal from '@/components/guests/GuestFormModal';
import DeleteConfirmModal from '@/components/guests/DeleteConfirmModal';
import { guestsApi, eventsApi } from '@/lib/api';
import type { Guest, CreateGuestDto, UpdateGuestDto } from '@/types';

type ModalState =
  | { type: 'closed' }
  | { type: 'create' }
  | { type: 'edit'; guest: Guest }
  | { type: 'delete'; guest: Guest };

interface PageProps {
  params: Promise<{ eventId: string }>;
}

export default function EventGuestsPage({ params }: PageProps) {
  const { eventId } = use(params);

  const [guests, setGuests] = useState<Guest[]>([]);
  const [eventName, setEventName] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalState>({ type: 'closed' });

  const fetchGuests = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await guestsApi.findAll(eventId);
      setGuests(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar los invitados');
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    fetchGuests();
  }, [fetchGuests]);

  useEffect(() => {
    eventsApi.findOne(eventId).then((event) => setEventName(event.name)).catch(() => {});
  }, [eventId]);

  const handleCreate = async (dto: CreateGuestDto | UpdateGuestDto) => {
    setActionLoading(true);
    try {
      await guestsApi.create(eventId, dto as CreateGuestDto);
      setModal({ type: 'closed' });
      await fetchGuests();
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdate = async (dto: CreateGuestDto | UpdateGuestDto) => {
    if (modal.type !== 'edit') return;
    setActionLoading(true);
    try {
      await guestsApi.update(eventId, modal.guest.id, dto as UpdateGuestDto);
      setModal({ type: 'closed' });
      await fetchGuests();
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (modal.type !== 'delete') return;
    setActionLoading(true);
    try {
      await guestsApi.remove(eventId, modal.guest.id);
      setModal({ type: 'closed' });
      await fetchGuests();
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Back link */}
      <Link
        href="/events"
        className="flex w-fit items-center gap-2 text-sm text-indigo-600 hover:text-indigo-800 transition"
      >
        <ArrowLeft size={15} />
        Volver a eventos
      </Link>

      {/* Page header */}
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100">
          <Users size={20} className="text-indigo-600" />
        </div>
        <div>
          <h1 className="text-xl font-semibold text-gray-900">
            Invitados{eventName ? ` — ${eventName}` : ''}
          </h1>
          <p className="text-sm text-gray-500">Gestiona los invitados de este evento</p>
        </div>
      </div>

      {/* Error banner */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Table or skeleton */}
      {loading ? (
        <div className="flex items-center justify-center py-20 text-sm text-gray-400">
          Cargando invitados…
        </div>
      ) : (
        <GuestsTable
          data={guests}
          onAdd={() => setModal({ type: 'create' })}
          onEdit={(guest) => setModal({ type: 'edit', guest })}
          onDelete={(guest) => setModal({ type: 'delete', guest })}
        />
      )}

      {/* Create / Edit modal */}
      <GuestFormModal
        open={modal.type === 'create' || modal.type === 'edit'}
        onClose={() => setModal({ type: 'closed' })}
        onSubmit={modal.type === 'edit' ? handleUpdate : handleCreate}
        guest={modal.type === 'edit' ? modal.guest : null}
        loading={actionLoading}
      />

      {/* Delete confirmation */}
      <DeleteConfirmModal
        open={modal.type === 'delete'}
        onClose={() => setModal({ type: 'closed' })}
        onConfirm={handleDelete}
        entity={modal.type === 'delete' ? modal.guest : null}
        loading={actionLoading}
      />
    </div>
  );
}
