// @vitest-environment node
import { expect, it } from 'vitest';
import { mkdtempSync, writeFileSync, unlinkSync, rmdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const fakeRemote = 'postgresql://fake:fake@remote.invalid/no_database';

it.each([false, true])('loads dotenv while preserving shell precedence (shell set: %s)', (shellSet) => {
    const directory = mkdtempSync(path.join(tmpdir(), 'surf-prisma-cleanup-'));
    const fixture = path.join(directory, 'environment');
    writeFileSync(fixture, `DATABASE_URL=${fakeRemote}\n`);
    try {
        const env: NodeJS.ProcessEnv = { ...process.env, DOTENV_CONFIG_PATH: fixture };
        delete env.DATABASE_URL;
        if (shellSet) env.DATABASE_URL = 'postgresql://surf_test:surf_test@127.0.0.1:15433/surf_test';
        const result = spawnSync(process.execPath, [
            '--import', 'tsx', '--input-type=module', '-e',
            `await import(${JSON.stringify(pathToFileURL(path.join(root, 'prisma.config.ts')).href)}); console.log(process.env.DATABASE_URL);`,
        ], { cwd: root, env, encoding: 'utf8', timeout: 20000 });
        expect(result.status, result.stderr).toBe(0);
        expect(result.stdout.trim()).toBe(shellSet ? env.DATABASE_URL : fakeRemote);
    } finally {
        unlinkSync(fixture);
        rmdirSync(directory);
    }
}, 30000);

it.each(['db:seed', 'db:reset', 'db:push', 'db:migrate'])('blocks %s against a fake remote database', (script) => {
    const result = spawnSync(process.platform === 'win32' ? 'cmd.exe' : 'npm',
        process.platform === 'win32' ? ['/d', '/s', '/c', `npm run ${script}`] : ['run', script], {
            cwd: root,
            env: { ...process.env, DATABASE_URL: fakeRemote, ALLOW_REMOTE_DB: '' },
            encoding: 'utf8', timeout: 20000,
        });
    expect(result.status, result.stderr).toBe(1);
    expect(result.stdout + result.stderr).toContain('[guard-db] Refusing to run:');
    expect(result.stdout + result.stderr).toContain('remote.invalid');
}, 30000);
