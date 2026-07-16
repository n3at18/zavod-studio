import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import { readZavodPackage } from './package-reader.js';

async function createPackage(entries: Record<string, string | Buffer>): Promise<Buffer> {
  const zip = new JSZip();
  for (const [path, content] of Object.entries(entries)) zip.file(path, content);
  return Buffer.from(await zip.generateAsync({ type: 'nodebuffer' }));
}

const manifest = {
  packageVersion: 1,
  platform: 'tiktok',
  canvas: { width: 1080, height: 1920 },
  source: {
    projectId: 'project-1',
    runId: 'run-1',
    deckId: 'deck-1',
    strategyVersionId: 'strategy-1',
  },
  slides: [
    {
      id: 'slide-01',
      copy: { type: 'cover', title: 'A reach-first hook' },
      media: [{ assetPath: 'assets/slide-01.jpg', role: 'source' }],
    },
  ],
  post: { caption: 'Caption', hashtags: ['#yoga'], pinned: 'Save this', alt: '', sound: '' },
};

describe('readZavodPackage', () => {
  it('returns a manifest and only its referenced local assets', async () => {
    const source = Buffer.from('fake-jpeg');
    const input = await createPackage({
      'manifest.json': JSON.stringify(manifest),
      'assets/slide-01.jpg': source,
    });

    const result = await readZavodPackage(input);

    expect(result.manifest).toEqual(manifest);
    expect(result.assets.get('assets/slide-01.jpg')).toEqual(source);
  });

  it('rejects a package whose manifest references a missing asset', async () => {
    const input = await createPackage({ 'manifest.json': JSON.stringify(manifest) });

    await expect(readZavodPackage(input)).rejects.toThrow('invalid_zavod_package:missing_asset');
  });

  it('rejects files outside manifest.json and assets/', async () => {
    const input = await createPackage({
      'manifest.json': JSON.stringify(manifest),
      'assets/slide-01.jpg': 'fake-jpeg',
      'scripts/unsafe.js': 'alert(1)',
    });

    await expect(readZavodPackage(input)).rejects.toThrow('invalid_zavod_package:archive_path');
  });
});
