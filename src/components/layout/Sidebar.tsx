'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Calendar, Users, X, LayoutDashboard } from 'lucide-react';
import clsx from 'clsx';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

const nav = [
  { href: '/events', label: 'Eventos', icon: Calendar },
  { href: '/users', label: 'Usuarios', icon: Users },
];

export default function Sidebar({ open, onClose }: SidebarProps) {
  const pathname = usePathname();

  const content = (
    <aside className="flex h-full w-64 flex-col bg-indigo-900 text-white">
      <div className="flex items-center gap-3 px-6 py-5 border-b border-indigo-800">
        <LayoutDashboard size={22} className="text-indigo-300" />
        <span className="font-semibold text-lg tracking-tight">Invitae Admin</span>
        <button
          onClick={onClose}
          className="ml-auto rounded-lg p-1 text-indigo-300 hover:bg-indigo-800 hover:text-white lg:hidden"
          aria-label="Cerrar menú"
        >
          <X size={18} />
        </button>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        {nav.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            onClick={onClose}
            className={clsx(
              'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
              pathname.startsWith(href)
                ? 'bg-indigo-700 text-white'
                : 'text-indigo-200 hover:bg-indigo-800 hover:text-white',
            )}
          >
            <Icon size={18} />
            {label}
          </Link>
        ))}
      </nav>

      <div className="border-t border-indigo-800 px-4 py-3">
        <p className="text-xs text-indigo-400 text-center">Invitae Dashboard v0.1</p>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <div className="hidden lg:flex lg:flex-shrink-0">{content}</div>

      {/* Mobile overlay */}
      {open && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={onClose}
            aria-hidden="true"
          />
          <div className="relative z-50">{content}</div>
        </div>
      )}
    </>
  );
}
