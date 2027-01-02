const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = relativePath => fs.readFileSync(path.join(root, relativePath), "utf8");
const fixture = JSON.parse(read("tests/fixtures/chord-dictionary-legacy.json"));
const sha256 = value => crypto.createHash("sha256").update(value).digest("hex");
const hashVoicings = values => sha256(values.map(value => value.frets.join(",")).join("|"));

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

test("preserves every chord tone, symbol, pitch class, and enharmonic spelling", async () => {
  const { CHORDS, chordNoteNames, chordPitchClasses, chordSymbolText } = await domain();

  fixture.toneCorpus.forEach(expected => {
    const chord = CHORDS.find(item => item.id === expected.chordId);
    assert.ok(chord, expected.chordId);
    assert.equal(chordSymbolText(expected.rootPitch, chord), expected.symbol);
    assert.deepEqual(chordPitchClasses(expected.rootPitch, chord), expected.pitchClasses);
    assert.deepEqual(chordNoteNames(expected.rootPitch, chord), expected.displayNotes);
    assert.equal(expected.bassSemantics, "root identity required; displayed chord has no slash bass");
  });
  assert.deepEqual(fixture.toneCorpus.find(item => item.root === "C#" && item.chordId === "major7").displayNotes, ["C#", "E#", "G#", "B#"]);
  assert.deepEqual(fixture.toneCorpus.find(item => item.root === "Eb" && item.chordId === "minor7").displayNotes, ["Eb", "Gb", "Bb", "Db"]);
});

test("preserves the exact bounded chord-symbol parser grammar", async () => {
  const { parseChordSymbolInput } = await domain();

  fixture.parserCases.forEach(({ input, expected }) => {
    const actual = parseChordSymbolInput(input);
    assert.deepEqual(actual ? { pitch: actual.pitch, chordId: actual.chord.id } : null, expected, input);
  });
});

test("preserves complete voicing counts, duplicate elimination, and ranking order", async () => {
  const { CHORDS, generateVoicings } = await domain();

  fixture.voicingCorpus.forEach(expected => {
    const chord = CHORDS.find(item => item.id === expected.chordId);
    const voicings = generateVoicings(expected.root === "C" ? 0 : fixture.roots.find(item => item.label === expected.root).pitch, chord);
    assert.equal(voicings.length, expected.count, `${expected.root} ${expected.chordId}`);
    assert.equal(hashVoicings(voicings), expected.orderHash, `${expected.root} ${expected.chordId}`);
    assert.deepEqual(voicings[0]?.frets || null, expected.first, `${expected.root} ${expected.chordId} first`);
    assert.deepEqual(voicings.at(-1)?.frets || null, expected.last, `${expected.root} ${expected.chordId} last`);
    assert.equal(new Set(voicings.map(item => item.frets.join(","))).size, voicings.length, `${expected.root} ${expected.chordId} duplicates`);
  });
});

test("preserves the complete position, root-string, and string-set filter matrix", async () => {
  const { CHORDS, filterVoicings, generateVoicings } = await domain();

  fixture.filterCases.forEach(expected => {
    const chord = CHORDS.find(item => item.id === expected.chordId);
    const values = filterVoicings({
      rootPitch: expected.rootPitch,
      chord,
      voicings: generateVoicings(expected.rootPitch, chord),
      position: expected.position,
      rootString: expected.rootString,
      triadSet: expected.triadSet
    });
    assert.equal(values.length, expected.count, JSON.stringify(expected));
    assert.equal(hashVoicings(values), expected.orderHash, JSON.stringify(expected));
  });
});

test("keeps semantic chord data separate from deterministic Vue diagram render data", async () => {
  const { CHORDS, buildDiagramModel, generateVoicings } = await domain();

  fixture.renderFixtures.forEach(expected => {
    const chord = CHORDS.find(item => item.id === expected.chordId);
    const voicing = generateVoicings(expected.rootPitch, chord)[0];
    assert.deepEqual(voicing.frets, expected.frets);
    assert.deepEqual(buildDiagramModel(expected.rootPitch, chord, voicing, 0), expected.model);
  });
  const cMajor = fixture.renderFixtures.find(item => item.rootPitch === 0 && item.chordId === "major").model;
  assert.equal(cMajor.baseFret, 1);
  assert.equal(cMajor.strings.length, 6);
  assert.equal(cMajor.strings.filter(string => string.fret < 0).length, 1);
  assert.equal(cMajor.strings.filter(string => string.fret === 0).length, 2);
  assert.deepEqual(cMajor.strings.filter(string => string.tone?.isRoot).map(string => string.name), ["A", "B"]);
});

test("preserves default, root, chord, filter, pagination, search, and rapid state transitions", async () => {
  const { useChordDictionary } = await import(path.join(root, "src/composables/useChordDictionary.js"));
  const state = useChordDictionary({ search: "" });

  assert.deepEqual([state.rootPitch.value, state.chordId.value, state.position.value, state.rootString.value, state.triadSet.value, state.page.value], [0, "major", "all", "all", "all", 0]);
  assert.equal(state.filteredVoicings.value.length, fixture.visibleContract.defaultShapeCount);
  assert.deepEqual(state.visibleVoicings.value[0].frets, fixture.visibleContract.defaultFirstShape);
  assert.equal(state.pageCount.value, fixture.visibleContract.defaultPageCount);
  state.nextPage();
  assert.equal(state.page.value, 1);
  state.setSearch("suspended");
  assert.equal(state.page.value, 1, "category-only search does not reset the shape page");
  assert.deepEqual(state.categories.value.flatMap(category => category.chords.map(chord => chord.id)), ["sus2", "sus4", "sevenSus4"]);
  state.setSearch("F#13b9");
  assert.deepEqual([state.rootPitch.value, state.chordId.value, state.page.value], [6, "thirteenFlat9", 0]);
  state.setPosition("3");
  state.setRootString("5");
  state.setTriadSet("top-four");
  assert.equal(state.rootString.value, "all", "unsupported root string resets exactly as legacy");
  state.selectRoot(3);
  state.selectChord("minor7");
  assert.deepEqual([state.rootPitch.value, state.chordId.value, state.position.value, state.triadSet.value, state.page.value], [3, "minor7", "3", "top-four", 0]);
  assert.equal(state.filteredVoicings.value.length, 1);
  assert.deepEqual(state.filteredVoicings.value[0].frets, [-1, -1, 4, 6, 4, 6]);
});

test("preserves root/chord query initialization and introduces no URL mutation", async () => {
  const { initialChordDictionaryState } = await domain();

  fixture.queryCases.forEach(({ search, expected }) => {
    assert.deepEqual(initialChordDictionaryState(search), expected, search);
  });
  const composable = read("src/composables/useChordDictionary.js");
  assert.doesNotMatch(composable, /history\.|pushState|replaceState|vue-router|location\.assign/);
});

test("keeps a typed or linked root spelling and picks the simpler one for root buttons", async () => {
  const { CHORDS, chordNoteNames, chordSymbolText, preferredRootName, rootButtonLabel } = await domain();
  const { useChordDictionary } = await import(path.join(root, "src/composables/useChordDictionary.js"));
  const shown = state => [
    chordSymbolText(state.rootPitch.value, state.chord.value, state.rootText.value),
    chordNoteNames(state.rootPitch.value, state.chord.value, state.rootText.value).join(" ")
  ];

  const state = useChordDictionary({ search: "?root=Db&chord=maj7" });
  assert.deepEqual(shown(state), ["Dbmaj7", "Db F Ab C"]);
  state.setSearch("C#maj7");
  assert.deepEqual(shown(state), ["C#maj7", "C# E# G# B#"]);
  state.setSearch("G#m");
  assert.deepEqual(shown(state), ["G#m", "G# B D#"]);
  state.selectRoot(1);
  assert.deepEqual(shown(state), ["C#m", "C# E G#"]);
  state.selectChord("major7");
  assert.deepEqual(shown(state), ["Dbmaj7", "Db F Ab C"]);
  state.setSearch("Gb");
  assert.deepEqual(shown(state), ["Gb", "Gb Bb Db"]);
  assert.equal(useChordDictionary({ search: "?root=D%23&chord=minor" }).rootText.value, "D#");
  assert.equal(useChordDictionary({ search: "?root=H" }).rootText.value, "C");

  const names = (pitch, ids) => ids.map(id => preferredRootName(pitch, CHORDS.find(chord => chord.id === id)));
  assert.deepEqual(names(8, ["major", "minor", "major7", "minor7"]), ["Ab", "G#", "Ab", "G#"]);
  assert.deepEqual(names(10, ["major", "minor", "dominant7"]), ["Bb", "Bb", "Bb"]);
  assert.deepEqual(names(0, ["minor"]), ["C"]);
  assert.deepEqual([0, 1, 3, 6].map(rootButtonLabel), ["C", "C#/Db", "D#/Eb", "F#/Gb"]);
});

test("links every chord to a scale that holds all its tones, or to none", async () => {
  const { CHORDS, chordPitchClasses, relatedScale, relatedToolUrls } = await domain();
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
      chordPitchClasses(pitch, chord).forEach(tone => assert.ok(notes.includes(tone), `${pitch} ${chord.id} ${url}`));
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

test("links accept the same chord spellings as the search box and report what they cannot read", async () => {
  const { readChordQuery } = await domain();
  const { useChordDictionary } = await import(path.join(root, "src/composables/useChordDictionary.js"));
  const cases = {
    "?root=C&chord=min7": [0, "minor7", null], "?root=C&chord=M7": [0, "major7", null], "?root=C&chord=minor-7": [0, "minor7", null],
    "?chord=Cm7": [0, "minor7", null], "?chord=Dbmaj7": [1, "major7", null], "?root=C&chord=sevenFlat9": [0, "sevenFlat9", null],
    "?root=C&chord=7alt": [0, "major", "C7alt"], "?chord=Cmja7": [0, "major", "Cmja7"], "?root=H&chord=7": [0, "dominant7", "H7"], "?root=F%23": [6, "major", null]
  };
  Object.entries(cases).forEach(([search, [rootPitch, chordId, unread]]) => {
    const actual = readChordQuery(search);
    assert.deepEqual([actual.rootPitch, actual.chordId, actual.unread], [rootPitch, chordId, unread], search);
  });
  assert.equal(readChordQuery("?chord=Dbmaj7").rootText, "Db");
  const state = useChordDictionary({ search: "?chord=Cmja7" });
  assert.equal(state.unreadQuery.value, "Cmja7");
  state.setSearch("Cmaj7");
  assert.equal(state.unreadQuery.value, null);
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
  assert.match(read("src/views/ChordDictionaryView.vue"), /@keydown\.enter="goToResult"/);
  assert.match(read("src/views/ChordLabView.vue"), /@submit\.prevent="showChord\(inputText\)"/);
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
  assert.match(html, /content="Search guitar chords by symbol, formula, notes, and playable voicings with shape filters\."/);
  assert.match(html, /<link rel="canonical" href="https:\/\/jamtrackshub\.com\/chord-dictionary">/);
  assert.match(html, /property="og:url" content="https:\/\/jamtrackshub\.com\/chord-dictionary"/);
  assert.match(html, /https:\/\/cloud\.umami\.is\/script\.js/);
  ["theme-init.js", "i18n-init.js", "styles/base.css", "styles/components.css", "styles/pages.css", "styles/themes.css", "styles/chord-dictionary.css", "gsap.min.js", "ScrollTrigger.min.js", "site-animations.js"].forEach(asset => {
    assert.match(html, new RegExp(asset.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), asset);
  });
  assert.match(headers, /script-src 'self' https:\/\/cloud\.umami\.is/);
  assert.match(headers, /connect-src 'self' https:\/\/cloud\.umami\.is https:\/\/gateway\.umami\.is/);
  assert.doesNotMatch([html, read("src/views/ChordDictionaryView.vue")].join("\n"), /data-umami-event|umami\.track/);
});

test("keeps Vue DOM ownership, accessibility, bilingual state, and existing geometry classes", () => {
  const view = read("src/views/ChordDictionaryView.vue");
  const diagram = read("src/components/chords/ChordDictionaryDiagram.vue");
  const english = JSON.parse(read("locales/en/common.json"));
  const traditionalChinese = JSON.parse(read("locales/zh-TW/common.json"));

  assert.deepEqual(Object.keys(english.pages.chordDictionary).sort(), Object.keys(traditionalChinese.pages.chordDictionary).sort());
  assert.match(view, /useSiteLocale/);
  assert.match(view, /id="main-content"/);
  assert.match(view, /aria-labelledby="dictionaryBrowseTitle"/);
  assert.match(view, /aria-live="polite"/);
  assert.match(view, /:aria-pressed/);
  assert.match(diagram, /class="chord-diagram"/);
  assert.match(diagram, /class="diagram-neck"/);
  assert.match(diagram, /data-tone-family/);
  assert.match(read("styles/chord-dictionary.css"), /max-width: 200px/);
  assert.match(read("styles/chord-dictionary.css"), /height: 174px/);
  [view, diagram].forEach(source => assert.doesNotMatch(source, /v-html|innerHTML|data-i18n/));
});

test("Chord Dictionary shows every label in the page language", async () => {
  const { CHORD_CATEGORIES, CHORDS, visibleChordCategories } = await domain();
  const messages = locale => JSON.parse(read(`locales/${locale}/common.json`)).pages.chordDictionary;
  const english = messages("en");
  const chinese = messages("zh-TW");
  CHORDS.forEach(chord => assert.equal(english.types[chord.id].name, chord.name));
  CHORD_CATEGORIES.forEach(category => assert.equal(english.categories[category.id].name, category.name));
  [[CHORDS, "types"], [CHORD_CATEGORIES, "categories"]].forEach(([items, group]) => {
    assert.deepEqual(Object.keys(chinese[group]), items.map(item => item.id));
    Object.entries(chinese[group]).forEach(([id, text]) => {
      assert.doesNotMatch(text.name, /[A-Za-z]/, id);
      assert.match(text.description, /[\u4e00-\u9fff]/, id);
    });
  });
  const found = visibleChordCategories("掛四", chinese.types).flatMap(category => category.chords.map(chord => chord.id));
  assert.deepEqual(found, ["sus4", "sevenSus4", "nineSus4"]);

  // Words typed straight into a template would stay English on the Chinese page.
  ["src/views/ChordDictionaryView.vue", "src/components/chords/ChordDictionaryDiagram.vue"].forEach(file => {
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
  const body = view.match(/async function transitionShapes\([^)]*\) \{([\s\S]*?)\n\}/)[1];
  assert.match(body, /^\s*update\(\);\s*await nextTick\(\);\s*dispatchShapesRendered\(\);/);
  assert.doesNotMatch(view, /Flip/);
  const animations = read("scripts/site-animations.js");
  assert.match(animations, /filter\(card => !drawnShapeCards\.has\(card\)\)/);
  const observe = animations.match(/function observeChordShapes\(\) \{([\s\S]*?)\n    \}/)[1];
  assert.doesNotMatch(observe, /MutationObserver/, "one trigger only, or the drawing plays twice");
});
