const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");

test("the copyright year follows the calendar in the footer and every exported image", async () => {
  const { withCurrentYear } = await import(path.join(root, "src/services/copyrightYear.mjs"));
  for (const locale of ["en", "zh-TW"]) {
    const { rights } = JSON.parse(read(`locales/${locale}/common.json`)).footer;
    assert.match(withCurrentYear(rights, new Date(2031, 5, 1)), /^© 2031 Jam Tracks Hub/);
  }
  assert.match(read("src/components/site/SiteFooter.vue"), /withCurrentYear\(/);
  for (const file of ["scaleExport", "progressionWriterExport", "chordShapesExport"]) {
    assert.match(read(`src/services/${file}.mjs`), /withCurrentYear\(text\.rights\)/);
  }
  const sources = ["src", "locales"].flatMap(directory => fs.readdirSync(path.join(root, directory), { recursive: true })
    .map(file => path.join(directory, file)))
    .filter(file => /\.(?:vue|mjs|js|json)$/.test(file));
  assert.deepEqual(sources.filter(file => /© 20\d\d/.test(read(file))), []);
});
