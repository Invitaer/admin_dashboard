'use client';

import { AlertTriangle } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import Button from '@/components/ui/Button';
import type { Guest } from '@/types';

interface DeleteConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  guest: Guest | null;
  loading?: boolean;
  entityLabel?: string;
}

export default function DeleteConfirmModal({
  open,
  onClose,
  onConfirm,
  guest,
  loading = false,
  entityLabel = 'invitado',
}: DeleteConfirmModalProps) {
  return (
    <Modal open={open} onClose={onClose} title={`Eliminar ${entityLabel}`} maxWidth="sm">
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-100">
          <AlertTriangle size={28} className="text-red-600" />
        </div>

        <div>
          <p className="text-gray-700">
            ¿Estás seguro que deseas eliminar al {entityLabel}{' '}
            <strong className="text-gray-900">{guest?.name}</strong>?
          </p>
          <p className="mt-1 text-sm text-gray-500">Esta acción no se puede deshacer.</p>
        </div>

        <div className="flex w-full gap-3">
          <Button
            type="button"
            variant="secondary"
            className="flex-1"
            onClick={onClose}
            disabled={loading}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            variant="danger"
            className="flex-1"
            onClick={onConfirm}
            loading={loading}
          >
            Sí, eliminar
          </Button>
        </div>
      </div>
    </Modal>
  );
}
