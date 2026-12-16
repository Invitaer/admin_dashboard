'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import SearchBar from '@/components/ui/SearchBar';
import { eventsApi, usersApi } from '@/lib/api';
import type { DesignCatalog, Event } from '@/types';

const toSlug = (str: string) =>
  str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');

// yyyy-mm-dd (date input) -> dd-mm-yyyy (slug fragment)
const formatDateForSlug = (date?: string) => {
  if (!date) return '';
  const [y, m, d] = date.split('-');
  if (!y || !m || !d) return '';
  return `${d}-${m}-${y}`;
};

const EVENT_TYPES = [
  { value: 'wedding', label: 'Boda' },
  { value: 'birthday', label: 'Cumpleaños' },
  { value: 'baby_shower', label: 'Baby Shower' },
  { value: 'general', label: 'General' },
  { value: 'xv_birth', label: 'XV Años' },
] as const;

// Display names for design ids; unknown ids are shown as-is.
const DESIGN_LABELS: Record<string, string> = {
  classic: 'Clásico',
  rustic: 'Rústico',
};

// Builds a unique, cache-friendly slug: <tipo>-<nombre>-<dd-mm-yyyy>
// e.g. boda-susan-nacho-24-10-2026
const buildSlug = (name: string, eventType: string, date?: string) => {
  const typeLabel = EVENT_TYPES.find((t) => t.value === eventType)?.label ?? '';
  return [toSlug(typeLabel), toSlug(name ?? ''), formatDateForSlug(date)]
    .filter(Boolean)
    .join('-');
};

const schema = z.object({
  name: z.string().min(1, 'El nombre es requerido'),
  slug: z.string().min(1, 'El slug es requerido').regex(/^[a-z0-9-]+$/, 'Solo letras minúsculas, números y guiones'),
  date: z.string().min(1, 'La fecha es requerida'),
  eventType: z.string().min(1, 'El tipo de evento es requerido'),
  design: z.string().optional(),
  userIds: z.array(z.string().uuid()).optional(),
});

type FormValues = z.infer<typeof schema>;

interface EventFormModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (values: FormValues) => Promise<void>;
  event?: Event | null;
  loading?: boolean;
}

interface PlatformUser {
  id: string;
  name: string;
  email: string;
}

export default function EventFormModal({
  open,
  onClose,
  onSubmit,
  event,
  loading = false,
}: EventFormModalProps) {
  const isEdit = !!event;

  // Assigned users: empty by default; populated via search (or preselected on edit)
  const [selectedUsers, setSelectedUsers] = useState<PlatformUser[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<PlatformUser[]>([]);
  const [searching, setSearching] = useState(false);
  const [designCatalog, setDesignCatalog] = useState<DesignCatalog | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      slug: '',
      date: '',
      eventType: '',
      design: undefined,
      userIds: [],
    },
  });

  const nameValue = watch('name');
  const eventTypeValue = watch('eventType');
  const dateValue = watch('date');
  const designValue = watch('design');
  const designsForType = designCatalog?.[eventTypeValue] ?? [];

  // Only send a design the catalog offers for the type: when the catalog failed
  // to load, the API keeps the stored design (edit) or applies the default.
  const submitValues = (values: FormValues) =>
    onSubmit({
      ...values,
      design: values.design && designsForType.includes(values.design) ? values.design : undefined,
    });

  // The catalog comes from the API so the admin only offers designs it accepts.
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    eventsApi
      .findDesigns()
      .then((catalog) => {
        if (!cancelled) setDesignCatalog(catalog);
      })
      .catch(() => {
        if (!cancelled) setDesignCatalog({});
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  // Keep the design valid for the selected type: keep it while it belongs to the
  // type, otherwise switch to the type's default (or none when it has none).
  useEffect(() => {
    if (!designCatalog) return;
    const designs = designCatalog[eventTypeValue] ?? [];
    if (designValue && designs.includes(designValue)) return;
    setValue('design', designs[0]);
  }, [designCatalog, eventTypeValue, designValue, setValue]);

  useEffect(() => {
    if (open) {
      const preselected = event?.users ?? [];
      setSelectedUsers(preselected);
      setSearchTerm('');
      setSearchResults([]);

      reset({
        name: event?.name ?? '',
        slug: event?.slug ?? '',
        date: event?.date ? event.date.slice(0, 10) : '',
        eventType: event?.eventType ?? '',
        design: event?.design ?? undefined,
        userIds: preselected.map((u) => u.id),
      });
    }
  }, [open, event, reset]);

  // Auto-generate slug from <tipo>-<nombre>-<fecha> only when creating (not editing)
  useEffect(() => {
    if (!event) {
      setValue('slug', buildSlug(nameValue ?? '', eventTypeValue ?? '', dateValue), {
        shouldValidate: false,
      });
    }
  }, [nameValue, eventTypeValue, dateValue, event, setValue]);

  // Debounced search against the backend (ILIKE on name/email)
  useEffect(() => {
    const term = searchTerm.trim();
    if (!term) {
      setSearchResults([]);
      setSearching(false);
      return;
    }

    let active = true;
    setSearching(true);
    usersApi
      .findAll({ search: term, limit: 10 })
      .then((res) => {
        if (active) setSearchResults(res.data);
      })
      .catch(() => {
        if (active) setSearchResults([]);
      })
      .finally(() => {
        if (active) setSearching(false);
      });

    return () => {
      active = false;
    };
  }, [searchTerm]);

  const syncUserIds = (users: PlatformUser[]) => {
    setSelectedUsers(users);
    setValue(
      'userIds',
      users.map((u) => u.id),
      { shouldValidate: false },
    );
  };

  const handleAddUser = (user: PlatformUser) => {
    if (selectedUsers.some((u) => u.id === user.id)) return;
    syncUserIds([...selectedUsers, user]);
  };

  const handleRemoveUser = (userId: string) => {
    syncUserIds(selectedUsers.filter((u) => u.id !== userId));
  };

  const handleClose = () => {
    reset();
    setSelectedUsers([]);
    setSearchTerm('');
    setSearchResults([]);
    onClose();
  };

  // Results not already selected
  const availableResults = searchResults.filter(
    (r) => !selectedUsers.some((s) => s.id === r.id),
  );

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={isEdit ? 'Editar evento' : 'Nuevo evento'}
    >
      <form onSubmit={handleSubmit(submitValues)} className="space-y-4" noValidate>
        <div className="flex flex-col gap-1">
          <label htmlFor="event-type" className="text-sm font-medium text-gray-700">
            Tipo de evento
          </label>
          <select
            id="event-type"
            className={`w-full rounded-lg border px-3 py-2.5 text-sm text-gray-900 transition focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${errors.eventType
              ? 'border-red-400 bg-red-50'
              : 'border-gray-300 bg-white hover:border-gray-400'
              }`}
            {...register('eventType')}
          >
            <option value="">Seleccioná un tipo</option>
            {EVENT_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
          {errors.eventType && (
            <p className="text-xs text-red-600">{errors.eventType.message}</p>
          )}
        </div>
        {eventTypeValue && designCatalog && (
          designsForType.length > 0 ? (
            <div className="flex flex-col gap-1">
              <label htmlFor="event-design" className="text-sm font-medium text-gray-700">
                Diseño
              </label>
              <select
                id="event-design"
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 transition hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                {...register('design')}
              >
                {designsForType.map((d) => (
                  <option key={d} value={d}>
                    {DESIGN_LABELS[d] ?? d}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <p className="text-xs text-gray-500">Este tipo de evento aún no tiene diseños.</p>
          )
        )}
        <Input
          label="Nombre del evento"
          placeholder="Ej. Boda García & López"
          error={errors.name?.message}
          {...register('name')}
        />

        <Input
          label="Fecha"
          type="date"
          error={errors.date?.message}
          {...register('date')}
        />

        <Input
          label="Slug"
          placeholder="boda-garcia-lopez-24-10-2026"
          error={errors.slug?.message}
          {...register('slug')}
        />

        <div className="flex flex-col gap-3">
          <label className="text-sm font-medium text-gray-700">
            Usuarios asignados
          </label>

          {/* Selected users as chips */}
          {selectedUsers.length > 0 && (
            <div className="flex w-full flex-wrap gap-2">
              {selectedUsers.map((u) => (
                <span
                  key={u.id}
                  className="inline-flex items-center gap-1 rounded-full bg-indigo-50 py-1 pl-3 pr-1 text-sm text-indigo-700"
                >
                  {u.name}
                  <button
                    type="button"
                    onClick={() => handleRemoveUser(u.id)}
                    className="flex h-5 w-5 items-center justify-center rounded-full text-indigo-400 transition hover:bg-indigo-100 hover:text-indigo-700"
                    aria-label={`Quitar ${u.name}`}
                  >
                    <X size={14} />
                  </button>
                </span>
              ))}
            </div>
          )}

          {/* Search to assign users */}
          <SearchBar
            value={searchTerm}
            onChange={setSearchTerm}
            placeholder="Buscar por nombre o email…"
          />

          {searchTerm.trim() !== '' && (
            <div className="max-h-40 overflow-y-auto rounded-lg border border-gray-200 bg-white">
              {searching ? (
                <p className="px-3 py-2 text-sm text-gray-400">Buscando…</p>
              ) : availableResults.length === 0 ? (
                <p className="px-3 py-2 text-sm text-gray-400">Sin resultados</p>
              ) : (
                availableResults.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => handleAddUser(u)}
                    className="flex w-full items-center justify-between px-3 py-2 text-left text-sm transition hover:bg-indigo-50"
                  >
                    <span className="text-gray-900">{u.name}</span>
                    <span className="text-gray-400">{u.email}</span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        <div className="flex gap-3 pt-2">
          <Button
            type="button"
            variant="secondary"
            className="flex-1"
            onClick={handleClose}
            disabled={loading}
          >
            Cancelar
          </Button>
          <Button type="submit" className="flex-1" loading={loading}>
            {isEdit ? 'Guardar cambios' : 'Crear evento'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
