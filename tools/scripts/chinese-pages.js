// The site switches language in the browser on one URL, so search engines only
// ever saw English. The build adds a Chinese copy of every indexable page under
// /zh-TW/ and links both versions with hreflang.
const fs = require("node:fs");
const path = require("node:path");

const SITE = "https://jamtrackshub.com";
const PREFIX = "zh-TW";
const PAGES = {
  "index.html": { title: "home", description: "原創吉他即興伴奏，加上和弦、音階、調性、指板練習與和弦進行圖的專注練習工具。" },
  "tracks.html": { title: "tracks", description: "依調性、氛圍與發布順序瀏覽原創吉他即興伴奏，並下載投影片專心練習。" },
  "chord-dictionary.html": { title: "chordDictionary", description: "用和弦名稱、組成音或公式搜尋吉他和弦，並依指型篩選實際可彈的按法。" },
  "chord-lab.html": { title: "chordLab", description: "輸入任何吉他和弦，例如 Gmaj7add13、D/F# 或 G7alt，立即取得推薦按法、省略根音指型與更簡單的替代和弦。" },
  "scale.html": { title: "scaleExplorer", description: "選擇根音、音階與琴格範圍，製作可列印的吉他音階圖，可標示音名或級數。" },
  "chord-progressions.html": { title: "chordProgressions", description: "依調性查看常用的大調與小調和弦進行，並附上適合吉他的和弦指型。" },
  "progression-writer.html": { title: "progressionWriter", description: "寫下自己的和弦進行、挑選吉他按法、儲存草稿，並匯出清楚好印的和弦圖。" },
  "fretboard-trainer.html": { title: "fretboardTrainer", description: "用隨機的弦與琴格題目練習標準調弦的吉他指板音名。" },
  "key-finder.html": { title: "keyFinder", description: "上傳音訊檔估算歌曲調性；雲端服務可用時，也能分析 YouTube 連結。" },
  "song-workspace.html": { title: "songWorkspace", description: "在瀏覽器裡建立、移調、簡化、儲存並演奏和弦歌詞譜，資料只留在你的裝置。" },
  "feedback.html": { title: "feedback", description: "告訴我們你的想法與建議，協助 Jam Tracks Hub 變得更好。" },
  "legal.html": { title: "legal", description: "Jam Tracks Hub 的使用條款、著作權、本機儲存、匯出、隱私與工具使用規範。" },
  "privacy-policy.html": { title: "privacy", description: "Jam Tracks Hub 的隱私與使用者內容說明，包含歌曲工作區的本機儲存與調性分析。" }
};

function cleanPath(file) {
  return file === "index.html" ? "" : file.replace(/\.html$/, "");
}

function pageUrls(file) {
  const page = cleanPath(file);
  return { en: `${SITE}/${page}`, zh: `${SITE}/${PREFIX}/${page}` };
}

function replaceOnce(html, pattern, replacement, label) {
  const matches = html.match(new RegExp(pattern.source, `${pattern.flags}g`)) || [];
  if (matches.length !== 1) throw new Error(`Chinese pages: expected one ${label}, found ${matches.length}`);
  return html.replace(pattern, replacement);
}

function addAlternates(html, file) {
  const { en, zh } = pageUrls(file);
  return replaceOnce(html, /(\n\s*)(<link\s+rel="canonical"[^>]*>)/, (_, indent, canonical) => [
    canonical,
    `<link rel="alternate" hreflang="en" href="${en}">`,
    `<link rel="alternate" hreflang="zh-TW" href="${zh}">`,
    `<link rel="alternate" hreflang="x-default" href="${en}">`
  ].map(tag => indent + tag).join(""), `canonical link in ${file}`);
}

function toChinesePage(html, file, messages) {
  const { en, zh } = pageUrls(file);
  const title = messages.titles[PAGES[file].title];
  const { description } = PAGES[file];
  const setContent = (result, attribute, value) => replaceOnce(
    result,
    new RegExp(`(<meta\\s+${attribute}\\s+content=")[^"]*(")`),
    (_, start, end) => start + value + end,
    `${attribute} in ${file}`
  );

  let result = replaceOnce(html, /<html lang="en"/, () => `<html lang="${PREFIX}" data-locale="${PREFIX}"`, `html lang in ${file}`);
  result = replaceOnce(result, /<title>[^<]*<\/title>/, () => `<title>${title}</title>`, `title in ${file}`);
  result = replaceOnce(
    result,
    new RegExp(`(<link\\s+rel="canonical"\\s+href=")${en}(")`),
    (_, start, end) => start + zh + end,
    `canonical URL in ${file}`
  );
  result = setContent(result, 'name="description"', description);
  result = setContent(result, 'property="og:title"', title);
  result = setContent(result, 'property="og:description"', description);
  result = setContent(result, 'property="og:url"', zh);
  result = setContent(result, 'property="og:locale"', "zh_TW");
  result = setContent(result, 'name="twitter:title"', title);
  result = setContent(result, 'name="twitter:description"', description);
  // One folder deeper, so page-relative assets must start from the site root.
  return result.replace(/((?:href|src)=")(?!https?:|data:|\/|#)([^"]+")/g, "$1/$2");
}

function writeChinesePages(root, dist) {
  const messages = JSON.parse(fs.readFileSync(path.join(root, "locales/zh-TW/common.json"), "utf8"));
  fs.mkdirSync(path.join(dist, PREFIX), { recursive: true });
  Object.keys(PAGES).forEach(file => {
    const html = addAlternates(fs.readFileSync(path.join(dist, file), "utf8"), file);
    fs.writeFileSync(path.join(dist, file), html);
    fs.writeFileSync(path.join(dist, PREFIX, file), toChinesePage(html, file, messages));
  });
}

module.exports = { PAGES, PREFIX, addAlternates, pageUrls, toChinesePage, writeChinesePages };
