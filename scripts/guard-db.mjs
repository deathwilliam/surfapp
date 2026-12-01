#!/usr/bin/env node
/*
 * Refuses to run destructive database scripts (seed, reset, db push,
 * migrate dev) against a non-local database.
 *
 * Why: the developer .env pointed at the PRODUCTION Neon database, so
 * `npm run db:seed` or `npm run db:reset` on a laptop wiped real data.
 * Set ALLOW_REMOTE_DB=true to run on purpose against a remote database
 * (for example a Neon dev branch). Production schema changes go through
 * `prisma migrate deploy`, which this guard does not wrap.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function readDatabaseUrl() {
    if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
    const envFile = path.join(__dirname, '..', '.env');
    if (!fs.existsSync(envFile)) return undefined;
    const line = fs
        .readFileSync(envFile, 'utf8')
        .split(/\r?\n/)
        .find((l) => /^\s*DATABASE_URL\s*=/.test(l));
    if (!line) return undefined;
    return line.replace(/^\s*DATABASE_URL\s*=\s*/, '').replace(/^["']|["']$/g, '').trim();
}

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', 'postgres', 'db', 'host.docker.internal']);

function main() {
    const url = readDatabaseUrl();
    if (!url) {
        console.error('[guard-db] DATABASE_URL is not set.');
        process.exit(1);
    }

    let host;
    try {
        host = new URL(url).hostname.replace(/^\[|\]$/g, '');
    } catch {
        console.error('[guard-db] DATABASE_URL is not a valid URL.');
        process.exit(1);
    }

    if (LOCAL_HOSTS.has(host) || process.env.ALLOW_REMOTE_DB === 'true') return;

    console.error(
        [
            '',
            `[guard-db] Refusing to run: DATABASE_URL points at a remote host (${host}).`,
            'This command can wipe or rewrite data. If that host is production, stop here.',
            'Use a local Postgres or a Neon dev branch. To run on purpose against a',
            'remote database, set ALLOW_REMOTE_DB=true for this one command.',
            '',
        ].join('\n')
    );
    process.exit(1);
}

main();
