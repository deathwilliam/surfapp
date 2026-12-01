import { Resend } from 'resend';
import type { ReactElement } from 'react';

export const resend = new Resend(process.env.RESEND_API_KEY);

const DEFAULT_FROM_EMAIL = 'onboarding@resend.dev';
const DEFAULT_APP_URL = 'http://localhost:3000';

export function getEmailFrom(): string {
    const configured = process.env.RESEND_FROM_EMAIL?.trim();
    if (!configured) {
        return `SurfConnect <${DEFAULT_FROM_EMAIL}>`;
    }
    return configured.includes('<') ? configured : `SurfConnect <${configured}>`;
}

// NEXT_PUBLIC_APP_URL wins; on Vercel fall back to the production domain the
// platform exposes, so emails never link to localhost if the variable is unset.
function appBaseUrl(): string {
    const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
    if (configured) return configured;
    const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
    if (vercelProd) return `https://${vercelProd}`;
    return DEFAULT_APP_URL;
}

export function buildAppUrl(path: string): string {
    const base = appBaseUrl().replace(/\/+$/, '');
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    return `${base}${normalizedPath}`;
}

export interface SendEmailOptions {
    to: string | string[];
    subject: string;
    react: ReactElement;
    from?: string;
}

export async function sendEmail({ to, subject, react, from }: SendEmailOptions) {
    if (!process.env.RESEND_API_KEY) {
        return null;
    }

    return resend.emails.send({
        from: from ?? getEmailFrom(),
        to,
        subject,
        react,
    });
}
