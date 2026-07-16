/**
 * The portable contract from Zavod web to Zavod Studio.
 *
 * This module intentionally validates only JSON-shaped manifest data. Reading a
 * ZIP and touching the filesystem remain in the desktop main process.
 */

export type ZavodCarouselAssetRole = 'source' | 'reference';

export interface ZavodCarouselMedia {
  assetPath: string;
  role: ZavodCarouselAssetRole;
}

export interface ZavodCarouselSlide {
  id: string;
  copy: Record<string, unknown>;
  media: ZavodCarouselMedia[];
}

export interface ZavodCarouselManifest {
  packageVersion: 1;
  platform: 'tiktok';
  canvas: { width: 1080; height: 1920 };
  source: {
    projectId: string;
    runId: string;
    deckId: string;
    strategyVersionId: string;
  };
  slides: ZavodCarouselSlide[];
  post: {
    caption: string;
    hashtags: string[];
    pinned: string;
    alt: string;
    sound: string;
  };
}

function invalid(reason: string): never {
  throw new Error(`invalid_zavod_package:${reason}`);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isAssetPath(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.startsWith('assets/') &&
    value.length > 'assets/'.length &&
    !value.includes('\\') &&
    !value.split('/').includes('..')
  );
}

function nonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

/**
 * Parse an untrusted manifest before any asset is copied into a Studio
 * workspace. Keep errors intentionally small and stable for caller UX/tests.
 */
export function parseZavodCarouselManifest(value: unknown): ZavodCarouselManifest {
  if (!isRecord(value)) invalid('manifest');
  if (value['packageVersion'] !== 1) invalid('package_version');
  if (value['platform'] !== 'tiktok') invalid('platform');

  const canvas = value['canvas'];
  if (!isRecord(canvas) || canvas['width'] !== 1080 || canvas['height'] !== 1920) invalid('canvas');

  const source = value['source'];
  if (
    !isRecord(source) ||
    !nonEmptyString(source['projectId']) ||
    !nonEmptyString(source['runId']) ||
    !nonEmptyString(source['deckId']) ||
    !nonEmptyString(source['strategyVersionId'])
  ) {
    invalid('source');
  }

  if (!Array.isArray(value['slides']) || value['slides'].length === 0) invalid('slides');
  const slideIds = new Set<string>();
  const slides = value['slides'].map((rawSlide) => {
    if (!isRecord(rawSlide) || !nonEmptyString(rawSlide['id']) || slideIds.has(rawSlide['id'])) {
      invalid('slide_id');
    }
    slideIds.add(rawSlide['id']);
    if (!isRecord(rawSlide['copy'])) invalid('slide_copy');
    if (!Array.isArray(rawSlide['media'])) invalid('slide_media');

    const media = rawSlide['media'].map((rawMedia) => {
      if (!isRecord(rawMedia) || !isAssetPath(rawMedia['assetPath'])) invalid('asset_path');
      if (rawMedia['role'] !== 'source' && rawMedia['role'] !== 'reference') invalid('asset_role');
      const role: ZavodCarouselAssetRole = rawMedia['role'];
      return { assetPath: rawMedia['assetPath'], role };
    });
    return { id: rawSlide['id'], copy: rawSlide['copy'], media };
  });

  const post = value['post'];
  if (
    !isRecord(post) ||
    typeof post['caption'] !== 'string' ||
    !Array.isArray(post['hashtags']) ||
    post['hashtags'].some((hashtag) => typeof hashtag !== 'string') ||
    typeof post['pinned'] !== 'string' ||
    typeof post['alt'] !== 'string' ||
    typeof post['sound'] !== 'string'
  ) {
    invalid('post');
  }

  return {
    packageVersion: 1,
    platform: 'tiktok',
    canvas: { width: 1080, height: 1920 },
    source: {
      projectId: source['projectId'],
      runId: source['runId'],
      deckId: source['deckId'],
      strategyVersionId: source['strategyVersionId'],
    },
    slides,
    post: {
      caption: post['caption'],
      hashtags: post['hashtags'],
      pinned: post['pinned'],
      alt: post['alt'],
      sound: post['sound'],
    },
  };
}
