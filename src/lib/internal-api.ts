import { headers } from 'next/headers';

// Server components that call this app's own API routes must forward the
// session cookie (the routes check auth()) and use the URL of the current
// request: NEXT_PUBLIC_APP_URL / localhost may not point at this deployment.
export async function fetchInternalApi(path: string): Promise<Response> {
    const h = await headers();
    const host = h.get('x-forwarded-host') ?? h.get('host');
    const proto = h.get('x-forwarded-proto') ?? 'http';

    return fetch(`${proto}://${host}${path}`, {
        cache: 'no-store',
        headers: { cookie: h.get('cookie') ?? '' },
    });
}
