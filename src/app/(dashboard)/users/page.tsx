'use client';

import { useState, useEffect, useCallback } from 'react';
import { Users } from 'lucide-react';
import SearchBar from '@/components/ui/SearchBar';
import UsersTable from '@/components/users/UsersTable';
import UserFormModal from '@/components/users/UserFormModal';
import DeleteConfirmModal from '@/components/guests/DeleteConfirmModal';
import { usersApi } from '@/lib/api';
import { BotType, UserRole, type AdminUser } from '@/types';

type ModalState =
  | { type: 'closed' }
  | { type: 'create' }
  | { type: 'edit'; user: AdminUser }
  | { type: 'delete'; user: AdminUser };

const LIMIT = 10;

export default function UsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalState>({ type: 'closed' });

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await usersApi.findAll({ search: search || undefined, page, limit: LIMIT });
      setUsers(result.data);
      setTotal(result.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar los usuarios');
    } finally {
      setLoading(false);
    }
  }, [search, page]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Reset to page 1 when search changes
  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleCreate = async (dto: {
    name: string;
    email: string;
    role: UserRole;
    botType: BotType;
    password?: string;
  }) => {
    setActionLoading(true);
    try {
      await usersApi.create({
        name: dto.name,
        email: dto.email,
        role: dto.role,
        botType: dto.botType,
        password: dto.password ?? '',
      });
      setModal({ type: 'closed' });
      await fetchUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear el usuario');
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdate = async (dto: {
    name: string;
    email: string;
    role: UserRole;
    botType: BotType;
    password?: string;
  }) => {
    if (modal.type !== 'edit') return;
    setActionLoading(true);
    try {
      await usersApi.update(modal.user.id, {
        name: dto.name,
        email: dto.email,
        role: dto.role,
        botType: dto.botType,
        ...(dto.password ? { password: dto.password } : {}),
      });
      setModal({ type: 'closed' });
      await fetchUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al actualizar el usuario');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (modal.type !== 'delete') return;
    setActionLoading(true);
    try {
      await usersApi.remove(modal.user.id);
      setModal({ type: 'closed' });
      await fetchUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al eliminar el usuario');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Page header */}
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100">
          <Users size={20} className="text-indigo-600" />
        </div>
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Usuarios</h1>
          <p className="text-sm text-gray-500">Gestiona los usuarios del sistema</p>
        </div>
      </div>

      {/* Search bar */}
      <SearchBar
        value={search}
        onChange={handleSearchChange}
        placeholder="Buscar usuario…"
      />

      {/* Error banner */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Users table */}
      <UsersTable
        data={users}
        total={total}
        page={page}
        limit={LIMIT}
        loading={loading}
        onPageChange={setPage}
        onAdd={() => setModal({ type: 'create' })}
        onEdit={(user) => setModal({ type: 'edit', user })}
        onDelete={(user) => setModal({ type: 'delete', user })}
      />

      {/* Create / Edit modal */}
      <UserFormModal
        open={modal.type === 'create' || modal.type === 'edit'}
        onClose={() => setModal({ type: 'closed' })}
        onSubmit={modal.type === 'edit' ? handleUpdate : handleCreate}
        user={modal.type === 'edit' ? modal.user : null}
        loading={actionLoading}
      />

      {/* Delete confirmation */}
      <DeleteConfirmModal
        open={modal.type === 'delete'}
        onClose={() => setModal({ type: 'closed' })}
        onConfirm={handleDelete}
        entity={modal.type === 'delete' ? modal.user : null}
        loading={actionLoading}
        entityLabel="usuario"
      />
    </div>
  );
}
