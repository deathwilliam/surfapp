import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { ConversationList } from '@/components/messages/ConversationList';
import { BookingActions } from '@/components/booking/BookingActions';
import { ClearHistoryButton } from '@/components/booking/ClearHistoryButton';

const toastMock = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
vi.mock('sonner', () => ({ toast: toastMock }));

const fetchMock = vi.fn();

beforeEach(() => {
    fetchMock.mockReset();
    toastMock.error.mockReset();
    toastMock.success.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    // Any leftover window.confirm/alert would make these tests fail loudly.
    vi.stubGlobal('confirm', () => { throw new Error('window.confirm must not be used'); });
    vi.stubGlobal('alert', () => { throw new Error('window.alert must not be used'); });
});

afterEach(() => {
    vi.unstubAllGlobals();
});

function jsonResponse(status: number, body: unknown) {
    return new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
    });
}

describe('ConfirmDialog', () => {
    it('closes after onConfirm succeeds', async () => {
        const onOpenChange = vi.fn();
        const onConfirm = vi.fn().mockResolvedValue(undefined);
        render(
            <ConfirmDialog open onOpenChange={onOpenChange} title="T" description="D"
                confirmLabel="Sí" onConfirm={onConfirm} />
        );

        fireEvent.click(screen.getByRole('button', { name: 'Sí' }));

        await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
        expect(onConfirm).toHaveBeenCalledTimes(1);
    });

    it('stays open and re-enables its buttons when onConfirm throws', async () => {
        const onOpenChange = vi.fn();
        let reject!: (e: Error) => void;
        const onConfirm = vi.fn(() => new Promise<void>((_, r) => { reject = r; }));
        render(
            <ConfirmDialog open onOpenChange={onOpenChange} title="T" description="D"
                confirmLabel="Sí" pendingLabel="Procesando..." onConfirm={onConfirm} />
        );

        fireEvent.click(screen.getByRole('button', { name: 'Sí' }));
        const pending = await screen.findByRole('button', { name: 'Procesando...' });
        expect(pending).toBeDisabled();
        expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();

        reject(new Error('boom'));

        const retry = await screen.findByRole('button', { name: 'Sí' });
        expect(retry).toBeEnabled();
        expect(onOpenChange).not.toHaveBeenCalledWith(false);
    });
});

describe('ConversationList', () => {
    const conversations = [
        { id: 'b1', otherUser: { name: 'Ana', image: null }, bookingDate: new Date('2026-12-05T00:00:00Z'), status: 'confirmed' },
        { id: 'b2', otherUser: { name: 'Beto', image: null }, bookingDate: new Date('2026-12-06T00:00:00Z'), status: 'confirmed' },
    ];

    it('asks in a dialog before hiding one conversation, then calls the API', async () => {
        fetchMock.mockResolvedValue(jsonResponse(200, { success: true }));
        render(<ConversationList conversations={conversations} />);

        fireEvent.click(screen.getAllByRole('button', { name: 'Ocultar conversación' })[0]);
        expect(screen.getByText('¿Ocultar esta conversación?')).toBeInTheDocument();
        expect(fetchMock).not.toHaveBeenCalled();

        fireEvent.click(screen.getByRole('button', { name: 'Ocultar' }));

        await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/messages/clear?bookingId=b1', { method: 'DELETE' }));
        await waitFor(() => expect(screen.queryByText('Ana')).not.toBeInTheDocument());
        expect(screen.getByText('Beto')).toBeInTheDocument();
    });

    it('restores every conversation and shows a toast when hide-all fails', async () => {
        fetchMock.mockResolvedValue(jsonResponse(500, { error: 'x' }));
        render(<ConversationList conversations={conversations} />);

        fireEvent.click(screen.getByRole('button', { name: /Limpiar Todo/ }));
        expect(screen.getByText('¿Ocultar todas tus conversaciones?')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Ocultar' }));

        await waitFor(() => expect(toastMock.error).toHaveBeenCalledWith('No se pudieron ocultar las conversaciones'));
        expect(fetchMock).toHaveBeenCalledWith('/api/messages/clear-all', { method: 'DELETE' });
        expect(screen.getByText('Ana')).toBeInTheDocument();
        expect(screen.getByText('Beto')).toBeInTheDocument();
        // Dialog still open so the user can retry.
        expect(screen.getByRole('button', { name: 'Ocultar' })).toBeEnabled();
    });
});

describe('BookingActions cancel dialog', () => {
    function openCancelDialog() {
        render(<BookingActions bookingId="bk1" currentStatus="confirmed" isInstructor={false} />);
        fireEvent.click(screen.getByRole('button', { name: /Cancelar/ }));
    }

    it('does not allow confirming without a reason', () => {
        openCancelDialog();
        expect(screen.getByRole('button', { name: 'Confirmar Cancelación' })).toBeDisabled();
        fireEvent.change(screen.getByLabelText('Razón de cancelación'), { target: { value: '   ' } });
        expect(screen.getByRole('button', { name: 'Confirmar Cancelación' })).toBeDisabled();
    });

    it('keeps the dialog and the typed reason when the API rejects, and shows its message', async () => {
        fetchMock.mockResolvedValue(jsonResponse(409, { error: 'La reserva ya fue cancelada' }));
        openCancelDialog();

        fireEvent.change(screen.getByLabelText('Razón de cancelación'), { target: { value: 'Me enfermé' } });
        fireEvent.click(screen.getByRole('button', { name: 'Confirmar Cancelación' }));

        await waitFor(() => expect(toastMock.error).toHaveBeenCalledWith('La reserva ya fue cancelada'));
        expect(screen.getByLabelText('Razón de cancelación')).toHaveValue('Me enfermé');
        expect(screen.getByRole('button', { name: 'Confirmar Cancelación' })).toBeEnabled();

        const [url, init] = fetchMock.mock.calls[0];
        expect(url).toBe('/api/bookings/bk1/status');
        expect(JSON.parse(init.body)).toEqual({ status: 'cancelled', cancellationReason: 'Me enfermé' });
    });

    it('closes the dialog after a successful cancel', async () => {
        fetchMock.mockResolvedValue(jsonResponse(200, { id: 'bk1', status: 'cancelled' }));
        openCancelDialog();

        fireEvent.change(screen.getByLabelText('Razón de cancelación'), { target: { value: 'Cambio de planes' } });
        fireEvent.click(screen.getByRole('button', { name: 'Confirmar Cancelación' }));

        await waitFor(() => expect(toastMock.success).toHaveBeenCalledWith('Reserva cancelada'));
        await waitFor(() => expect(screen.queryByLabelText('Razón de cancelación')).not.toBeInTheDocument());
    });
});

describe('ClearHistoryButton', () => {
    it('warns that the deletion also affects the instructor before calling the API', async () => {
        fetchMock.mockResolvedValue(jsonResponse(200, { count: 2 }));
        render(<ClearHistoryButton />);

        fireEvent.click(screen.getByRole('button', { name: /Limpiar Canceladas/ }));
        expect(screen.getByText(/también del historial del instructor/)).toBeInTheDocument();
        expect(fetchMock).not.toHaveBeenCalled();

        fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));

        await waitFor(() => expect(toastMock.success).toHaveBeenCalledWith('Se eliminaron 2 reservas canceladas'));
        expect(fetchMock).toHaveBeenCalledWith('/api/bookings/cleanup?status=cancelled', { method: 'DELETE' });
    });
});
