'use client';

import { useMemo } from 'react';
import { type ColumnDef } from '@tanstack/react-table';
import { Pencil, Trash2, UserPlus } from 'lucide-react';
import DataTable from '@/components/ui/DataTable';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { BotType, UserRole, type AdminUser } from '@/types';

interface UsersTableProps {
  data: AdminUser[];
  total: number;
  page: number;
  limit: number;
  loading?: boolean;
  onPageChange: (page: number) => void;
  onAdd: () => void;
  onEdit: (user: AdminUser) => void;
  onDelete: (user: AdminUser) => void;
}

const userRoleMap: Record<UserRole, string> = {
  [UserRole.ADMIN]: 'Admin',
  [UserRole.USER]: 'User',
  [UserRole.SUPER_ADMIN]: 'Super Admin',
};

const userRoleVariantMap: Record<UserRole, 'warning' | 'neutral' | 'danger'> = {
  [UserRole.ADMIN]: 'warning',
  [UserRole.USER]: 'neutral',
  [UserRole.SUPER_ADMIN]: 'danger',
};

const botTypeLabel: Record<BotType, string> = {
  [BotType.TELEGRAM]: 'Telegram',
  [BotType.WHATSAPP]: 'WhatsApp',
};
export default function UsersTable({
  data,
  total,
  page,
  limit,
  loading = false,
  onPageChange,
  onAdd,
  onEdit,
  onDelete,
}: UsersTableProps) {
  const pageCount = Math.ceil(total / limit);

  const columns = useMemo<ColumnDef<AdminUser, unknown>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Nombre',
        cell: ({ getValue }) => (
          <span className="font-medium text-gray-900">{getValue() as string}</span>
        ),
      },
      {
        accessorKey: 'email',
        header: 'Correo',
        cell: ({ getValue }) => (
          <span className="text-gray-600">{getValue() as string}</span>
        ),
      },
      {
        accessorKey: 'role',
        header: 'Rol',
        cell: ({ getValue }) => {
          const role = getValue() as AdminUser['role'];
          return (
            <Badge
              label={userRoleMap[role]}
              variant={userRoleVariantMap[role]}
            />
          );
        },
      },
      {
        accessorKey: 'botType',
        header: 'Bot',
        cell: ({ getValue }) => {
          const botType = (getValue() as BotType | undefined) ?? BotType.TELEGRAM;
          return <Badge label={botTypeLabel[botType]} variant="neutral" />;
        },
      },
      {
        accessorKey: 'createdAt',
        header: 'Registro',
        cell: ({ getValue }) =>
          new Date(getValue() as string).toLocaleDateString('es-MX', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          }),
      },
      {
        id: 'actions',
        header: 'Acciones',
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <button
              onClick={() => onEdit(row.original)}
              className="rounded-lg p-1.5 text-indigo-600 transition hover:bg-indigo-50"
              title="Editar"
              aria-label="Editar usuario"
            >
              <Pencil size={15} />
            </button>
            <button
              onClick={() => onDelete(row.original)}
              className="rounded-lg p-1.5 text-red-500 transition hover:bg-red-50"
              title="Eliminar"
              aria-label="Eliminar usuario"
            >
              <Trash2 size={15} />
            </button>
          </div>
        ),
      },
    ],
    [onEdit, onDelete],
  );

  return (
    <div className="flex flex-col gap-4">
      {/* Toolbar */}
      <div className="flex justify-end">
        <Button onClick={onAdd} className="w-full sm:w-auto">
          <UserPlus size={16} />
          Nuevo usuario
        </Button>
      </div>

      <DataTable<AdminUser>
        data={data}
        columns={columns}
        pageIndex={page - 1}
        pageCount={pageCount}
        onPageChange={(newIndex) => onPageChange(newIndex + 1)}
        loading={loading}
      />
    </div>
  );
}
