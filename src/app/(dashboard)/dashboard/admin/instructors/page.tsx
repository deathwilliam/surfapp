'use client';

import { useCallback, useEffect, useState } from 'react';
import type { AdminUser } from '@/lib/admin/users';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Check, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { LoadingInline } from '@/components/common/LoadingSpinner';

interface Instructor {
    id: string;
    user: {
        firstName: string;
        lastName: string;
        email: string;
        profileImageUrl: string | null;
    };
    experience: number;
    certifications: string[];
    isVerified: boolean;
}

export default function AdminInstructorsPage() {
    const router = useRouter();
    const { t } = useLanguage();
    const [instructors, setInstructors] = useState<Instructor[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);
    const [processingId, setProcessingId] = useState<string | null>(null);

    const fetchInstructors = useCallback(async () => {
        setLoading(true);
        setLoadError(false);
        try {
            const response = await fetch('/api/admin/users?userType=instructor');
            if (!response.ok) {
                throw new Error(t('adminInstructorsLoadError'));
            }
            const data: AdminUser[] = await response.json();
            setInstructors(data.flatMap((u) => u.instructorProfile ? [{
                id: u.instructorProfile.id,
                user: u,
                experience: u.instructorProfile.experienceYears || 0,
                certifications: Array.isArray(u.instructorProfile.certifications)
                    ? u.instructorProfile.certifications.filter((item): item is string => typeof item === 'string') : [],
                isVerified: u.instructorProfile.isVerified
            }] : []));
        } catch (error) {
            console.error('Error fetching instructors:', error);
            setLoadError(true);
            toast.error(t('adminInstructorsLoadError'));
        } finally {
            setLoading(false);
        }
    }, [t]);

    useEffect(() => {
        void fetchInstructors();
    }, [fetchInstructors]);

    const verifyInstructor = async (id: string, verified: boolean) => {
        setProcessingId(id);
        try {
            const response = await fetch(`/api/admin/instructors/${id}/verify`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ verified }),
            });

            if (!response.ok) {
                const data = await response.json().catch(() => null);
                throw new Error(data?.error || t('adminInstructorVerifyError'));
            }

            toast.success(verified ? t('adminInstructorVerifiedSuccess') : t('adminInstructorRejectedSuccess'));
            fetchInstructors();
            router.refresh();
        } catch (error) {
            toast.error(error instanceof Error ? error.message : t('adminInstructorVerifyError'));
        } finally {
            setProcessingId(null);
        }
    };

    if (loading) return <LoadingInline message={t('loading')} />;

    if (loadError) {
        return (
            <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                <p className="text-sm text-destructive">{t('adminInstructorsLoadError')}</p>
                <Button variant="outline" size="sm" onClick={() => void fetchInstructors()}>
                    {t('retry')}
                </Button>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">{t('adminInstructorsTitle')}</h1>
                <p className="text-muted-foreground">
                    {t('adminInstructorsSubtitle')}
                </p>
            </div>

            <div className="rounded-md border overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>{t('instructorLabel')}</TableHead>
                            <TableHead>{t('adminTableExperience')}</TableHead>
                            <TableHead>{t('adminTableCertifications')}</TableHead>
                            <TableHead>{t('tableStatus')}</TableHead>
                            <TableHead className="text-right">{t('tableActions')}</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {instructors.map((instructor) => (
                            <TableRow key={instructor.id}>
                                <TableCell className="flex items-center gap-3">
                                    <Avatar>
                                        <AvatarImage src={instructor.user.profileImageUrl || ''} />
                                        <AvatarFallback>{instructor.user.firstName[0]}</AvatarFallback>
                                    </Avatar>
                                    <div>
                                        <div className="font-medium">{instructor.user.firstName} {instructor.user.lastName}</div>
                                        <div className="text-sm text-muted-foreground">{instructor.user.email}</div>
                                    </div>
                                </TableCell>
                                <TableCell>{instructor.experience} {t('adminYearsUnit')}</TableCell>
                                <TableCell>
                                    <div className="flex flex-wrap gap-1">
                                        {instructor.certifications.map((cert, i) => (
                                            <Badge key={i} variant="outline" className="text-xs">
                                                {cert}
                                            </Badge>
                                        ))}
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <Badge variant={instructor.isVerified ? 'default' : 'secondary'}>
                                        {instructor.isVerified ? t('verified') : t('statusPending')}
                                    </Badge>
                                </TableCell>
                                <TableCell className="text-right">
                                    {!instructor.isVerified && (
                                        <div className="flex justify-end gap-2">
                                            <Button
                                                size="icon"
                                                variant="outline"
                                                aria-label={t('adminVerifyAria')}
                                                className="h-10 w-10"
                                                onClick={() => verifyInstructor(instructor.id, true)}
                                                disabled={!!processingId}
                                            >
                                                {processingId === instructor.id ? (
                                                    <Loader2 className="h-4 w-4 animate-spin" />
                                                ) : (
                                                    <Check className="h-4 w-4" />
                                                )}
                                            </Button>
                                        </div>
                                    )}
                                </TableCell>
                            </TableRow>
                        ))}
                        {instructors.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                                    {t('adminInstructorsEmpty')}
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}
