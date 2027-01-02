const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const tracks = JSON.parse(read("data/tracks.json"));

test("local covers map to sized thumbnails and other covers stay as they are", async () => {
  const { coverImage } = await import(path.join(root, "src/services/trackCovers.mjs"));
  assert.deepEqual(coverImage("/slides/W19/W19.001.jpeg"), {
    src: "/assets/covers/W19/W19.001-480.webp",
    srcset: "/assets/covers/W19/W19.001-480.webp 480w, /assets/covers/W19/W19.001-960.webp 960w"
  });
  assert.deepEqual(coverImage("https://img.youtube.com/vi/x/maxresdefault.jpg"), {
    src: "https://img.youtube.com/vi/x/maxresdefault.jpg"
  });
  assert.deepEqual(coverImage(""), { src: "" });
});

test("every cover in the catalog gets thumbnails small enough for a list", async () => {
  const { listCoverThumbnails, renderCoverThumbnail } = await import(path.join(root, "tools/scripts/cover-thumbnails.mjs"));
  const thumbnails = listCoverThumbnails(root);
  const covers = tracks.filter(track => track.coverUrl);
  assert.equal(thumbnails.length, covers.length * 2);
  assert.equal(new Set(thumbnails.map(item => item.url)).size, thumbnails.length);
  const sizes = await Promise.all(thumbnails.map(async item => ({ ...item, bytes: (await renderCoverThumbnail(item)).length })));
  sizes.forEach(({ url, width, bytes }) => {
    assert.ok(bytes > 1000 && bytes < (width === 480 ? 60_000 : 160_000), `${url} is ${bytes} bytes`);
  });
});

test("Tracks and the homepage load thumbnails, never the full slide covers", () => {
  assert.match(read("src/components/tracks/TrackCard.vue"), /:src="cover\.src"\s+:srcset="cover\.srcset"/);
  assert.match(read("src/views/HomeView.vue"), /<img v-bind="coverImage\(track\.coverUrl\)"/);
  assert.match(read("vite.config.mjs"), /coverThumbnails\(root\)/);
});
