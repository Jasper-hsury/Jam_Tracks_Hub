const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const header = read("src/components/site/SiteHeader.vue");
const v4 = read("styles/v4.css");

const navSource = header.match(/const navItems = \[([\s\S]*?)\n\];/)[1];
const navItems = vm.runInNewContext(`[${navSource}]`);
const groupPages = key => Array.from(navItems.find(item => item.key === key).items, item => item.page);

test("the header has six entries, with chord pages and tools in two menus", () => {
  assert.deepEqual(Array.from(navItems, item => item.key), [
    "nav.home", "nav.tracks", "nav.songWorkspace", "nav.chords", "nav.tools", "nav.about"
  ]);
  assert.deepEqual(groupPages("nav.chords"), ["chord-dictionary", "chord-lab", "chord-progressions"]);
  assert.deepEqual(groupPages("nav.tools"), ["scale", "fretboard-trainer", "key-finder"]);
  ["en", "zh-TW"].forEach(locale => {
    const { nav } = JSON.parse(read(`locales/${locale}/common.json`));
    navItems.flatMap(item => [item, ...(item.items || [])]).forEach(item => assert.ok(nav[item.key.slice(4)], `${locale} ${item.key}`));
  });
});

test("menus show on desktop and headed sections in the drawer, never both", () => {
  const drawer = v4.slice(v4.indexOf("@media (max-width: 1180px) {\n    html[data-theme] .navbar .nav-links"));
  assert.match(v4, /\n\}\n\nhtml\[data-theme\] \.navbar \.nav-drawer-group \{\s*display: none;|\*\/\nhtml\[data-theme\] \.navbar \.nav-drawer-group \{\s*display: none;/);
  assert.match(drawer, /^[^@]*@media[^@]*\.nav-compact-tools \{\s*display: none;[^@]*\.nav-drawer-group \{\s*display: grid;/);
  assert.doesNotMatch(v4, /nav-item-in-tools/);
});

test("no stylesheet hides header links by their position", () => {
  ["styles/pages.css", "styles/components.css", "styles/base.css", "styles/themes.css", "styles/v4.css"].forEach(file => {
    const css = fs.readFileSync(path.join(root, file), "utf8");
    const hidden = [...css.matchAll(/([^{}]*nav-links\s*>\s*li:nth-child[^{}]*)\{([^}]*)\}/g)]
      .filter(([, , body]) => /display:\s*none/.test(body));
    assert.deepEqual(hidden.map(([, selector]) => selector.trim()), [], file);
  });
});
