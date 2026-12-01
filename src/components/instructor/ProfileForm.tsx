'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
    Form,
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { Save } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import type { StudentLevel } from '@prisma/client';
import { STUDENT_LEVELS } from '@/lib/student-levels';
import { useLanguage } from '@/components/providers/LanguageProvider';

const LEVEL_KEYS: Record<StudentLevel, string> = {
    beginner: 'levelBeginner',
    intermediate: 'levelIntermediate',
    advanced: 'levelAdvanced',
};

function createProfileSchema(t: (key: string) => string) {
    return z.object({
        bio: z.string().min(10, t('profileBioMinError')),
        experienceYears: z.number().min(0, t('profileExpMinError')),
        hourlyRate: z.number().min(1, t('profileRateMinError')),
        specialties: z.string().min(1, t('profileSpecialtiesMinError')),
        levels: z.array(z.enum(['beginner', 'intermediate', 'advanced'])).min(1, t('profileLevelsMinError')),
    });
}

type ProfileFormValues = {
    bio: string;
    experienceYears: number;
    hourlyRate: number;
    specialties: string;
    levels: StudentLevel[];
};

interface ProfileFormProps {
    initialData: {
        bio: string | null;
        experienceYears: number;
        hourlyRate: number;
        specialties: string[];
        levels: StudentLevel[];
        locations: { id: string; name: string }[];
    };
    availableLocations: { id: string; name: string }[];
}

export function ProfileForm({ initialData }: ProfileFormProps) {
    const router = useRouter();
    const { t } = useLanguage();
    const [isLoading, setIsLoading] = useState(false);
    const profileSchema = useMemo(() => createProfileSchema(t), [t]);

    const form = useForm<ProfileFormValues>({
        resolver: zodResolver(profileSchema),
        defaultValues: {
            bio: initialData.bio || '',
            experienceYears: initialData.experienceYears || 0,
            hourlyRate: initialData.hourlyRate || 0,
            specialties: initialData.specialties.join(', '),
            levels: initialData.levels,
        },
    });

    async function onSubmit(values: ProfileFormValues) {
        setIsLoading(true);
        try {
            const apiValues = {
                ...values,
                specialties: values.specialties.split(',').map((s) => s.trim()).filter((s) => s !== ''),
            };

            const response = await fetch('/api/instructor/profile', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(apiValues),
            });

            if (!response.ok) {
                throw new Error(t('profileUpdateError'));
            }

            toast.success(t('profileUpdateSuccess'));
            router.refresh();
        } catch (error) {
            toast.error(t('profileUpdateError'));
            console.error(error);
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                <FormField
                    control={form.control}
                    name="bio"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>{t('profileBioLabel')}</FormLabel>
                            <FormControl>
                                <Textarea
                                    placeholder={t('profileBioPlaceholder')}
                                    className="resize-none"
                                    {...field}
                                />
                            </FormControl>
                            <FormDescription>
                                {t('profileBioDesc')}
                            </FormDescription>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <div className="grid gap-4 sm:grid-cols-2">
                    <FormField
                        control={form.control}
                        name="experienceYears"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('profileExpYearsLabel')}</FormLabel>
                                <FormControl>
                                    <Input
                                        type="number"
                                        {...field}
                                        onChange={(e) => field.onChange(e.target.value === '' ? 0 : Number(e.target.value))}
                                    />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name="hourlyRate"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('profileHourlyRateLabel')}</FormLabel>
                                <FormControl>
                                    <Input
                                        type="number"
                                        step="0.01"
                                        {...field}
                                        onChange={(e) => field.onChange(e.target.value === '' ? 0 : Number(e.target.value))}
                                    />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>

                <FormField
                    control={form.control}
                    name="specialties"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>{t('profileSpecialtiesLabel')}</FormLabel>
                            <FormControl>
                                <Input placeholder={t('profileSpecialtiesPlaceholder')} {...field} />
                            </FormControl>
                            <FormDescription>
                                {t('profileSpecialtiesDesc')}
                            </FormDescription>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <FormField
                    control={form.control}
                    name="levels"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>{t('profileLevelsLabel')}</FormLabel>
                            <div className="flex flex-wrap gap-6">
                                {STUDENT_LEVELS.map((level) => (
                                    <label key={level} className="flex items-center gap-2 text-sm">
                                        <Checkbox
                                            checked={(field.value ?? []).includes(level)}
                                            onCheckedChange={(checked) =>
                                                field.onChange(
                                                    checked
                                                        ? [...(field.value ?? []), level]
                                                        : (field.value ?? []).filter((l) => l !== level)
                                                )
                                            }
                                        />
                                        {t(LEVEL_KEYS[level])}
                                    </label>
                                ))}
                            </div>
                            <FormDescription>
                                {t('profileLevelsDesc')}
                            </FormDescription>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <Button type="submit" disabled={isLoading}>
                    <Save className="mr-2 h-4 w-4" />
                    {isLoading ? t('saving') : t('saveChanges')}
                </Button>
            </form>
        </Form>
    );
}
