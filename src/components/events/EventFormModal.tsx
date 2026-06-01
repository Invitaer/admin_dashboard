'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Modal from '@/components/ui/Modal';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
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
});

type FormValues = z.infer<typeof schema>;

interface EventFormModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (values: FormValues) => Promise<void>;
  event?: Event | null;
  loading?: boolean;
}

export default function EventFormModal({
  open,
  onClose,
  onSubmit,
  event,
  loading = false,
}: EventFormModalProps) {
  const isEdit = !!event;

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
    },
  });

  const nameValue = watch('name');

  useEffect(() => {
    if (open) {
      reset({
        name: event?.name ?? '',
        slug: event?.slug ?? '',
        date: event?.date ? event.date.slice(0, 10) : '',
        eventType: event?.eventType ?? '',
      });
    }
  }, [open, event, reset]);

  // Auto-generate slug from name only when creating (not editing)
  useEffect(() => {
    if (!event) {
      setValue('slug', toSlug(nameValue ?? ''), { shouldValidate: false });
    }
  }, [nameValue, event, setValue]);

  const handleClose = () => {
    reset();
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
