'use client';

import { useState, useMemo } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  flexRender,
  createColumnHelper,
  type SortingState,
} from '@tanstack/react-table';
import {
  ChevronUp,
  ChevronDown,
  ChevronsUpDown,
  Pencil,
  Trash2,
  Search,
  ChevronLeft,
  ChevronRight,
  UserPlus,
} from 'lucide-react';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import type { Guest } from '@/types';

const col = createColumnHelper<Guest>();

interface GuestsTableProps {
  data: Guest[];
  onAdd: () => void;
  onEdit: (guest: Guest) => void;
  onDelete: (guest: Guest) => void;
}

export default function GuestsTable({ data, onAdd, onEdit, onDelete }: GuestsTableProps) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState('');

  const columns = useMemo(
    () => [
      col.accessor('name', {
        header: 'Nombre',
        cell: (info) => (
          <span className="font-medium text-gray-900">{info.getValue()}</span>
        ),
      }),
      col.accessor('phone', {
        header: 'Teléfono',
        cell: (info) => <span className="text-gray-600">{info.getValue()}</span>,
      }),
      col.accessor('email', {
        header: 'Correo',
        cell: (info) =>
          info.getValue() ? (
            <span className="text-gray-600">{info.getValue()}</span>
          ) : (
            <span className="text-gray-300 italic text-xs">—</span>
          ),
      }),
      col.accessor('tableId', {
        header: 'Mesa',
        cell: (info) =>
          info.getValue() ? (
            <span className="font-mono text-xs text-gray-500">
              {info.getValue()!.slice(0, 8)}…
            </span>
          ) : (
            <span className="text-gray-300 italic text-xs">—</span>
          ),
      }),
      col.accessor('rsvpStatus', {
        header: 'Asistencia',
        cell: (info) => {
          const map = {
            ACCEPTED: { label: 'Confirmada', variant: 'success' as const },
            DECLINED: { label: 'No asistirá', variant: 'danger' as const },
            PENDING: { label: 'Pendiente', variant: 'neutral' as const },
          };
          const { label, variant } = map[info.getValue()];
          return <Badge label={label} variant={variant} />;
        },
      }),
      col.accessor('rsvpMessage', {
        header: 'Mensaje',
        cell: (info) =>
          info.getValue() ? (
            <span
              className="block max-w-xs truncate text-gray-600"
              title={info.getValue()!}
            >
              {info.getValue()}
            </span>
          ) : (
            <span className="text-gray-300 italic text-xs">—</span>
          ),
      }),
      col.accessor('invitationSent', {
        header: 'Invitación',
        cell: (info) => (
          <Badge
            label={info.getValue() ? 'Enviada' : 'No enviada'}
            variant={info.getValue() ? 'success' : 'warning'}
          />
        ),
      }),
      col.accessor('createdAt', {
        header: 'Registro',
        cell: (info) =>
          new Date(info.getValue()).toLocaleDateString('es-MX', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          }),
      }),
      col.display({
        id: 'actions',
        header: 'Acciones',
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <button
              onClick={() => onEdit(row.original)}
              className="rounded-lg p-1.5 text-indigo-600 transition hover:bg-indigo-50"
              title="Editar"
              aria-label="Editar invitado"
            >
              <Pencil size={15} />
            </button>
            <button
              onClick={() => onDelete(row.original)}
              className="rounded-lg p-1.5 text-red-500 transition hover:bg-red-50"
              title="Eliminar"
              aria-label="Eliminar invitado"
            >
              <Trash2 size={15} />
            </button>
          </div>
        ),
      }),
    ],
    [onEdit, onDelete],
  );

  const table = useReactTable({
    data,
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 10 } },
  });

  return (
    <div className="flex flex-col gap-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder="Buscar invitado…"
            className="w-full rounded-xl border border-gray-300 bg-white py-2.5 pl-9 pr-3 text-sm placeholder-gray-400 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <Button onClick={onAdd} className="w-full sm:w-auto">
          <UserPlus size={16} />
          Nuevo invitado
        </Button>
      </div>

      {/* Table (scrollable on mobile) */}
      <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-gray-100">
          <thead className="bg-gray-50">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((header) => (
                  <th
                    key={header.id}
                    scope="col"
                    className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500"
                    style={{ width: header.getSize() !== 150 ? header.getSize() : undefined }}
                  >
                    {header.isPlaceholder ? null : (
                      <button
                        className={`flex items-center gap-1 ${
                          header.column.getCanSort() ? 'cursor-pointer select-none hover:text-gray-900' : 'cursor-default'
                        }`}
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {header.column.getCanSort() && (
                          <span className="text-gray-400">
                            {header.column.getIsSorted() === 'asc' ? (
                              <ChevronUp size={13} />
                            ) : header.column.getIsSorted() === 'desc' ? (
                              <ChevronDown size={13} />
                            ) : (
                              <ChevronsUpDown size={13} />
                            )}
                          </span>
                        )}
                      </button>
                    )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>

          <tbody className="divide-y divide-gray-50 bg-white">
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="py-12 text-center text-sm text-gray-400"
                >
                  No se encontraron invitados
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  className="transition hover:bg-indigo-50/30"
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="whitespace-nowrap px-4 py-3 text-sm">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
        <p className="text-sm text-gray-500">
          Mostrando{' '}
          <strong>
            {table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1}–
            {Math.min(
              (table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize,
              table.getFilteredRowModel().rows.length,
            )}
          </strong>{' '}
          de <strong>{table.getFilteredRowModel().rows.length}</strong> invitados
        </p>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            <ChevronLeft size={14} />
            Anterior
          </Button>
          <span className="text-sm text-gray-600">
            Página {table.getState().pagination.pageIndex + 1} de {table.getPageCount()}
          </span>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            Siguiente
            <ChevronRight size={14} />
          </Button>
        </div>
      </div>
    </div>
  );
}
