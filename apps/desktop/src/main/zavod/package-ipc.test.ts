import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import JSZip from 'jszip';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { initInMemoryDb } from '../snapshots-db.js';

const { handlers, showOpenDialog } = vi.hoisted(() => ({
  handlers: new Map<string, (event: unknown, raw: unknown) => unknown>(),
  showOpenDialog: vi.fn(),
}));
const roots: string[] = [];

vi.mock('../electron-runtime', () => ({
  dialog: { showOpenDialog },
  ipcMain: {
    handle: vi.fn((channel: string, handler: (event: unknown, raw: unknown) => unknown) => {
      handlers.set(channel, handler);
    }),
  },
}));

import { registerZavodPackageIpc } from './package-ipc.js';

async function tempRoot(): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), 'zavod-package-ipc-'));
  roots.push(root);
  return root;
}

async function writePackage(root: string): Promise<string> {
  const zip = new JSZip();
  zip.file(
    'manifest.json',
    JSON.stringify({
      packageVersion: 1,
      platform: 'tiktok',
      canvas: { width: 1080, height: 1920 },
      source: { projectId: 'p1', runId: 'r1', deckId: 'd1', strategyVersionId: 's1' },
      slides: [{ id: 'slide-01', copy: { type: 'cover', title: 'Hook' }, media: [] }],
      post: { caption: '', hashtags: [], pinned: '', alt: '', sound: '' },
    }),
  );
  const file = path.join(root, 'input.zavod-carousel.zip');
  await writeFile(file, await zip.generateAsync({ type: 'nodebuffer' }));
  return file;
}

describe('registerZavodPackageIpc', () => {
  beforeEach(() => {
    handlers.clear();
    vi.clearAllMocks();
  });

  afterEach(async () => {
    await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })));
  });

  it('imports a selected package into a normal Studio design workspace', async () => {
    const root = await tempRoot();
    showOpenDialog.mockResolvedValue({ canceled: false, filePaths: [await writePackage(root)] });
    registerZavodPackageIpc({
      db: initInMemoryDb(),
      getMainWindow: () => null,
      workspaceRoot: root,
    });

    const handler = handlers.get('zavod:v1:open-package');
    const result = await handler?.({}, undefined);

    expect(result).toMatchObject({ status: 'imported', design: { name: 'Zavod carousel · d1' } });
  });
});
