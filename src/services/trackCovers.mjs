// Track covers are 1920x1080 slide exports of 1-2 MB each. Lists show them at
// 210-430px, so they load WebP thumbnails that Vite renders from the same file
// (tools/scripts/cover-thumbnails.mjs). The slide pages keep the originals.
export const COVER_THUMBNAIL_WIDTHS = Object.freeze([480, 960]);

const LOCAL_COVER = /^\/slides\/(.+)\.(?:jpe?g|png)$/i;

export function coverThumbnailPath(coverUrl, width) {
  const match = String(coverUrl || "").match(LOCAL_COVER);
  return match ? `/assets/covers/${match[1]}-${width}.webp` : "";
}

export function coverImage(coverUrl) {
  const src = String(coverUrl || "");
  if (!LOCAL_COVER.test(src)) return { src };
  return {
    src: coverThumbnailPath(src, COVER_THUMBNAIL_WIDTHS[0]),
    srcset: COVER_THUMBNAIL_WIDTHS
      .map(width => `${coverThumbnailPath(src, width)} ${width}w`)
      .join(", ")
  };
}
