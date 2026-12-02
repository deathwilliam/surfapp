'use client';

import { LocationForm, LocationFormData } from '@/components/admin/LocationForm';
import { createLocation } from '../actions';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useLanguage } from '@/components/providers/LanguageProvider';

export default function NewLocationPage() {
    const { t } = useLanguage();
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (data: LocationFormData) => {
        try {
            setIsLoading(true);
            await createLocation(data);
            toast.success(t('adminLocationCreated'));
        } catch (error) {
            console.error(error);
            toast.error(t('adminLocationCreateError'));
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="space-y-6 p-6 max-w-4xl mx-auto">
            <div className="flex items-center gap-4">
                <Link href="/dashboard/admin/locations">
                    <Button variant="ghost" size="icon" className="h-10 w-10" aria-label={t('adminBackToLocationsAria')}>
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                </Link>
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">{t('adminNewLocation')}</h1>
                    <p className="text-muted-foreground">
                        {t('adminNewLocationSubtitle')}
                    </p>
                </div>
            </div>

            <div className="border rounded-lg p-6 bg-card">
                <LocationForm onSubmit={handleSubmit} isLoading={isLoading} />
            </div>
        </div>
    );
}
