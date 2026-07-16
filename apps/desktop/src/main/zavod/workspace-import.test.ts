import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import JSZip from 'jszip';
import { afterEach, describe, expect, it } from 'vitest';
import { initInMemoryDb, listSnapshots } from '../snapshots-db.js';
import { importZavodPackageToWorkspace } from './workspace-import.js';

const roots: string[] = [];

async function tempRoot(): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), 'zavod-studio-import-'));
  roots.push(root);
  return root;
}

afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })));
});

async function packageBuffer(): Promise<Buffer> {
  const zip = new JSZip();
  zip.file(
    'manifest.json',
    JSON.stringify({
      packageVersion: 1,
      platform: 'tiktok',
      canvas: { width: 1080, height: 1920 },
      source: { projectId: 'project-1', runId: 'run-1', deckId: 'deck-1', strategyVersionId: 's1' },
      slides: [
        {
          id: 'slide-01',
          copy: { type: 'cover', title: 'Первая композиция' },
          media: [{ assetPath: 'assets/slide-01.jpg', role: 'source' }],
        },
      ],
      post: { caption: '', hashtags: [], pinned: '', alt: '', sound: '' },
    }),
  );
  zip.file('assets/slide-01.jpg', Buffer.from('photo'));
  return Buffer.from(await zip.generateAsync({ type: 'nodebuffer' }));
}

describe('importZavodPackageToWorkspace', () => {
  it('creates one local editable Studio design from a verified Zavod package', async () => {
    const root = await tempRoot();
    const db = initInMemoryDb();

    const imported = await importZavodPackageToWorkspace({
      db,
      packageBuffer: await packageBuffer(),
      workspaceRoot: root,
    });

    expect(imported.design.name).toBe('Zavod carousel · deck-1');
    expect(imported.design.workspacePath).toBe(path.join(root, imported.design.id));
    await expect(
      readFile(path.join(root, imported.design.id, 'index.html'), 'utf8'),
    ).resolves.toContain('Первая композиция');
    await expect(
      readFile(path.join(root, imported.design.id, 'assets/slide-01.jpg')),
    ).resolves.toEqual(Buffer.from('photo'));
    expect(listSnapshots(db, imported.design.id)).toHaveLength(1);
    expect(listSnapshots(db, imported.design.id)[0]?.type).toBe('initial');
  });
});
