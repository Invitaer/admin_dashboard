'use client';

import { Menu, LogOut, User } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

interface HeaderProps {
  onMenuClick: () => void;
}

export default function Header({ onMenuClick }: HeaderProps) {
  const { user, logout } = useAuth();

  return (
    <header className="flex h-16 items-center gap-4 border-b border-gray-200 bg-white px-4 md:px-6">
      <button
        onClick={onMenuClick}
        className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700 lg:hidden"
        aria-label="Abrir menú"
      >
        <Menu size={20} />
      </button>

      <div className="flex-1" />

      <div className="flex items-center gap-3">
        <div className="hidden items-center gap-2 rounded-xl bg-gray-50 px-3 py-1.5 sm:flex">
          <User size={15} className="text-gray-400" />
          <span className="text-sm text-gray-700">{user?.name ?? user?.email}</span>
        </div>

        <button
          onClick={logout}
          className="flex items-center gap-2 rounded-xl px-3 py-1.5 text-sm text-red-600 transition hover:bg-red-50"
        >
          <LogOut size={15} />
          <span className="hidden sm:inline">Cerrar sesión</span>
        </button>
      </div>
    </header>
  );
}
