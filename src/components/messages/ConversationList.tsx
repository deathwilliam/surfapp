'use client';

import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { slotWallClock } from '@/lib/dates';
import { es } from 'date-fns/locale';
import Link from 'next/link';
import { Trash2, MessageSquare } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';

interface Conversation {
    id: string; // Booking ID
    otherUser: {
        name: string;
        image: string | null;
    };
    lastMessage?: {
        text: string;
        createdAt: Date;
    };
    bookingDate: Date;
    status: string;
}

interface ConversationListProps {
    conversations: Conversation[];
}

export function ConversationList({ conversations: initialConversations }: ConversationListProps) {
    const router = useRouter();
    const [conversations, setConversations] = useState<Conversation[]>(initialConversations);

    // Sync state if props change (revalidation)
    useEffect(() => {
        setConversations(initialConversations);
    }, [initialConversations]);

    // Which hide action is waiting for confirmation: one booking id, or 'all'.
    const [pendingHide, setPendingHide] = useState<string | null>(null);

    const askToHide = (e: React.MouseEvent, bookingId: string) => {
        e.preventDefault();
        e.stopPropagation();
        setPendingHide(bookingId);
    };

    // Hides optimistically; on failure restores the list, reports it and
    // throws so ConfirmDialog stays open for a retry.
    const hide = async (target: string) => {
        const hideAll = target === 'all';
        setConversations(prev => (hideAll ? [] : prev.filter(c => c.id !== target)));

        let res: Response;
        try {
            res = await fetch(
                hideAll
                    ? '/api/messages/clear-all'
                    : `/api/messages/clear?bookingId=${encodeURIComponent(target)}`,
                { method: 'DELETE' }
            );
        } catch (error) {
            console.error(error);
            setConversations(initialConversations);
            toast.error('No se pudo conectar. Revisa tu conexión e intenta de nuevo.');
            throw error;
        }

        if (!res.ok) {
            setConversations(initialConversations);
            toast.error(hideAll ? 'No se pudieron ocultar las conversaciones' : 'No se pudo ocultar la conversación');
            throw new Error(`hide failed: ${res.status}`);
        }

        router.refresh();
    };

    const confirmDialog = (
        <ConfirmDialog
            open={pendingHide !== null}
            onOpenChange={(open) => {
                if (!open) setPendingHide(null);
            }}
            title={pendingHide === 'all' ? '¿Ocultar todas tus conversaciones?' : '¿Ocultar esta conversación?'}
            description={
                pendingHide === 'all'
                    ? 'Dejarás de verlas tú; las otras personas las conservan.'
                    : 'Dejarás de verla tú; la otra persona la conserva.'
            }
            confirmLabel="Ocultar"
            pendingLabel="Ocultando..."
            destructive
            onConfirm={() => (pendingHide ? hide(pendingHide) : undefined)}
        />
    );

    // Both branches return <>{content}{confirmDialog}</> so the dialog keeps its
    // position (and its pending state) when hiding empties the list.
    if (conversations.length === 0) {
        return (
            <>
            <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="rounded-full bg-muted p-4">
                    <MessageSquare className="h-8 w-8 text-muted-foreground" />
                </div>
                <h3 className="mt-4 text-lg font-semibold">No hay mensajes</h3>
                <p className="text-muted-foreground">
                    Tus conversaciones con instructores o estudiantes aparecerán aquí.
                </p>
            </div>
            {confirmDialog}
            </>
        );
    }

    return (
        <>
        <div className="space-y-4">
            <div className="flex justify-end">
                <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => setPendingHide('all')}
                    className="gap-2"
                >
                    <Trash2 className="h-4 w-4" />
                    Limpiar Todo
                </Button>
            </div>

            <div className="grid gap-4">
                {conversations.map((conversation) => (
                    <div key={conversation.id} className="relative group">
                        <Link href={`/dashboard/messages/${conversation.id}`}>
                            <Card className="transition-all hover:bg-blue-50/50 hover:border-blue-200 border-blue-100/50 shadow-sm hover:shadow-md pr-12">
                                <CardContent className="flex items-center gap-4 p-4">
                                    <Avatar className="h-12 w-12">
                                        <AvatarImage src={conversation.otherUser.image || ''} />
                                        <AvatarFallback>
                                            {conversation.otherUser.name.charAt(0)}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between">
                                            <h4 className="font-semibold truncate">
                                                {conversation.otherUser.name}
                                            </h4>
                                            {conversation.lastMessage && (
                                                <span className="text-xs text-muted-foreground">
                                                    {format(new Date(conversation.lastMessage.createdAt), 'dd MMM HH:mm', {
                                                        locale: es,
                                                    })}
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex items-center justify-between mt-1">
                                            <p className="text-sm text-muted-foreground truncate">
                                                {conversation.lastMessage
                                                    ? conversation.lastMessage.text
                                                    : 'Inicia una conversación...'}
                                            </p>
                                            <Badge variant="outline" className="ml-2 shrink-0">
                                                {format(slotWallClock(conversation.bookingDate), 'dd/MM/yyyy')}
                                            </Badge>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </Link>
                        <Button
                            variant="ghost"
                            size="icon"
                            aria-label="Ocultar conversación"
                            className="absolute right-2 top-1/2 -translate-y-1/2 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                            onClick={(e) => askToHide(e, conversation.id)}
                            title="Ocultar conversación"
                        >
                            <Trash2 className="h-5 w-5" />
                        </Button>
                    </div>
                ))}
            </div>
        </div>
        {confirmDialog}
        </>
    );
}
