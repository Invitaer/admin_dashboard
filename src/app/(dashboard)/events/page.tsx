'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Calendar } from 'lucide-react';
import EventsTable from '@/components/events/EventsTable';
import EventFormModal from '@/components/events/EventFormModal';
import DeleteConfirmModal from '@/components/guests/DeleteConfirmModal';
import { eventsApi } from '@/lib/api';
import type { Event, Guest, CreateEventDto, UpdateEventDto } from '@/types';

type ModalState =
  | { type: 'closed' }
  | { type: 'create' }
  | { type: 'edit'; event: Event }
  | { type: 'delete'; event: Event };

export default function EventsPage() {
  const router = useRouter();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalState>({ type: 'closed' });

  const fetchEvents = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await eventsApi.findAll();
      setEvents(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar los eventos');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const handleCreate = async (dto: CreateEventDto | UpdateEventDto) => {
    setActionLoading(true);
    try {
      await eventsApi.create(dto as CreateEventDto);
      setModal({ type: 'closed' });
      await fetchEvents();
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdate = async (dto: CreateEventDto | UpdateEventDto) => {
    if (modal.type !== 'edit') return;
    setActionLoading(true);
    try {
      await eventsApi.update(modal.event.id, dto as UpdateEventDto);
      setModal({ type: 'closed' });
      await fetchEvents();
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (modal.type !== 'delete') return;
    setActionLoading(true);
    try {
      await eventsApi.remove(modal.event.id);
      setModal({ type: 'closed' });
      await fetchEvents();
    } finally {
      setActionLoading(false);
    }
  };

  const handleViewGuests = (event: Event) => {
    router.push(`/events/${event.id}/guests`);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Page header */}
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100">
          <Calendar size={20} className="text-indigo-600" />
        </div>
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Eventos</h1>
          <p className="text-sm text-gray-500">Gestiona los eventos de tu cuenta</p>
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
          Cargando eventos…
        </div>
      ) : (
        <EventsTable
          data={events}
          onAdd={() => setModal({ type: 'create' })}
          onEdit={(event) => setModal({ type: 'edit', event })}
          onDelete={(event) => setModal({ type: 'delete', event })}
          onViewGuests={handleViewGuests}
        />
      )}

      {/* Create / Edit modal */}
      <EventFormModal
        open={modal.type === 'create' || modal.type === 'edit'}
        onClose={() => setModal({ type: 'closed' })}
        onSubmit={modal.type === 'edit' ? handleUpdate : handleCreate}
        event={modal.type === 'edit' ? modal.event : null}
        loading={actionLoading}
      />

      {/* Delete confirmation */}
      <DeleteConfirmModal
        open={modal.type === 'delete'}
        onClose={() => setModal({ type: 'closed' })}
        onConfirm={handleDelete}
        guest={modal.type === 'delete' ? (modal.event as unknown as Guest) : null}
        loading={actionLoading}
        entityLabel="evento"
      />
    </div>
  );
}
