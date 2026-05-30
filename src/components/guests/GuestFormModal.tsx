'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Modal from '@/components/ui/Modal';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import type { Guest } from '@/types';

const schema = z.object({
  name: z.string().min(1, 'El nombre es requerido'),
  phone: z.string().min(1, 'El teléfono es requerido'),
  email: z.string().email('Correo inválido').or(z.literal('')).optional(),
  tableId: z.string().uuid('UUID inválido').or(z.literal('')).optional(),
  invitationSent: z.boolean().optional(),
});

type FormValues = z.infer<typeof schema>;

interface GuestFormModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (values: FormValues) => Promise<void>;
  guest?: Guest | null;
  loading?: boolean;
}

export default function GuestFormModal({
  open,
  onClose,
  onSubmit,
  guest,
  loading = false,
}: GuestFormModalProps) {
  const isEdit = !!guest;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      phone: '',
      email: '',
      tableId: '',
      invitationSent: false,
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        name: guest?.name ?? '',
        phone: guest?.phone ?? '',
        email: guest?.email ?? '',
        tableId: guest?.tableId ?? '',
        invitationSent: guest?.invitationSent ?? false,
      });
    }
  }, [open, guest, reset]);

  const handleClose = () => {
    reset();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={isEdit ? 'Editar invitado' : 'Nuevo invitado'}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input
          label="Nombre completo"
          placeholder="Ej. María García López"
          error={errors.name?.message}
          {...register('name')}
        />

        <Input
          label="Teléfono"
          placeholder="Ej. +52 55 1234 5678"
          type="tel"
          error={errors.phone?.message}
          {...register('phone')}
        />

        <Input
          label="Correo electrónico"
          placeholder="correo@ejemplo.com (opcional)"
          type="email"
          error={errors.email?.message}
          {...register('email')}
        />

        <Input
          label="ID de mesa"
          placeholder="UUID de la mesa (opcional)"
          error={errors.tableId?.message}
          {...register('tableId')}
        />

        {isEdit && (
          <label className="flex items-center gap-3 rounded-xl border border-gray-200 px-4 py-3 cursor-pointer hover:bg-gray-50 transition">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
              {...register('invitationSent')}
            />
            <span className="text-sm text-gray-700">Invitación enviada</span>
          </label>
        )}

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
            {isEdit ? 'Guardar cambios' : 'Crear invitado'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
