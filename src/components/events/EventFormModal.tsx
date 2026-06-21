'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Modal from '@/components/ui/Modal';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { usersApi } from '@/lib/api';
import type { Event } from '@/types';

const toSlug = (str: string) =>
  str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');

const EVENT_TYPES = [
  { value: 'wedding', label: 'Boda' },
  { value: 'birthday', label: 'Cumpleaños' },
  { value: 'baby_shower', label: 'Baby Shower' },
  { value: 'general', label: 'General' },
  { value: 'xv_birth', label: 'XV Años' },
] as const;

const schema = z.object({
  name: z.string().min(1, 'El nombre es requerido'),
  slug: z.string().min(1, 'El slug es requerido').regex(/^[a-z0-9-]+$/, 'Solo letras minúsculas, números y guiones'),
  date: z.string().min(1, 'La fecha es requerida'),
  eventType: z.string().min(1, 'El tipo de evento es requerido'),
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

  const [platformUsers, setPlatformUsers] = useState<PlatformUser[]>([]);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);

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
      userIds: [],
    },
  });

  const nameValue = watch('name');

  useEffect(() => {
    if (open) {
      // Load users on modal open
      usersApi
        .findAll({ limit: 100 })
        .then((res) => setPlatformUsers(res.data))
        .catch(() => setPlatformUsers([]));

      const preselected = event?.users?.map((u) => u.id) ?? [];
      setSelectedUserIds(preselected);

      reset({
        name: event?.name ?? '',
        slug: event?.slug ?? '',
        date: event?.date ? event.date.slice(0, 10) : '',
        eventType: event?.eventType ?? '',
        userIds: preselected,
      });
    }
  }, [open, event, reset]);

  // Auto-generate slug from name only when creating (not editing)
  useEffect(() => {
    if (!event) {
      setValue('slug', toSlug(nameValue ?? ''), { shouldValidate: false });
    }
  }, [nameValue, event, setValue]);

  const handleUserToggle = (userId: string) => {
    setSelectedUserIds((prev) => {
      const next = prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId];
      setValue('userIds', next, { shouldValidate: false });
      return next;
    });
  };

  const handleClose = () => {
    reset();
    setSelectedUserIds([]);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={isEdit ? 'Editar evento' : 'Nuevo evento'}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input
          label="Nombre del evento"
          placeholder="Ej. Boda García & López"
          error={errors.name?.message}
          {...register('name')}
        />

        <Input
          label="Slug"
          placeholder="boda-garcia-lopez"
          error={errors.slug?.message}
          {...register('slug')}
        />

        <Input
          label="Fecha"
          type="date"
          error={errors.date?.message}
          {...register('date')}
        />

        <div className="flex flex-col gap-1">
          <label htmlFor="event-type" className="text-sm font-medium text-gray-700">
            Tipo de evento
          </label>
          <select
            id="event-type"
            className={`w-full rounded-lg border px-3 py-2.5 text-sm text-gray-900 transition focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${
              errors.eventType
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

        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-gray-700">
            Assigned users
          </label>
          {platformUsers.length === 0 ? (
            <p className="text-sm text-gray-400 italic">No users available</p>
          ) : (
            <div className="max-h-40 overflow-y-auto rounded-lg border border-gray-300 bg-white p-2">
              {platformUsers.map((u) => (
                <label
                  key={u.id}
                  className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 hover:bg-gray-50"
                >
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                    checked={selectedUserIds.includes(u.id)}
                    onChange={() => handleUserToggle(u.id)}
                  />
                  <span className="text-sm text-gray-900">
                    {u.name}
                    <span className="ml-1 text-gray-400">({u.email})</span>
                  </span>
                </label>
              ))}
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
