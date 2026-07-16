import { parseZavodCarouselManifest, type ZavodCarouselManifest } from '@open-codesign/shared';
import JSZip from 'jszip';

export interface OpenedZavodPackage {
  manifest: ZavodCarouselManifest;
  /** Binary, package-relative image files. Never expose source ZIP paths to the renderer. */
  assets: Map<string, Buffer>;
}

function invalid(reason: string): never {
  throw new Error(`invalid_zavod_package:${reason}`);
}

function isAllowedArchivePath(path: string): boolean {
  return path === 'manifest.json' || (path.startsWith('assets/') && !path.includes('\\'));
}

/**
 * Read a self-contained carousel package without writing it to disk. The
 * caller can create a dedicated Studio workspace only after this validation
 * succeeds, so a malformed archive never partly imports into a design.
 */
export async function readZavodPackage(input: Buffer | Uint8Array): Promise<OpenedZavodPackage> {
  const zip = await JSZip.loadAsync(input).catch(() => invalid('zip'));

  const files = Object.values(zip.files).filter((entry) => !entry.dir);
  if (files.some((entry) => !isAllowedArchivePath(entry.name))) invalid('archive_path');

  const manifestFile = zip.file('manifest.json');
  if (manifestFile === null) invalid('manifest_missing');

  let rawManifest: unknown;
  try {
    rawManifest = JSON.parse(await manifestFile.async('string')) as unknown;
  } catch {
    invalid('manifest_json');
  }
  const manifest = parseZavodCarouselManifest(rawManifest);

  const referencedAssets = new Set(
    manifest.slides.flatMap((slide) => slide.media.map((media) => media.assetPath)),
  );
  const assets = new Map<string, Buffer>();
  for (const assetPath of referencedAssets) {
    const asset = zip.file(assetPath);
    if (asset === null || asset.dir) invalid('missing_asset');
    assets.set(assetPath, Buffer.from(await asset.async('nodebuffer')));
  }

  return { manifest, assets };
}
