'use client';

import { useEffect, useRef } from 'react';

const FOCUS_DEDUPE_MS = 1000;

/**
 * Runs a polling callback on a fixed interval while the document is visible.
 * Pauses automatically when `document.visibilityState === 'hidden'`,
 * refetches on tab visibility restore or window focus (deduped),
 * and clears intervals and listeners on unmount.
 */
export function useVisibilityPolling(
    callback: () => void | Promise<void>,
    intervalMs: number,
    enabled = true,
    resetKey?: unknown
) {
    const callbackRef = useRef(callback);
    useEffect(() => {
        callbackRef.current = callback;
    }, [callback]);

    useEffect(() => {
        if (!enabled) return;

        let intervalId: ReturnType<typeof setInterval> | null = null;
        let lastRunAt = 0;

        const run = () => {
            const now = Date.now();
            if (now - lastRunAt < FOCUS_DEDUPE_MS) return;
            lastRunAt = now;
            void callbackRef.current();
        };

        const stopPolling = () => {
            if (intervalId !== null) {
                clearInterval(intervalId);
                intervalId = null;
            }
        };

        const startPolling = () => {
            if (intervalId !== null) return;
            intervalId = setInterval(() => {
                if (document.visibilityState === 'visible') {
                    lastRunAt = Date.now();
                    void callbackRef.current();
                }
            }, intervalMs);
        };

        const handleVisibilityChange = () => {
            if (document.visibilityState === 'hidden') {
                stopPolling();
            } else {
                run();
                startPolling();
            }
        };

        const handleFocus = () => {
            if (document.visibilityState === 'visible') {
                run();
                startPolling();
            }
        };

        if (document.visibilityState !== 'hidden') {
            run();
            startPolling();
        }

        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('focus', handleFocus);

        return () => {
            stopPolling();
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('focus', handleFocus);
        };
    }, [intervalMs, enabled, resetKey]);
}
