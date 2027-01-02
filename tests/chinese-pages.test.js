const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { PAGES, addAlternates, pageUrls, toChinesePage } = require("../tools/scripts/chinese-pages.js");

const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const messages = JSON.parse(read("locales/zh-TW/common.json"));

test("every sitemap page has a Chinese copy with its own title, description and URL", () => {
  const sitemap = read("sitemap.xml");
  assert.equal(Object.keys(PAGES).length * 2, sitemap.match(/<loc>/g).length);
  Object.keys(PAGES).forEach(file => {
    const { en, zh } = pageUrls(file);
    const english = addAlternates(read(file), file);
    const chinese = toChinesePage(english, file, messages);
    assert.ok(sitemap.includes(`<loc>${en}</loc>`) && sitemap.includes(`<loc>${zh}</loc>`), file);
    assert.match(chinese, /<html lang="zh-TW" data-locale="zh-TW">/);
    assert.ok(chinese.includes(`<title>${messages.titles[PAGES[file].title]}</title>`), file);
    assert.match(chinese.match(/<meta\s+name="description"\s+content="([^"]+)"/)[1], /\p{Script=Han}/u);
    assert.match(chinese, new RegExp(`rel="canonical"\\s+href="${zh}"`));
    assert.match(chinese, new RegExp(`property="og:url"\\s+content="${zh}"`));
    [english, chinese].forEach(html => {
      assert.ok(html.includes(`hreflang="en" href="${en}"`) && html.includes(`hreflang="zh-TW" href="${zh}"`), file);
    });
    assert.doesNotMatch(chinese, /(?:href|src)="(?!https?:|data:|\/|#)/);
  });
});

function preloadLanguage({ locale, saved, browser }) {
  const document = {
    documentElement: { dataset: locale ? { locale } : {}, lang: "" },
    createElement: () => ({}),
    head: { appendChild() {} }
  };
  const window = { location: { pathname: "/tracks" } };
  vm.runInNewContext(read("scripts/i18n-init.js"), {
    document,
    window,
    localStorage: { getItem: () => saved || null },
    navigator: { languages: [browser || "en-US"] },
    XMLHttpRequest: class { open() {} send() {} }
  });
  return window.JasperI18nPreload.language;
}

test("a Chinese URL opens in Chinese; other URLs keep the saved or browser language", () => {
  assert.equal(preloadLanguage({ locale: "zh-TW", saved: "en" }), "zh-TW");
  assert.equal(preloadLanguage({ saved: "en", browser: "zh-TW" }), "en");
  assert.equal(preloadLanguage({ saved: "zh-TW" }), "zh-TW");
  assert.equal(preloadLanguage({ browser: "zh-TW" }), "zh-TW");
  assert.equal(preloadLanguage({}), "en");
});

test("navigation and catalog files work from the Chinese folder", async () => {
  const navbar = await import(path.join(root, "src/composables/useSmartNavbar.js"));
  assert.equal(navbar.normalizePagePath("/zh-TW/"), "index");
  assert.equal(navbar.normalizePagePath("/zh-TW"), "index");
  assert.equal(navbar.normalizePagePath("/zh-TW/tracks"), "tracks");
  const { fromSiteRoot } = await import(path.join(root, "src/services/tracksData.mjs"));
  assert.equal(fromSiteRoot("slides/w19.html"), "/slides/w19.html");
  assert.equal(fromSiteRoot("https://example.com/a.zip"), "https://example.com/a.zip");
  assert.equal(fromSiteRoot(""), "#");
  const header = read("src/components/site/SiteHeader.vue");
  assert.equal(header.match(/:href="localePath\(/g).length, 4);
  assert.doesNotMatch(header, /\shref="\//);
});
