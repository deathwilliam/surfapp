'use client';

import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';

export function ClearHistoryButton() {
    const router = useRouter();
    const [open, setOpen] = useState(false);

    // DELETE /api/bookings/cleanup removes the bookings and their messages,
    // reviews and payments for both parties (DevTracker task #8). The copy
    // must say so until that behavior is decided.
    const handleClear = async () => {
        let res: Response;
        try {
            res = await fetch('/api/bookings/cleanup?status=cancelled', {
                method: 'DELETE',
            });
        } catch (error) {
            console.error(error);
            toast.error('No se pudo conectar. Revisa tu conexión e intenta de nuevo.');
            throw error;
        }

        if (!res.ok) {
            toast.error('No se pudo limpiar el historial');
            throw new Error(`cleanup failed: ${res.status}`);
        }

        const { count } = (await res.json().catch(() => ({ count: 0 }))) as { count?: number };
        toast.success(
            !count
                ? 'No había reservas canceladas para eliminar'
                : count === 1
                    ? 'Se eliminó 1 reserva cancelada'
                    : `Se eliminaron ${count} reservas canceladas`
        );
        router.refresh();
    };

    return (
        <>
            <Button
                variant="ghost"
                size="sm"
                onClick={() => setOpen(true)}
                className="text-muted-foreground hover:text-destructive gap-2"
            >
                <Trash2 className="h-4 w-4" />
                Limpiar Canceladas
            </Button>
            <ConfirmDialog
                open={open}
                onOpenChange={setOpen}
                title="¿Eliminar las reservas canceladas?"
                description="Se borrarán para siempre tus reservas canceladas junto con sus mensajes, reseñas y pagos, también del historial del instructor. No se puede deshacer."
                confirmLabel="Eliminar"
                pendingLabel="Eliminando..."
                destructive
                onConfirm={handleClear}
            />
        </>
    );
}
