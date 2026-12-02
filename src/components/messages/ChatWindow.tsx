'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { toast } from 'sonner';
import { useSession } from 'next-auth/react';
import { useVisibilityPolling } from '@/hooks/useVisibilityPolling';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { format } from 'date-fns';
import { enUS, es } from 'date-fns/locale';
import { Send, Loader2 } from 'lucide-react';
import { useLanguage } from '@/components/providers/LanguageProvider';

interface Message {
    id: string;
    senderId: string;
    messageText: string;
    createdAt: string;
    sender: {
        firstName: string;
        lastName: string;
        profileImageUrl: string | null;
    };
}

interface ChatWindowProps {
    bookingId: string;
    otherUserName: string;
}

export function ChatWindow({ bookingId }: ChatWindowProps) {
    const { data: session } = useSession();
    const { t, language } = useLanguage();
    const [messages, setMessages] = useState<Message[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isInitialLoading, setIsInitialLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const lastMessageIdRef = useRef<string | null>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    const fetchMessages = useCallback(async () => {
        try {
            const res = await fetch(`/api/messages?bookingId=${bookingId}`);
            if (res.ok) {
                const data = await res.json();
                setMessages(data);
                setLoadError(false);
            } else {
                setLoadError(true);
            }
        } catch (error) {
            console.error('Error fetching messages:', error);
            setLoadError(true);
        } finally {
            setIsInitialLoading(false);
        }
    }, [bookingId]);

    const markAsRead = useCallback(async () => {
        try {
            await fetch('/api/messages/mark-read', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ bookingId }),
            });
        } catch (error) {
            console.error('Error marking messages as read:', error);
        }
    }, [bookingId]);

    useEffect(() => {
        lastMessageIdRef.current = null;
    }, [bookingId]);

    useVisibilityPolling(fetchMessages, 10_000, Boolean(session?.user), bookingId);

    useEffect(() => {
        if (messages.length === 0) return;
        const latestId = messages[messages.length - 1]?.id ?? null;
        if (latestId && latestId !== lastMessageIdRef.current) {
            lastMessageIdRef.current = latestId;
            scrollToBottom();
            void markAsRead();
        }
    }, [messages, markAsRead]);

    const handleSendMessage = async () => {
        if (!newMessage.trim()) return;

        const messageToSend = newMessage;
        setNewMessage(''); // Clear immediately for better UX
        setIsLoading(true);

        try {
            const res = await fetch('/api/messages', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    bookingId,
                    messageText: messageToSend,
                }),
            });

            if (res.ok) {
                fetchMessages(); // Refresh immediately
            } else {
                const error = await res.json();
                console.error('Error sending message:', error);
                toast.error(error.error || t('chatSendError'));
                setNewMessage(messageToSend); // Restore message on error
            }
        } catch (error) {
            console.error('Error sending message:', error);
            toast.error(t('chatSendErrorRetry'));
            setNewMessage(messageToSend); // Restore message on error
        } finally {
            setIsLoading(false);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
        }
    };

    if (!session) return <div>{t('chatLoginRequired')}</div>;

    return (
        <Card className="flex h-[500px] flex-col">
            <CardContent className="flex-1 overflow-y-auto p-4">
                {isInitialLoading ? (
                    <div role="status" aria-live="polite" className="flex h-full items-center justify-center">
                        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                    </div>
                ) : loadError && messages.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                        <p className="text-sm text-destructive">{t('chatLoadError')}</p>
                        <Button variant="outline" size="sm" onClick={() => void fetchMessages()}>
                            {t('retry')}
                        </Button>
                    </div>
                ) : messages.length === 0 ? (
                    <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                        {t('startConversation')}
                    </div>
                ) : (
                <div className="space-y-4">
                    {messages.map((message) => {
                        const isMe = message.senderId === session.user?.id;
                        return (
                            <div
                                key={message.id}
                                className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
                            >
                                <div
                                    className={`flex max-w-[80%] items-end gap-2 ${isMe ? 'flex-row-reverse' : 'flex-row'
                                        }`}
                                >
                                    {!isMe && (
                                        <Avatar className="h-8 w-8">
                                            <AvatarImage
                                                src={message.sender.profileImageUrl || undefined}
                                            />
                                            <AvatarFallback>
                                                {message.sender.firstName[0]}
                                            </AvatarFallback>
                                        </Avatar>
                                    )}
                                    <div
                                        className={`rounded-lg px-4 py-2 ${isMe
                                            ? 'bg-primary text-primary-foreground'
                                            : 'bg-muted text-foreground'
                                            }`}
                                    >
                                        <p className="text-sm">{message.messageText}</p>
                                        <p className={`mt-1 text-[10px] ${isMe ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                                            {format(new Date(message.createdAt), 'HH:mm', {
                                                locale: language === 'es' ? es : enUS,
                                            })}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                    <div ref={messagesEndRef} />
                </div>
                )}
            </CardContent>
            <CardFooter className="border-t p-3">
                <div className="flex w-full gap-2">
                    <Textarea
                        placeholder={t('chatPlaceholder')}
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyDown={handleKeyDown}
                        className="min-h-[40px] resize-none"
                        rows={1}
                    />
                    <Button
                        size="icon"
                        className="h-10 w-10 shrink-0"
                        aria-label={t('chatSendAria')}
                        onClick={handleSendMessage}
                        disabled={isLoading || !newMessage.trim()}
                    >
                        <Send className="h-4 w-4" />
                    </Button>
                </div>
            </CardFooter>
        </Card>
    );
}
