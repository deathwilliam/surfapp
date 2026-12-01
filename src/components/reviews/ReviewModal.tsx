'use client';

import { useState } from 'react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Star, Send, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useLanguage } from '@/components/providers/LanguageProvider';

interface ReviewModalProps {
    bookingId: string;
    instructorName: string;
    children: React.ReactNode;
}

export function ReviewModal({ bookingId, instructorName, children }: ReviewModalProps) {
    const { t } = useLanguage();
    const [open, setOpen] = useState(false);
    const [rating, setRating] = useState(0);
    const [comment, setComment] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const router = useRouter();

    const handleSubmit = async () => {
        if (rating === 0) return;

        setIsSubmitting(true);
        try {
            const response = await fetch('/api/reviews', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    bookingId,
                    rating,
                    comment,
                }),
            });

            if (response.ok) {
                toast.success(t('reviewSubmitSuccess'));
                setOpen(false);
                router.refresh();
            } else {
                const data = await response.json();
                toast.error(data.error || t('reviewSubmitError'));
            }
        } catch (error) {
            console.error('Error submitting review:', error);
            toast.error(t('reviewSubmitError'));
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>{t('reviewRateTitle')} {instructorName}</DialogTitle>
                    <DialogDescription>
                        {t('reviewRateDesc')}
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="flex justify-center gap-2">
                        {[1, 2, 3, 4, 5].map((star) => (
                            <button
                                key={star}
                                type="button"
                                onClick={() => setRating(star)}
                                aria-label={`${star} ${t('reviewStarOfFive')}`}
                                aria-pressed={star <= rating}
                                className="flex h-10 w-10 items-center justify-center rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                            >
                                <Star
                                    className={`h-8 w-8 ${star <= rating
                                        ? 'fill-secondary text-secondary'
                                        : 'text-muted-foreground/30'
                                        }`}
                                />
                            </button>
                        ))}
                    </div>
                    <Textarea
                        placeholder={t('reviewCommentPlaceholder')}
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        className="min-h-[100px]"
                    />
                </div>
                <DialogFooter>
                    <Button
                        onClick={handleSubmit}
                        disabled={rating === 0 || isSubmitting}
                    >
                        {isSubmitting ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                            <Send className="mr-2 h-4 w-4" />
                        )}
                        {isSubmitting ? t('reviewSubmitting') : t('reviewSubmitBtn')}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
