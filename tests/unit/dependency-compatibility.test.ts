import { test, expect, vi } from 'vitest';
import { createRequire } from 'node:module';
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { createWriteStream } from 'node:fs';
import type { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:http';

const require = createRequire(import.meta.url);
type Command = (
    gyp: { package_json: object; opts: object },
    args: string[],
    callback: (error?: Error | null) => void,
) => void;
const packageBinary = require('@mapbox/node-pre-gyp/lib/package.js') as Command;
const installBinary = require('@mapbox/node-pre-gyp/lib/install.js') as Command;
const versioning = require('@mapbox/node-pre-gyp/lib/util/versioning.js') as {
    evaluate: (...args: unknown[]) => object;
};
const run = (command: Command, gyp: Parameters<Command>[0]) =>
    new Promise<void>((resolve, reject) => {
        command(gyp, [], (error) => (error ? reject(error) : resolve()));
    });

test('the tar 8 compatibility patch packages and installs local and HTTP binaries', async () => {
    const root = await mkdtemp(join(tmpdir(), 'flight-pregyp-'));
    const modulePath = join(root, 'module');
    const tarball = join(root, 'fixture.tar.gz');
    const binary = join(modulePath, 'fixture.node');
    const options = {
        module_path: modulePath,
        module_name: 'fixture',
        staged_tarball: tarball,
        hosted_tarball: `file://${tarball}`,
    };
    const gyp = { package_json: { name: 'fixture-native', version: '1.0.0' }, opts: {} };
    const evaluate = vi.spyOn(versioning, 'evaluate').mockImplementation(() => options);
    const server = createServer(async (_request, response) => {
        response.end(await readFile(tarball));
    });
    try {
        await mkdir(modulePath);
        await writeFile(binary, 'binary-fixture');
        await run(packageBinary, gyp);
        await rm(modulePath, { recursive: true });
        await run(installBinary, gyp);
        expect(await readFile(binary, 'utf8')).toBe('binary-fixture');
        await rm(modulePath, { recursive: true });
        await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
        const address = server.address();
        if (!address || typeof address === 'string') throw new Error('Test server has no port');
        options.hosted_tarball = `http://127.0.0.1:${address.port}/fixture.tar.gz`;
        await run(installBinary, gyp);
        expect(await readFile(binary, 'utf8')).toBe('binary-fixture');
        await rm(modulePath, { recursive: true });
        options.hosted_tarball = `file://${tarball}`;
        await writeFile(tarball, 'invalid archive');
        await expect(run(installBinary, gyp)).rejects.toThrow();
    } finally {
        evaluate.mockRestore();
        if (server.listening)
            await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
        await rm(root, { recursive: true, force: true });
    }
});

test('archiver can still enumerate nested files through readdir-glob 4', async () => {
    const { ZipArchive } = require('archiver') as {
        ZipArchive: new () => Transform & {
            directory: (path: string, destination: false) => void;
            finalize: () => Promise<void>;
        };
    };
    const root = await mkdtemp(join(tmpdir(), 'flight-archiver-'));
    try {
        await mkdir(join(root, 'input', 'nested'), { recursive: true });
        await writeFile(join(root, 'input', 'nested', 'fixture.txt'), 'archive-fixture');
        const archive = new ZipArchive();
        const names: string[] = [];
        archive.on('entry', (entry: { name: string }) => names.push(entry.name));
        const done = pipeline(archive, createWriteStream(join(root, 'archive.zip')));
        archive.directory(join(root, 'input'), false);
        await archive.finalize();
        await done;
        expect(names).toContain('nested/fixture.txt');
    } finally {
        await rm(root, { recursive: true, force: true });
    }
});
