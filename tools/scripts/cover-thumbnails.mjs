import { readFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { COVER_THUMBNAIL_WIDTHS, coverThumbnailPath } from "../../src/services/trackCovers.mjs";

// Every cover named in data/tracks.json, so a new track needs no extra step.
export function listCoverThumbnails(root) {
  const tracks = JSON.parse(readFileSync(join(root, "data/tracks.json"), "utf8"));
  return tracks.flatMap(track => COVER_THUMBNAIL_WIDTHS.map(width => ({
    source: join(root, track.coverUrl || ""),
    url: coverThumbnailPath(track.coverUrl, width),
    width
  }))).filter(thumbnail => thumbnail.url);
}

export function renderCoverThumbnail({ source, width }) {
  return sharp(source).resize({ width, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
}

export function coverThumbnails(root) {
  return {
    name: "jth:cover-thumbnails",
    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        const pathname = decodeURIComponent(String(request.url).split("?", 1)[0]);
        if (!pathname.startsWith("/assets/covers/")) return next();
        const thumbnail = listCoverThumbnails(root).find(item => item.url === pathname);
        if (!thumbnail) return next();
        try {
          const image = await renderCoverThumbnail(thumbnail);
          response.setHeader("Content-Type", "image/webp");
          response.end(image);
        } catch (error) {
          next(error);
        }
      });
    },
    async generateBundle() {
      for (const thumbnail of listCoverThumbnails(root)) {
        this.emitFile({
          type: "asset",
          fileName: thumbnail.url.slice(1),
          source: await renderCoverThumbnail(thumbnail)
        });
      }
    }
  };
}
