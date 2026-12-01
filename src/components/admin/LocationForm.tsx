'use client';

import { useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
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
import { Checkbox } from '@/components/ui/checkbox';
import type { Location } from '@prisma/client';
import { Loader2, Save, Plus } from 'lucide-react';
import { useLanguage } from '@/components/providers/LanguageProvider';

function createLocationSchema(t: (key: string) => string) {
    return z.object({
        name: z.string().min(2, t('locNameMinError')),
        address: z.string().min(5, t('locAddressMinError')),
        city: z.string().min(2, t('locCityMinError')),
        state: z.string().optional(),
        country: z.string().min(2, t('locCountryMinError')),
        latitude: z.string().refine((val) => !isNaN(parseFloat(val)), {
            message: t('locLatInvalidError'),
        }),
        longitude: z.string().refine((val) => !isNaN(parseFloat(val)), {
            message: t('locLngInvalidError'),
        }),
        description: z.string().optional(),
        imageUrl: z.string().url(t('locImageInvalidError')).optional().or(z.literal('')),
        isActive: z.boolean(),
    });
}

export type LocationFormData = z.infer<ReturnType<typeof createLocationSchema>>;

interface LocationFormProps {
    initialData?: Location | null;
    onSubmit: (data: LocationFormData) => Promise<void>;
    isLoading: boolean;
}

export function LocationForm({ initialData, onSubmit, isLoading }: LocationFormProps) {
    const { t } = useLanguage();
    const locationSchema = useMemo(() => createLocationSchema(t), [t]);

    const form = useForm<LocationFormData>({
        resolver: zodResolver(locationSchema),
        defaultValues: {
            name: initialData?.name || '',
            address: initialData?.address || '',
            city: initialData?.city || '',
            state: initialData?.state || '',
            country: initialData?.country || '',
            latitude: initialData?.latitude ? String(initialData.latitude) : '',
            longitude: initialData?.longitude ? String(initialData.longitude) : '',
            description: initialData?.description || '',
            imageUrl: initialData?.imageUrl || '',
            isActive: initialData?.isActive ?? true,
        },
    });

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                        control={form.control}
                        name="name"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('adminTableName')}</FormLabel>
                                <FormControl>
                                    <Input placeholder={t('locNamePlaceholder')} {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="city"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('adminTableCity')}</FormLabel>
                                <FormControl>
                                    <Input placeholder={t('locCityPlaceholder')} {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="state"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('locStateLabel')}</FormLabel>
                                <FormControl>
                                    <Input placeholder={t('locStatePlaceholder')} {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="country"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('adminTableCountry')}</FormLabel>
                                <FormControl>
                                    <Input placeholder={t('locCountryPlaceholder')} {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="address"
                        render={({ field }) => (
                            <FormItem className="md:col-span-2">
                                <FormLabel>{t('locAddressLabel')}</FormLabel>
                                <FormControl>
                                    <Input placeholder={t('locAddressPlaceholder')} {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="latitude"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('locLatLabel')}</FormLabel>
                                <FormControl>
                                    <Input placeholder={t('locLatPlaceholder')} {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="longitude"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('locLngLabel')}</FormLabel>
                                <FormControl>
                                    <Input placeholder={t('locLngPlaceholder')} {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="imageUrl"
                        render={({ field }) => (
                            <FormItem className="md:col-span-2">
                                <FormLabel>{t('locImageLabel')}</FormLabel>
                                <FormControl>
                                    <Input placeholder="https://..." {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="description"
                        render={({ field }) => (
                            <FormItem className="md:col-span-2">
                                <FormLabel>{t('locDescLabel')}</FormLabel>
                                <FormControl>
                                    <Textarea
                                        placeholder={t('locDescPlaceholder')}
                                        className="resize-none"
                                        {...field}
                                    />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="isActive"
                        render={({ field }) => (
                            <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4 md:col-span-2">
                                <FormControl>
                                    <Checkbox
                                        checked={field.value}
                                        onCheckedChange={field.onChange}
                                    />
                                </FormControl>
                                <div className="space-y-1 leading-none">
                                    <FormLabel>
                                        {t('statusActive')}
                                    </FormLabel>
                                    <FormDescription>
                                        {t('locActiveDesc')}
                                    </FormDescription>
                                </div>
                            </FormItem>
                        )}
                    />
                </div>
                <Button type="submit" disabled={isLoading}>
                    {isLoading ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : initialData ? (
                        <Save className="mr-2 h-4 w-4" />
                    ) : (
                        <Plus className="mr-2 h-4 w-4" />
                    )}
                    {initialData ? t('locUpdateBtn') : t('locCreateBtn')}
                </Button>
            </form>
        </Form>
    );
}
