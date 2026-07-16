import type { ZavodCarouselManifest, ZavodCarouselSlide } from '@open-codesign/shared';

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function stringValue(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function stringList(value: unknown): string[] {
  return Array.isArray(value) ? value.map(stringValue).filter(Boolean) : [];
}

function localAssetUrl(assetPath: string | undefined): string {
  if (!assetPath) return '';
  return assetPath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

function copyBlocks(slide: ZavodCarouselSlide): { eyebrow: string; title: string; body: string[] } {
  const copy = slide.copy;
  const eyebrow = stringValue(copy['eyebrow']) || stringValue(copy['kicker']);
  const title =
    stringValue(copy['title']) ||
    stringValue(copy['line']) ||
    stringValue(copy['big']) ||
    stringValue(copy['caption']);
  const body = [
    ...stringList(copy['body']),
    ...stringList(copy['items']),
    stringValue(copy['sub']),
    stringValue(copy['cite']),
  ].filter(Boolean);
  return { eyebrow, title, body };
}

function renderSlide(slide: ZavodCarouselSlide, index: number, total: number): string {
  const { eyebrow, title, body } = copyBlocks(slide);
  const sourcePhoto = slide.media.find((media) => media.role === 'source');
  const photoUrl = localAssetUrl(sourcePhoto?.assetPath);
  const background = photoUrl
    ? ` style="--photo: url('${photoUrl}')"`
    : ' style="--photo: linear-gradient(155deg, #2f3242, #0a0a0d)"';
  const titleMarkup = title ? `<h1 data-zavod-layer="title">${escapeHtml(title)}</h1>` : '';
  const bodyMarkup = body.length
    ? `<div class="body" data-zavod-layer="body">${body
        .map((line) => `<p>${escapeHtml(line)}</p>`)
        .join('')}</div>`
    : '';

  return `<article class="slide" data-zavod-slide="${escapeHtml(slide.id)}"${background}>
  <div class="photo" aria-hidden="true"></div>
  <div class="shade" aria-hidden="true"></div>
  <div class="safe-guide" aria-hidden="true"></div>
  <div class="content">
    <div class="meta"><span>${index + 1} / ${total}</span><span>ZAVOD</span></div>
    <div class="copy">
      ${eyebrow ? `<p class="eyebrow" data-zavod-layer="eyebrow">${escapeHtml(eyebrow)}</p>` : ''}
      ${titleMarkup}
      ${bodyMarkup}
    </div>
  </div>
</article>`;
}

/**
 * Produces exactly one polished first draft. It is intentionally
 * deterministic: slide type/copy/photo become a stable visual baseline that
 * Kristina can directly tune or hand to the upstream AI editor.
 */
export function renderInitialCarouselDraft(manifest: ZavodCarouselManifest): string {
  const slides = manifest.slides.map((slide, index) =>
    renderSlide(slide, index, manifest.slides.length),
  );
  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Zavod · ${escapeHtml(manifest.source.deckId)}</title>
  <style>
    :root { --slide-width: 1080px; --slide-height: 1920px; --accent: #ffd14a; --ink: #fbfaf7; --safe: rgba(116, 222, 255, .42); }
    * { box-sizing: border-box; }
    body { margin: 0; background: #111114; color: var(--ink); font-family: Inter, Arial, sans-serif; }
    .deck { display: flex; gap: 36px; overflow-x: auto; padding: 36px; scroll-snap-type: x mandatory; }
    .slide { position: relative; isolation: isolate; flex: 0 0 var(--slide-width); width: var(--slide-width); height: var(--slide-height); overflow: hidden; background: #16161b; scroll-snap-align: start; }
    .photo { position: absolute; inset: 0; z-index: -3; background: var(--photo) center / cover no-repeat; transform: scale(1.02); }
    .shade { position: absolute; inset: 0; z-index: -2; background: linear-gradient(180deg, rgba(4,5,8,.22) 0%, rgba(4,5,8,.12) 36%, rgba(4,5,8,.88) 100%); }
    .safe-guide { position: absolute; inset: 148px 172px 300px 112px; z-index: -1; border: 2px dashed var(--safe); opacity: .28; pointer-events: none; }
    .content { height: 100%; padding: 148px 172px 300px 112px; display: flex; flex-direction: column; justify-content: space-between; }
    .meta, .eyebrow { margin: 0; font-size: 30px; font-weight: 750; letter-spacing: .08em; text-transform: uppercase; }
    .meta { display: flex; justify-content: space-between; color: rgba(255,255,255,.78); }
    .copy { max-width: 780px; }
    .eyebrow { display: inline-block; width: fit-content; padding: 16px 22px; border-radius: 16px; background: #7757d7; color: #fff; }
    h1 { margin: 34px 0 0; font-size: 104px; line-height: .98; letter-spacing: -.06em; font-weight: 850; text-wrap: balance; }
    .body { margin-top: 46px; font-size: 44px; line-height: 1.18; font-weight: 580; }
    .body p { margin: 0 0 18px; }
    .body p::before { content: '•'; color: var(--accent); margin-right: 16px; }
    @media (max-width: 1180px) { .deck { padding: 0; gap: 0; } .slide { transform-origin: top left; } }
  </style>
</head>
<body>
  <!-- EDITMODE-BEGIN -->{"accent":"#ffd14a","safeGuide":true}<!-- EDITMODE-END -->
  <main class="deck" aria-label="TikTok carousel">${slides.join('\n')}</main>
</body>
</html>`;
}
