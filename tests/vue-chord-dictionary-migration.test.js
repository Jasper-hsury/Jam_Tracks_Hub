const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = relativePath => fs.readFileSync(path.join(root, relativePath), "utf8");
const fixture = JSON.parse(read("tests/fixtures/chord-dictionary-legacy.json"));
const sha256 = value => crypto.createHash("sha256").update(value).digest("hex");

async function domain() {
  return import(path.join(root, "src/music/chordDictionary.mjs"));
}

test("freezes the complete 12-root by 33-chord legacy catalog", async () => {
  const { CHORD_CATEGORIES, CHORDS, ROOTS } = await domain();

  assert.equal(fixture.baselineSha, "b2752f9320b149ab4349826b2403c19080e11d25");
  assert.equal(ROOTS.length, fixture.rootCount);
  assert.equal(CHORDS.length, fixture.chordTypeCount);
  assert.equal(ROOTS.length * CHORDS.length, fixture.validChordCombinationCount);
  assert.deepEqual(CHORD_CATEGORIES.map(category => category.chords.length), fixture.visibleContract.categoryCounts);
  assert.deepEqual(JSON.parse(JSON.stringify(CHORD_CATEGORIES)), fixture.categories);
});

test("the chord engine gives every dictionary chord its tones and note names", async () => {
  const { parseLabChord } = await import(path.join(root, "src/music/chordLab.mjs"));
  const natural = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const pitchOf = note => [...note.slice(1)].reduce((pitch, sign) => pitch + (sign === "#" ? 1 : -1), natural[note[0]] + 12) % 12;

  fixture.toneCorpus.forEach(expected => {
    const parsed = parseLabChord(expected.symbol);
    assert.ok(parsed.ok, expected.symbol);
    const tones = parsed.chord.tones.map(tone => ({ ...tone, pitch: (expected.rootPitch + tone.semitone) % 12 }));
    tones.forEach(tone => assert.equal(pitchOf(tone.note), tone.pitch, `${expected.symbol} ${tone.note}`));
    expected.pitchClasses.forEach(pitch => {
      const tone = tones.find(item => item.pitch === pitch);
      assert.ok(tone, `${expected.symbol} misses ${pitch}`);
      // The old page wrote double accidentals as the plain note.
      if (!/##|bb/.test(tone.note.slice(1))) assert.ok(expected.displayNotes.includes(tone.note), `${expected.symbol} ${tone.note}`);
    });
    tones.filter(tone => !expected.pitchClasses.includes(tone.pitch)).forEach(tone =>
      assert.equal(tone.required, false, `${expected.symbol} adds ${tone.note}`));
  });
  const notes = symbol => parseLabChord(symbol).chord.tones.map(tone => tone.note);
  assert.deepEqual(notes("C#maj7"), ["C#", "E#", "G#", "B#"]);
  assert.deepEqual(notes("Ebm7"), ["Eb", "Gb", "Bb", "Db"]);
});

test("preserves the exact bounded chord-symbol parser grammar", async () => {
  const { parseChordSymbolInput } = await domain();

  fixture.parserCases.forEach(({ input, expected }) => {
    const actual = parseChordSymbolInput(input);
    assert.deepEqual(actual ? { pitch: actual.pitch, chordId: actual.chord.id } : null, expected, input);
  });
});

test("preserves root/chord query initialization", async () => {
  const { readChordQuery } = await domain();

  fixture.queryCases.forEach(({ search, expected }) => {
    const { rootPitch, chordId } = readChordQuery(search);
    assert.deepEqual({ rootPitch, chordId }, expected, search);
  });
});

test("picks the root spelling with the fewest accidentals", async () => {
  const { CHORDS, preferredRootName, rootButtonLabel } = await domain();
  const names = (pitch, ids) => ids.map(id => preferredRootName(pitch, CHORDS.find(chord => chord.id === id)));
  assert.deepEqual(names(8, ["major", "minor", "major7", "minor7"]), ["Ab", "G#", "Ab", "G#"]);
  assert.deepEqual(names(10, ["major", "minor", "dominant7"]), ["Bb", "Bb", "Bb"]);
  assert.deepEqual(names(0, ["minor"]), ["C"]);
  assert.deepEqual([0, 1, 3, 6].map(rootButtonLabel), ["C", "C#/Db", "D#/Eb", "F#/Gb"]);
});

test("links every chord to a scale that holds all its tones, or to none", async () => {
  const { CHORDS, relatedScale, relatedToolUrls } = await domain();
  const { parseScaleQuery, scalePitchClasses } = await import(path.join(root, "src/music/scaleExplorer.mjs"));
  const without = [];
  CHORDS.forEach(chord => {
    for (let pitch = 0; pitch < 12; pitch += 1) {
      const url = relatedToolUrls(pitch, chord).scale;
      if (!url) {
        if (!pitch) without.push(chord.suffix);
        continue;
      }
      const opened = parseScaleQuery(url.slice(url.indexOf("?")));
      const notes = scalePitchClasses(opened.rootPitch, opened.scaleId);
      chord.intervals.forEach(interval => assert.ok(notes.includes((pitch + interval) % 12), `${pitch} ${chord.id} ${url}`));
    }
  });
  assert.deepEqual(without, ["7b5", "7#9", "13b9"]);
  const named = id => {
    const scale = relatedScale(0, CHORDS.find(chord => chord.id === id));
    return `${scale.rootName} ${scale.scaleId}`;
  };
  assert.deepEqual(["ninth", "minor6", "halfDiminished7", "sevenFlat9", "augmented"].map(named),
    ["C mixolydian", "C dorian", "C# major", "F harmonic-minor", "A harmonic-minor"]);
  assert.match(relatedToolUrls(0, CHORDS.find(chord => chord.id === "minorMajor7")).progressions, /C%20minor/);
});

test("a search goes to its result, but only when the result is out of view", async () => {
  const { scrollToResult } = await import(path.join(root, "src/utils/scrollToResult.js"));
  const previous = globalThis.window;
  const calls = [];
  const at = top => ({ getBoundingClientRect: () => ({ top }), scrollIntoView: options => calls.push(options.behavior) });
  try {
    globalThis.window = { innerHeight: 800, matchMedia: () => ({ matches: false }) };
    [100, 479].forEach(top => scrollToResult(at(top)));
    scrollToResult(null);
    assert.deepEqual(calls, []);
    [2400, -50].forEach(top => scrollToResult(at(top)));
    globalThis.window.matchMedia = () => ({ matches: true });
    scrollToResult(at(2400));
    assert.deepEqual(calls, ["smooth", "smooth", "auto"]);
  } finally {
    globalThis.window = previous;
  }
  assert.match(read("src/views/ChordDictionaryView.vue"), /@submit\.prevent="goToChord\(state\.inputText\.value\)"/);
});

test("preserves chord playback pitches, timing, and cleanup, and lets a new chord replace the last", async () => {
  const { createChordDictionaryAudioPlayer } = await import(path.join(root, "src/services/chordDictionaryAudio.mjs"));
  const events = [];
  const timers = [];
  const oscillators = [];
  const context = {
    currentTime: 2,
    destination: {},
    state: "suspended",
    async resume() { events.push(["resume"]); this.state = "running"; },
    createOscillator() {
      const oscillator = {
        connect() {},
        frequency: { setValueAtTime(value, time) { events.push(["frequency", value, time]); } },
        start(time) { events.push(["start", time]); },
        stop(time) { events.push(["stop", time]); },
        type: "",
        onended: null
      };
      oscillators.push(oscillator);
      return oscillator;
    },
    createGain() {
      return {
        connect() {},
        gain: {
          setValueAtTime(value, time) { events.push(["gain", value, time]); },
          exponentialRampToValueAtTime(value, time) { events.push(["ramp", value, time]); }
        }
      };
    }
  };
  const player = createChordDictionaryAudioPlayer({
    createContext: () => context,
    setTimeoutFn: (callback, delay) => { timers.push({ callback, delay }); return timers.length; },
    clearTimeoutFn: timer => events.push(["clear", timer])
  });
  const states = [];
  const frets = [-1, 3, 2, 0, 1, 0];
  const tuning = [40, 45, 50, 55, 59, 64];

  assert.equal(await player.play({ frets, tuningMidi: tuning, onStateChange: value => states.push(value) }), true);
  assert.deepEqual(events.filter(event => event[0] === "start").map(event => event[1]), [2.075, 2.11, 2.145, 2.18, 2.215]);
  assert.equal(events.filter(event => event[0] === "frequency").length, 5);
  assert.equal(timers[0].delay, fixture.visibleContract.audioDurationMs);
  timers[0].callback();
  assert.deepEqual(states, [true, false]);

  const first = [];
  const second = [];
  await player.play({ frets, tuningMidi: tuning, onStateChange: value => first.push(value) });
  const soundingFrom = oscillators.length - 5;
  events.length = 0;
  context.currentTime = 2.5;
  assert.equal(await player.play({ frets: [8, 10, 10, 9, 8, 8], tuningMidi: tuning, onStateChange: value => second.push(value) }), true);
  assert.deepEqual([first, second], [[true, false], [true]], "the first button turns off as the second turns on");
  assert.deepEqual(events.filter(event => event[0] === "stop").slice(0, 5).map(event => event[1]), Array(5).fill(2.54), "the first chord fades out at once");
  assert.ok(events.some(event => event[0] === "clear"));
  assert.equal(oscillators.length - soundingFrom, 11);
  timers.at(-1).callback();

  context.state = "suspended";
  const clicks = await Promise.all([1, 2].map(() => player.play({ frets, tuningMidi: tuning })));
  assert.deepEqual(clicks, [false, true], "only the last of two quick clicks plays while audio starts");
  timers.at(-1).callback();

  await player.play({ frets, tuningMidi: tuning, onStateChange: value => states.push(value) });
  player.dispose(value => states.push(value));
  assert.equal(player.isPlaying, false);
  assert.ok(events.some(event => event[0] === "clear"));
  assert.ok(oscillators.length >= 10);
});

test("mounts Chord Dictionary as the eleventh Vue-owned Vite MPA page", () => {
  const html = read("chord-dictionary.html");
  const entry = read("src/entries/chord-dictionary.js");
  const config = read("vite.config.mjs");

  assert.match(config, /"chord-dictionary": resolve\(root, "chord-dictionary\.html"\)/);
  assert.match(config, /"\/chord-dictionary", "\/chord-dictionary\.html"/);
  assert.match(html, /<body data-i18n-title="titles\.chordDictionary" data-vue-page="chord-dictionary">/);
  assert.match(html, /<div id="vue-chord-dictionary-root"><\/div>/);
  assert.match(html, /<script type="module" src="\/src\/entries\/chord-dictionary\.js"><\/script>/);
  assert.doesNotMatch(html, /<nav class="navbar"|<main class="tracks-page"|<footer class="footer"/);
  assert.doesNotMatch(html, /scripts\/(?:site|i18n|chord-dictionary)\.js/);
  assert.match(entry, /activePage: "chord-dictionary"/);
  assert.match(entry, /showBackToTop: true/);
});

test("preserves SEO, analytics, CSP, shared CSS, and animation assets", () => {
  const html = read("chord-dictionary.html");
  const headers = read("_headers");

  assert.match(html, /<title>Chord Dictionary \| Jam Tracks Hub<\/title>/);
  assert.match(html, /content="Type or pick any guitar chord, from Cmaj7 to D\/F# and G7alt, and see its notes, best shapes, inversions and simpler options\."/);
  assert.match(html, /<link rel="canonical" href="https:\/\/jamtrackshub\.com\/chord-dictionary">/);
  assert.match(html, /property="og:url" content="https:\/\/jamtrackshub\.com\/chord-dictionary"/);
  assert.match(html, /https:\/\/cloud\.umami\.is\/script\.js/);
  ["theme-init.js", "i18n-init.js", "styles/base.css", "styles/components.css", "styles/pages.css", "styles/themes.css", "styles/chord-dictionary.css", "styles/chord-finder.css", "gsap.min.js", "ScrollTrigger.min.js", "site-animations.js"].forEach(asset => {
    assert.match(html, new RegExp(asset.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), asset);
  });
  assert.match(headers, /script-src 'self' https:\/\/cloud\.umami\.is/);
  assert.match(headers, /connect-src 'self' https:\/\/cloud\.umami\.is https:\/\/gateway\.umami\.is/);
  assert.doesNotMatch([html, read("src/views/ChordDictionaryView.vue")].join("\n"), /data-umami-event|umami\.track/);
});

test("keeps Vue DOM ownership, accessibility, bilingual state, and existing geometry classes", () => {
  const view = read("src/views/ChordDictionaryView.vue");
  const diagram = read("src/components/chords/ChordVoicingCard.vue");
  const english = JSON.parse(read("locales/en/common.json"));
  const traditionalChinese = JSON.parse(read("locales/zh-TW/common.json"));

  assert.deepEqual(Object.keys(english.pages.chordDictionary).sort(), Object.keys(traditionalChinese.pages.chordDictionary).sort());
  assert.match(view, /useSiteLocale/);
  assert.match(view, /id="main-content"/);
  assert.match(view, /<label for="chordSearch">/);
  assert.match(view, /role="status"/);
  assert.match(view, /:aria-pressed/);
  assert.match(diagram, /class="chord-diagram"/);
  assert.match(diagram, /class="diagram-neck"/);
  assert.match(diagram, /data-tone-family/);
  assert.match(read("styles/chord-dictionary.css"), /max-width: 200px/);
  assert.match(read("styles/chord-dictionary.css"), /height: 174px/);
  [view, diagram].forEach(source => assert.doesNotMatch(source, /v-html|innerHTML|data-i18n/));
});

test("Chord Dictionary shows every label in the page language", async () => {
  const { CHORDS } = await domain();
  const messages = locale => JSON.parse(read(`locales/${locale}/common.json`)).pages.chordDictionary;
  const english = messages("en");
  const chinese = messages("zh-TW");
  CHORDS.forEach(chord => assert.equal(english.types[chord.id].name, chord.name));
  ["types", "categories"].forEach(group => {
    assert.deepEqual(Object.keys(chinese[group]), Object.keys(english[group]));
    Object.entries(chinese[group]).forEach(([id, text]) => {
      assert.doesNotMatch(text.name, /[A-Za-z]/, id);
      if (group === "types") assert.match(text.description, /[\u4e00-\u9fff]/, id);
    });
  });

  // Words typed straight into a template would stay English on the Chinese page.
  ["src/views/ChordDictionaryView.vue", "src/components/chords/ChordVoicingCard.vue"].forEach(file => {
    const template = read(file).match(/<template>([\s\S]*)<\/template>/)[1];
    const text = template.replace(/\{\{[\s\S]*?\}\}/g, "").replace(/<(?:"[^"]*"|[^">])*>/g, " ").replace(/&#\d+;/g, " ");
    assert.doesNotMatch(text, /[A-Za-z]{2,}/, file);
    assert.doesNotMatch(template, /[^:]aria-label="/, file);
    [...template.matchAll(/messages\.(\w+)/g)].forEach(([, key]) => assert.ok(key in english && key in chinese, `${file} ${key}`));
  });
});

test("removes only the zero-caller page-owned runtime and preserves every shared consumer", () => {
  const html = read("chord-dictionary.html");
  const packageJson = read("package.json");

  assert.equal(fs.existsSync(path.join(root, "scripts/chord-dictionary.js")), false);
  assert.doesNotMatch(html, /scripts\/chord-dictionary\.js/);
  assert.doesNotMatch(packageJson, /scripts\/chord-dictionary\.js/);
  Object.entries(fixture.sharedSourceHashes).filter(([file]) => !["scripts/progression-writer.js", "scripts/key-finder.js", "scripts/song-workspace.js"].includes(file)).forEach(([file, expected]) => {
    assert.equal(sha256(read(file)), expected, file);
  });
  assert.equal(fs.existsSync(path.join(root, "scripts/progression-writer.js")), false);
  assert.equal(fs.existsSync(path.join(root, "scripts/song-workspace.js")), false);
  assert.match(read("progression-writer.html"), /scripts\/chord-shapes\.js/);
  assert.match(read("song-workspace.html"), /scripts\/chord-shapes\.js/);
  assert.match(read("src/music/chordProgressions.mjs"), /chord-dictionary\.html\?root=/);
  assert.match(read("src/music/scaleExplorer.mjs"), /chord-dictionary\.html\?root=/);
  assert.match(read("src/music/keyFinder.mjs"), /chord-dictionary\.html\?root=/);
});

test("extends deterministic Cloudflare ownership without changing backend or version boundaries", () => {
  const verifier = read("tools/scripts/verify-cloudflare-build.js");
  const packageJson = JSON.parse(read("package.json"));

  assert.match(verifier, /"chord-dictionary\.html"/);
  assert.match(verifier, /Chord Dictionary canonical metadata differs/);
  assert.match(verifier, /Chord Dictionary still loads a legacy page runtime/);
  assert.match(verifier, /compiled Vue Chord Dictionary mount marker is missing/);
  assert.deepEqual(packageJson.dependencies, { vue: "3.5.42" });
  ["vue-router", "pinia", "vue-i18n", "@vueuse/core", "vitest", "@vue/test-utils"].forEach(name => {
    assert.equal(packageJson.dependencies?.[name], undefined);
    assert.equal(packageJson.devDependencies?.[name], undefined);
  });
});

test("a chord change draws each new shape once, before it can show finished", () => {
  const view = read("src/views/ChordDictionaryView.vue");
  assert.match(view, /watch\(state\.shapes, dispatchShapesRendered, \{ flush: "post" \}\)/);
  assert.doesNotMatch(view, /Flip/);
  const animations = read("scripts/site-animations.js");
  assert.match(animations, /filter\(card => !drawnShapeCards\.has\(card\)\)/);
  const observe = animations.match(/function observeChordShapes\(\) \{([\s\S]*?)\n    \}/)[1];
  assert.doesNotMatch(observe, /MutationObserver/, "one trigger only, or the drawing plays twice");
});

test("the open category stays in view when the row scrolls sideways", () => {
  const view = read("src/views/ChordDictionaryView.vue");
  assert.match(view, /watch\(state\.category, showOpenCategory, \{ flush: "post" \}\)/);
  assert.match(view, /nextTick\(showOpenCategory\);/);
  assert.match(view, /document\.fonts\?\.ready\.then\(showOpenCategory\)/);
  assert.match(view, /<div ref="categoryRow" class="chord-finder-categories"/);
});
