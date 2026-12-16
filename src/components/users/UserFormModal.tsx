'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Modal from '@/components/ui/Modal';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { BotType, UserRole, type AdminUser } from '@/types';

const assignableRoles = [
  UserRole.ADMIN,
  UserRole.USER,
  UserRole.SUPER_ADMIN,
] as const;

const botTypes = [BotType.TELEGRAM, BotType.WHATSAPP] as const;

// Base schema — password is always optional at schema level
const baseSchema = z.object({
  name: z.string().min(1, 'El nombre es requerido'),
  email: z.string().email('Correo inválido'),
  role: z.enum(assignableRoles, { required_error: 'El rol es requerido' }),
  botType: z.enum(botTypes, { required_error: 'El tipo de bot es requerido' }),
  password: z
    .string()
    .min(6, 'La contraseña debe tener al menos 6 caracteres')
    .optional()
    .or(z.literal('')),
});

// Create schema requires a non-empty password
const createSchema = baseSchema.refine(
  (data) => !!data.password && data.password.length >= 6,
  { message: 'La contraseña es requerida (mínimo 6 caracteres)', path: ['password'] },
);

type FormValues = z.infer<typeof baseSchema>;

interface UserFormModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (values: FormValues) => Promise<void>;
  user?: AdminUser | null;
  loading?: boolean;
}

export default function UserFormModal({
  open,
  onClose,
  onSubmit,
  user,
  loading = false,
}: UserFormModalProps) {
  const mode = user ? 'edit' : 'create';

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(mode === 'create' ? createSchema : baseSchema),
    defaultValues: {
      name: '',
      email: '',
      role: UserRole.USER,
      botType: BotType.TELEGRAM,
      password: '',
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        name: user?.name ?? '',
        email: user?.email ?? '',
        role: user?.role ?? UserRole.USER,
        botType: user?.botType ?? BotType.TELEGRAM,
        password: '',
      });
    }
  }, [open, user, reset]);

  const handleClose = () => {
    reset();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={mode === 'edit' ? 'Editar usuario' : 'Nuevo usuario'}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input
          label="Nombre completo"
          placeholder="Ej. María García"
          error={errors.name?.message}
          {...register('name')}
        />

        <Input
          label="Correo electrónico"
          placeholder="correo@ejemplo.com"
          type="email"
          error={errors.email?.message}
          {...register('email')}
        />

        <div className="flex flex-col gap-1">
          <label htmlFor="role" className="text-sm font-medium text-gray-700">
            Rol
          </label>
          <select
            id="role"
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 transition focus:border-transparent focus:outline-none focus:ring-2 focus:ring-indigo-500"
            {...register('role')}
          >
            <option value={UserRole.USER}>Usuario</option>
            <option value={UserRole.ADMIN}>Administrador</option>
            <option value={UserRole.SUPER_ADMIN}>Super Administrador</option>
          </select>
          {errors.role && (
            <p className="text-xs text-red-600">{errors.role.message}</p>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="botType" className="text-sm font-medium text-gray-700">
            Tipo de bot
          </label>
          <select
            id="botType"
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 transition focus:border-transparent focus:outline-none focus:ring-2 focus:ring-indigo-500"
            {...register('botType')}
          >
            <option value={BotType.TELEGRAM}>Telegram</option>
            <option value={BotType.WHATSAPP}>WhatsApp</option>
          </select>
          {errors.botType && (
            <p className="text-xs text-red-600">{errors.botType.message}</p>
          )}
        </div>

        <Input
          label={mode === 'create' ? 'Contraseña' : 'Nueva contraseña (opcional)'}
          placeholder={mode === 'create' ? 'Mínimo 6 caracteres' : 'Dejar vacío para no cambiar'}
          type="password"
          error={errors.password?.message}
          {...register('password')}
        />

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
            {mode === 'edit' ? 'Guardar cambios' : 'Crear usuario'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
