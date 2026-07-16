import type { ZavodCarouselManifest } from '@open-codesign/shared';
import { describe, expect, it } from 'vitest';
import { renderInitialCarouselDraft } from './initial-draft.js';

const manifest: ZavodCarouselManifest = {
  packageVersion: 1,
  platform: 'tiktok',
  canvas: { width: 1080, height: 1920 },
  source: { projectId: 'project-1', runId: 'run-1', deckId: 'deck-1', strategyVersionId: 's1' },
  slides: [
    {
      id: 'slide-01',
      copy: {
        type: 'cover',
        eyebrow: 'Пилатес',
        title: 'Почему болит спина',
        sub: 'Начни с этого',
      },
      media: [{ assetPath: 'assets/cover.jpg', role: 'source' }],
    },
    {
      id: 'slide-02',
      copy: { type: 'list', title: 'Три сигнала', items: ['Сутулость', 'Зажатые плечи'] },
      media: [{ assetPath: 'assets/detail.jpg', role: 'source' }],
    },
  ],
  post: { caption: '', hashtags: [], pinned: '', alt: '', sound: '' },
};

describe('renderInitialCarouselDraft', () => {
  it('renders one safe, editable 9:16 first draft for every Zavod slide', () => {
    const html = renderInitialCarouselDraft(manifest);

    expect(html).toContain('--slide-width: 1080px');
    expect(html).toContain('--slide-height: 1920px');
    expect(html).toContain('data-zavod-slide="slide-01"');
    expect(html).toContain('data-zavod-slide="slide-02"');
    expect(html).toContain('Почему болит спина');
    expect(html).toContain('Сутулость');
    expect(html).toContain('assets/cover.jpg');
    expect(html).toContain('padding: 148px 172px 300px 112px');
  });

  it('escapes generated copy before placing it in the editable artifact', () => {
    const html = renderInitialCarouselDraft({
      ...manifest,
      slides: [
        {
          id: 'slide-unsafe-copy',
          copy: { type: 'cover', title: '<img src=x onerror=alert(1)>' },
          media: [],
        },
      ],
    });

    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(html).not.toContain('<img src=x onerror=alert(1)>');
  });
});
