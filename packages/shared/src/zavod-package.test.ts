import { describe, expect, it } from 'vitest';
import { parseZavodCarouselManifest } from './zavod-package.js';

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

describe('parseZavodCarouselManifest', () => {
  it('accepts a versioned TikTok carousel brief with local assets', () => {
    expect(parseZavodCarouselManifest(manifest)).toEqual(manifest);
  });

  it('rejects an asset path outside the package assets directory', () => {
    expect(() =>
      parseZavodCarouselManifest({
        ...manifest,
        slides: [
          {
            ...manifest.slides[0],
            media: [{ assetPath: '../private.jpg', role: 'source' }],
          },
        ],
      }),
    ).toThrow('invalid_zavod_package:asset_path');
  });

  it('rejects duplicate slide IDs before a document can be created', () => {
    expect(() =>
      parseZavodCarouselManifest({ ...manifest, slides: [manifest.slides[0], manifest.slides[0]] }),
    ).toThrow('invalid_zavod_package:slide_id');
  });
});
