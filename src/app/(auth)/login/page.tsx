'use client';

import { useState, Suspense } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema, type LoginInput } from '@/lib/validations/auth';
import { Button } from '@/components/ui/button';
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { signIn, getSession } from 'next-auth/react';
import { useLanguage } from '@/components/providers/LanguageProvider';

function LoginForm() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { t } = useLanguage();
    const [error, setError] = useState<string>('');
    const [isLoading, setIsLoading] = useState(false);
    const registered = searchParams.get('registered');

    const form = useForm<LoginInput>({
        resolver: zodResolver(loginSchema),
        defaultValues: {
            email: '',
            password: '',
        },
    });

    const onSubmit = async (data: LoginInput) => {
        try {
            setIsLoading(true);
            setError('');

            const result = await signIn('credentials', {
                email: data.email,
                password: data.password,
                redirect: false,
            });

            if (result?.error) {
                setError(t(result.error === 'RateLimited' ? 'tooManyAttempts' : 'invalidCredentials'));
                return;
            }

            const session = await getSession();

            if (session?.user) {
                const userType = session.user.userType;
                if (userType === 'admin') {
                    router.push('/dashboard/admin');
                } else if (userType === 'instructor') {
                    router.push('/dashboard/instructor');
                } else {
                    router.push('/dashboard/student');
                }
            } else {
                router.push('/');
            }
            router.refresh();
        } catch (err) {
            setError(err instanceof Error ? err.message : t('loginError'));
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="w-full max-w-md space-y-8 rounded-2xl border border-border bg-card p-8 text-card-foreground shadow-2xl">
            <div className="text-center">
                <h1 className="font-heading text-3xl font-bold text-primary">{t('login')}</h1>
                <p className="mt-2 text-muted-foreground">
                    {t('welcomeBack')}
                </p>
            </div>

            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="mt-8 space-y-6">
                    {registered && (
                        <div className="rounded-md bg-green-500/10 p-3 text-sm text-green-600">
                            {t('accountCreatedSuccess')}
                        </div>
                    )}

                    {error && (
                        <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                            {error}
                        </div>
                    )}

                    <FormField
                        control={form.control}
                        name="email"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('emailLabel')}</FormLabel>
                                <FormControl>
                                    <Input
                                        placeholder={t('emailPlaceholder')}
                                        type="email"
                                        autoComplete="email"
                                        disabled={isLoading}
                                        {...field}
                                    />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name="password"
                        render={({ field }) => (
                            <FormItem>
                                {/* No password reset flow exists yet (task #11): the old
                                    "forgot password" link led to a 404. */}
                                <FormLabel>{t('passwordLabel')}</FormLabel>
                                <FormControl>
                                    <Input
                                        type="password"
                                        autoComplete="current-password"
                                        disabled={isLoading}
                                        {...field}
                                    />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <Button type="submit" className="w-full" disabled={isLoading}>
                        {isLoading ? t('loggingIn') : t('login')}
                    </Button>

                    <p className="text-center text-sm text-muted-foreground">
                        {t('noAccount')}{' '}
                        <Link href="/register" className="font-medium text-primary hover:underline">
                            {t('signUpLink')}
                        </Link>
                    </p>
                </form>
            </Form>
        </div>
    );
}

function LoginLoadingFallback() {
    const { t } = useLanguage();
    return <div>{t('loading')}</div>;
}

export default function LoginPage() {
    return (
        <div className="flex items-center justify-center bg-brand-hero px-4 py-12 md:py-20">
            <Suspense fallback={<LoginLoadingFallback />}>
                <LoginForm />
            </Suspense>
        </div>
    );
}
