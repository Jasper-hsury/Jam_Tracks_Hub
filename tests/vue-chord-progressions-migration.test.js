const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = relativePath => fs.readFileSync(path.join(root, relativePath), "utf8");
const fixture = JSON.parse(read("tests/fixtures/chord-progressions-legacy.json"));

async function domain() {
  return import(path.join(root, "src/music/chordProgressions.mjs"));
}

test("captures the complete legacy key corpus before domain migration", async () => {
  const { KEY_DEFINITIONS } = await domain();

  assert.equal(fixture.baselineSha, "3cd24dbd5f8d522b46ef6d427a74353005d73387");
  assert.equal(KEY_DEFINITIONS.length, 12);
  assert.deepEqual(JSON.parse(JSON.stringify(KEY_DEFINITIONS)), fixture.keyDefinitions);
  assert.equal(KEY_DEFINITIONS.flatMap(definition => [definition.majorKey, definition.minorKey]).length, 24);
});

test("preserves canonical major and minor diatonic chord maps", async () => {
  const { buildDiatonicChords, findKeyDefinition, KEY_DEFINITIONS, rootPositionShape } = await domain();

  fixture.chordMaps.forEach(({ key, extension, expected }) => {
    const definition = findKeyDefinition(key);
    const mode = key.includes("minor") ? "minor" : "major";
    assert.ok(definition, key);
    assert.deepEqual(buildDiatonicChords(definition, mode, extension), expected, `${key} ${extension}`);
  });

  KEY_DEFINITIONS.forEach(definition => {
    ["major", "minor"].forEach(mode => {
      ["triads", "sevenths"].forEach(extension => {
        const map = buildDiatonicChords(definition, mode, extension);
        assert.equal(Object.keys(map).length, mode === "minor" ? 9 : 7, `${definition[`${mode}Key`]} ${extension}`);
        Object.values(map).forEach(chord => assert.ok(rootPositionShape(chord), chord));
      });
    });
  });
});

test("preserves the exact fixed progression catalog and category order", async () => {
  const { MAJOR_PROGRESSIONS, MINOR_PROGRESSIONS, progressionCategories } = await domain();

  assert.equal(MAJOR_PROGRESSIONS.length, fixture.visibleContract.majorProgressionCount);
  assert.equal(MINOR_PROGRESSIONS.length, fixture.visibleContract.minorProgressionCount);
  assert.deepEqual(JSON.parse(JSON.stringify(MAJOR_PROGRESSIONS)), fixture.majorProgressions);
  assert.deepEqual(JSON.parse(JSON.stringify(MINOR_PROGRESSIONS)), fixture.minorProgressions);
  assert.deepEqual(progressionCategories(MAJOR_PROGRESSIONS).map(group => group.progressions.length), fixture.visibleContract.majorCategoryCounts);
  assert.deepEqual(progressionCategories(MINOR_PROGRESSIONS).map(group => group.progressions.length), fixture.visibleContract.minorCategoryCounts);
  assert.deepEqual(MAJOR_PROGRESSIONS[0].numerals, ["I", "V", "vi", "IV"]);
  assert.deepEqual(MAJOR_PROGRESSIONS[4].numerals, ["I", "I", "I", "I", "IV", "IV", "I", "I", "V", "IV", "I", "V"]);
  assert.deepEqual(MINOR_PROGRESSIONS[0].numerals, ["i", "VI", "III", "VII"]);
  assert.deepEqual(MINOR_PROGRESSIONS[4].numerals, ["i", "i", "i", "i", "iv", "iv", "i", "i", "V", "iv", "i", "V"]);
});

test("keeps the supported chord grammar bounded and dictionary URLs equivalent", async () => {
  const { chordDictionaryUrl, parseChordForDictionary, rootPositionShape } = await domain();

  Object.entries(fixture.dictionaryUrls).forEach(([input, expected]) => {
    assert.equal(chordDictionaryUrl(input), expected, input);
  });
  fixture.parserRejected.forEach(input => {
    assert.equal(parseChordForDictionary(input), null, input);
    assert.equal(rootPositionShape(input), null, input);
  });
});

test("every chord shows the Chord Dictionary's first root-position shape", async () => {
  const { buildDiatonicChords, KEY_DEFINITIONS, rootPositionShape } = await domain();
  const { fretsText, generateLabVoicings, rankLabVoicings } = await import(path.join(root, "src/music/chordLab.mjs"));
  const customary = {
    C: "x32010", Dm: "xx0231", F: "133211", G: "320003", Am: "x02210", G7: "320001", Bm: "x24432", Cm: "x35543",
    Bb: "x13331", Eb: "x68886", "F#m": "244222", Bm7b5: "x20201", "F#m7b5": "2x221x"
  };
  Object.entries(customary).forEach(([chord, frets]) =>
    assert.equal(fretsText(rootPositionShape(chord).voicing.frets).replace(/ /g, ""), frets, chord));
  KEY_DEFINITIONS.forEach(definition => ["major", "minor"].forEach(mode => ["triads", "sevenths"].forEach(extension => {
    Object.values(buildDiatonicChords(definition, mode, extension)).forEach(name => {
      const { chord, voicing } = rootPositionShape(name);
      assert.equal(voicing.labels[0], "R", name);
      assert.equal(voicing.frets.join(), rankLabVoicings(generateLabVoicings(chord))[0].frets.join(), name);
    });
  })));
});

test("every fretted note of every shape fits on the diagram", async () => {
  const { buildDiatonicChords, KEY_DEFINITIONS, rootPositionShape } = await domain();
  const { diagramBaseFret, DIAGRAM_FRET_ROWS } = await import(path.join(root, "src/music/chordLab.mjs"));
  KEY_DEFINITIONS.forEach(definition => ["major", "minor"].forEach(mode => ["triads", "sevenths"].forEach(extension => {
    Object.values(buildDiatonicChords(definition, mode, extension)).forEach(name => {
      const { frets } = rootPositionShape(name).voicing;
      frets.filter(fret => fret > 0).forEach(fret => {
        const row = fret - diagramBaseFret(frets);
        assert.ok(row >= 0 && row < DIAGRAM_FRET_ROWS, `${name} ${frets}`);
      });
    });
  })));
  const card = read("src/components/chords/ChordShapeCard.vue");
  assert.match(card, /dot: fret > 0\s*\?/, "a note must never be left out");
});

test("Roman numerals keep their case", () => {
  const rules = read("styles/chord-finder.css").match(/[^{}]*\.progression-bar\b[^{}]*\{[^}]*\}/g);
  assert.ok(rules.length);
  rules.forEach(rule => assert.doesNotMatch(rule, /text-transform/));
});

test("the 12-bar blues uses dominant seventh chords in every major key", async () => {
  const { buildDiatonicChords, KEY_DEFINITIONS, MAJOR_PROGRESSIONS, MINOR_PROGRESSIONS, progressionChords } = await domain();
  const blues = list => list.find(item => item.category === "12 bar blues");
  const chords = (list, index, mode, extension) =>
    progressionChords(blues(list), buildDiatonicChords(KEY_DEFINITIONS[index], mode, extension)).join(" ");
  assert.equal(chords(MAJOR_PROGRESSIONS, 0, "major", "sevenths"), "C7 C7 C7 C7 F7 F7 C7 C7 G7 F7 C7 G7");
  assert.equal(chords(MAJOR_PROGRESSIONS, 0, "major", "triads"), "C C C C F F C C G F C G");
  assert.equal(chords(MINOR_PROGRESSIONS, 9, "minor", "sevenths"), "Am7 Am7 Am7 Am7 Dm7 Dm7 Am7 Am7 E7 Dm7 Am7 E7");
  KEY_DEFINITIONS.forEach((_, index) => assert.doesNotMatch(chords(MAJOR_PROGRESSIONS, index, "major", "sevenths"), /maj7/));
  const pop = progressionChords(MAJOR_PROGRESSIONS[0], buildDiatonicChords(KEY_DEFINITIONS[0], "major", "sevenths"));
  assert.deepEqual(pop, ["Cmaj7", "G7", "Am7", "Fmaj7"]);
});

test("the minor two chord is ii° as a triad and iiø as a seventh chord", async () => {
  const { buildDiatonicChords, KEY_DEFINITIONS, numeralText } = await domain();
  const shown = extension => {
    const chord = buildDiatonicChords(KEY_DEFINITIONS[9], "minor", extension)["iiø"];
    return `${numeralText("iiø", chord)} ${chord}`;
  };
  assert.deepEqual(["triads", "sevenths"].map(shown), ["ii° Bdim", "iiø Bm7b5"]);
  assert.equal(numeralText("iv", "Dm"), "iv");
});

test("every name of a key opens that key", async () => {
  const { buildDiatonicChords, findKeyDefinition, KEY_DEFINITIONS, keyDefinitionForMode, rootPositionShape } = await domain();
  const { pitchFromName, ROOTS } = await import(path.join(root, "src/music/chordDictionary.mjs"));
  const { useChordProgressions } = await import(path.join(root, "src/composables/useChordProgressions.js"));
  const opened = key => useChordProgressions({ search: `?key=${encodeURIComponent(key)}` }).selectedKey.value;

  assert.deepEqual(opened("F# major").notes, ["F#", "G#", "A#", "B", "C#", "D#", "E#"]);
  assert.deepEqual(opened("G# minor").notes, ["G#", "A#", "B", "C#", "D#", "E", "F#"]);
  assert.equal(opened("D# minor").key, "D# minor");
  assert.deepEqual(["C# major", "G# major", "A# minor", "Db minor"].map(key => opened(key).key), ["Db major", "Ab major", "Bb minor", "C# minor"]);
  ["H major", "F#", "C# blues"].forEach(key => assert.equal(findKeyDefinition(key), null, key));

  const tonics = [...new Set([...ROOTS, ...[..."CDEFGAB"].flatMap(letter => [letter, `${letter}#`, `${letter}b`])])];
  tonics.forEach(tonic => ["major", "minor"].forEach(mode => {
    const key = opened(`${tonic} ${mode}`);
    assert.ok(key, `${tonic} ${mode}`);
    const same = KEY_DEFINITIONS.find(item => pitchFromName(item[`${mode}Notes`][0]) === pitchFromName(tonic));
    assert.deepEqual(key.notes.map(pitchFromName), same[`${mode}Notes`].map(pitchFromName), key.key);
    assert.equal(new Set(key.notes.map(note => note[0])).size, 7, key.key);
    const definition = findKeyDefinition(`${tonic} ${mode}`);
    assert.equal(keyDefinitionForMode(definition, mode).key, key.key);
    ["triads", "sevenths"].forEach(extension => Object.values(buildDiatonicChords(definition, mode, extension))
      .forEach(chord => assert.ok(rootPositionShape(chord), `${key.key} ${chord}`)));
  }));
});

test("every progression text and key name follows the page language", async () => {
  const { MAJOR_PROGRESSIONS, MINOR_PROGRESSIONS, PROGRESSION_COPY_TRANSLATION_KEYS } = await domain();
  const [english, chinese] = ["en", "zh-TW"].map(locale => JSON.parse(read(`locales/${locale}/common.json`)));
  [...MAJOR_PROGRESSIONS, ...MINOR_PROGRESSIONS].forEach(({ style, category, description }) => [style, category, description].forEach(text => {
    const key = PROGRESSION_COPY_TRANSLATION_KEYS[text]?.split(".").at(-1);
    assert.equal(english.progression.extra[key], text);
    assert.match(chinese.progression.extra[key], /[\u4e00-\u9fff]/, text);
  }));
  ["majorKey", "minorKey"].forEach(key =>
    assert.match(chinese.pages.chordProgressions[key], /大調|小調/, key));
  const view = read("src/views/ChordProgressionsView.vue");
  const library = read("src/components/chords/ProgressionLibrary.vue");
  assert.match(view, /class="progression-key-notes"/);
  assert.doesNotMatch(view, /\} progressions`/);
  assert.match(library, /translateCopy\(progression\.description\)/);
});

test("the page opens on the key and chord type in its address, or C when there is none", async () => {
  const { useChordProgressions } = await import(path.join(root, "src/composables/useChordProgressions.js"));

  fixture.queryCases.forEach(({ query, expectedKey, expectedMode }) => {
    const state = useChordProgressions({ search: `?key=${encodeURIComponent(query)}` });
    assert.equal(state.mode.value, expectedMode, query);
    assert.equal(state.selectedKey.value.key, expectedKey || `C ${expectedMode}`, query);
  });
  const empty = useChordProgressions({ search: "" });
  assert.deepEqual([empty.selectedKey.value.key, empty.extension.value], ["C major", "triads"]);
  assert.equal(useChordProgressions({ search: "?chords=sevenths" }).extension.value, "sevenths");
  assert.equal(useChordProgressions({ search: "?chords=other" }).extension.value, "triads");
});

test("the address rebuilds the same view after every choice", async () => {
  const { useChordProgressions } = await import(path.join(root, "src/composables/useChordProgressions.js"));
  const reopen = state => useChordProgressions({ search: `?${new URLSearchParams(state.addressParams.value)}` });
  const shown = state => [state.selectedKey.value, state.mode.value, state.extension.value, state.chordMap.value];

  const state = useChordProgressions({ search: "?key=F%23+major" });
  const selected = () => state.keyButtons.value.filter(button => button.selected).map(button => button.label);
  assert.deepEqual(selected(), ["F#"], "a key opened by its other name is still one of the twelve buttons");
  state.selectKey(state.keyButtons.value[6].definition);
  assert.equal(state.selectedKey.value.key, "F# major", "pressing the selected key keeps its name");
  state.setExtension("sevenths");
  state.setMode("minor");
  assert.deepEqual(shown(reopen(state)), shown(state));
  for (let index = 0; index < 12; index += 1) {
    ["major", "minor"].forEach(mode => {
      state.selectKey(state.keyButtons.value[index].definition);
      state.setMode(mode);
      assert.equal(selected().length, 1);
      assert.deepEqual(shown(reopen(state)), shown(state));
    });
  }
  state.setExtension("triads");
  assert.deepEqual(state.addressParams.value, { key: "B minor", chords: "", style: "" });
  const view = read("src/views/ChordProgressionsView.vue");
  assert.match(view, /function changeChords\(update\) \{\s*change\(update\);/);
  assert.match(view, /function changeSongs\(update\) \{\s*playback\.stop\(\);\s*change\(update\);/);
  ["Chords(() => state.selectKey(button.definition))", "Chords(() => state.setExtension(extension))", "Songs(() => state.setMode(mode))", "Songs(() => state.setStyle(style))"]
    .forEach(call => assert.ok(view.includes(`change${call}`), call));
  assert.match(view, /history\.replaceState\(globalThis\.history\.state, "", url\)/);
  assert.doesNotMatch(read("src/composables/useChordProgressions.js"), /history\.|pushState|location\.assign/);
});

test("mounts Chord Progressions as the ninth Vue-owned Vite MPA page", () => {
  const html = read("chord-progressions.html");
  const entry = read("src/entries/chord-progressions.js");
  const config = read("vite.config.mjs");

  assert.match(config, /"chord-progressions": resolve\(root, "chord-progressions\.html"\)/);
  assert.match(config, /"\/chord-progressions", "\/chord-progressions\.html"/);
  assert.match(html, /<body data-i18n-title="titles\.chordProgressions" data-vue-page="chord-progressions">/);
  assert.match(html, /<div id="vue-chord-progressions-root"><\/div>/);
  assert.match(html, /<script type="module" src="\/src\/entries\/chord-progressions\.js"><\/script>/);
  assert.match(entry, /activePage: "chord-progressions"/);
  assert.match(entry, /mountId: "vue-chord-progressions-root"/);
  assert.doesNotMatch(html, /scripts\/(?:site|i18n|chords)\.js/);
});

test("preserves SEO, analytics, theme, locale, shared styles, and animation assets", () => {
  const html = read("chord-progressions.html");

  assert.match(html, /<title>Chord Progressions \| Jam Tracks Hub<\/title>/);
  assert.match(html, /<meta name="description" content="Explore common major and minor chord progressions by key with guitar-friendly chord shapes\.">/);
  assert.match(html, /<link rel="canonical" href="https:\/\/jamtrackshub\.com\/chord-progressions">/);
  assert.match(html, /property="og:url" content="https:\/\/jamtrackshub\.com\/chord-progressions"/);
  assert.match(html, /https:\/\/cloud\.umami\.is\/script\.js/);
  ["theme-init.js", "i18n-init.js", "styles/base.css", "styles/components.css", "styles/pages.css", "styles/themes.css", "styles/chord-finder.css", "gsap.min.js", "ScrollTrigger.min.js", "site-animations.js"].forEach(asset => {
    assert.match(html, new RegExp(asset.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), asset);
  });
});

test("keeps Vue rendering safe and owns page state without duplicate DOM mutation", () => {
  const view = read("src/views/ChordProgressionsView.vue");
  const library = read("src/components/chords/ProgressionLibrary.vue");
  const shape = read("src/components/chords/ChordShapeCard.vue");

  assert.match(view, /useSiteLocale/);
  assert.match(view, /useChordProgressions/);
  assert.match(view, /id="main-content"/);
  [view, library, shape].forEach(source => assert.doesNotMatch(source, /v-html|innerHTML|data-i18n/));
});

test("does not resurrect unreachable persistence, export, or transpose features", () => {
  const pageSources = [
    "src/views/ChordProgressionsView.vue",
    "src/composables/useChordProgressions.js",
    "src/composables/useProgressionPlayback.js",
    "src/services/progressionAudio.mjs",
    "src/music/chordProgressions.mjs",
    "src/components/chords/ProgressionLibrary.vue",
    "src/components/chords/ChordShapeCard.vue"
  ].map(read).join("\n");

  assert.doesNotMatch(pageSources, /fetch\(|XMLHttpRequest|localStorage|sessionStorage|indexedDB|jasperMusicSavedProgressions/);
  assert.doesNotMatch(pageSources, /progression-save-button|progression-export-button|transposeDownButton|transposeUpButton/);
  assert.equal(fixture.visibleContract.persistenceControls, 0);
  assert.equal(fixture.visibleContract.storageReads, 0);
});

test("one style is open at a time, and switching key, mode or chord type keeps it open", async () => {
  const { useChordProgressions } = await import(path.join(root, "src/composables/useChordProgressions.js"));
  const ids = ["pop", "basics", "blues", "jazz", "neo-soul"];
  const state = useChordProgressions({ search: "" });
  assert.deepEqual(state.categories.value.map(({ id }) => id), ids);
  assert.equal(state.style.value, "pop");
  state.setStyle("blues");
  state.setStyle("unknown");
  state.setExtension("sevenths");
  state.setMode("minor");
  state.selectKey(state.keyButtons.value[9].definition);
  assert.deepEqual(state.categories.value.map(({ id }) => id), ids);
  assert.deepEqual(state.addressParams.value, { key: "A minor", chords: "sevenths", style: "blues" });
  assert.deepEqual(state.progressions.value.map(({ style }) => style), ["Minor 12 Bar Blues"]);
  assert.equal(useChordProgressions({ search: "?style=jazz" }).style.value, "jazz");
  assert.equal(useChordProgressions({ search: "?style=metal" }).style.value, "pop");
  // A :key on the library would rebuild it on each change.
  assert.doesNotMatch(read("src/views/ChordProgressionsView.vue"), /<ProgressionLibrary\s+:key=/);
});

test("each chord is drawn once for the open style, however often its progressions use it", async () => {
  const { useChordProgressions } = await import(path.join(root, "src/composables/useChordProgressions.js"));
  const state = useChordProgressions({ search: "?key=C+major&chords=sevenths&style=blues" });
  assert.deepEqual(state.chords.value, ["C7", "F7", "G7"]);
  assert.equal(state.progressions.value[0].bars.length, 12);
  assert.deepEqual(state.progressions.value[0].bars[8], { chord: "G7", numeral: "V" });
  state.setStyle("pop");
  state.setExtension("triads");
  assert.deepEqual(state.chords.value, ["C", "G", "Am", "F"], "three pop progressions share four chords");
  state.categories.value.forEach(({ id }) => ["major", "minor"].forEach(mode => {
    state.setMode(mode);
    state.setStyle(id);
    const used = state.progressions.value.flatMap(({ bars }) => bars.map(({ chord }) => chord));
    assert.deepEqual([...state.chords.value].sort(), [...new Set(used)].sort(), `${mode} ${id}`);
  }));
  const library = read("src/components/chords/ProgressionLibrary.vue");
  assert.equal((library.match(/<ChordShapeCard/g) || []).length, 1);
  assert.match(library, /v-for="chord in chords"/);
});

test("preserves bilingual keys and uses shared language ownership", () => {
  const english = JSON.parse(read("locales/en/common.json"));
  const traditionalChinese = JSON.parse(read("locales/zh-TW/common.json"));
  const view = read("src/views/ChordProgressionsView.vue");

  assert.deepEqual(Object.keys(english.pages.chordProgressions).sort(), Object.keys(traditionalChinese.pages.chordProgressions).sort());
  assert.deepEqual(Object.keys(english.progression.extra).sort(), Object.keys(traditionalChinese.progression.extra).sort());
  assert.match(view, /useSiteLocale\(\)/);
  assert.doesNotMatch(view, /jasperMusicLanguage|addEventListener\("jasper:language-change"/);
});

test("removes the exclusively page-owned legacy runtime after zero-caller review", () => {
  const html = read("chord-progressions.html");
  const packageJson = read("package.json");

  assert.equal(fs.existsSync(path.join(root, "scripts/chords.js")), false);
  assert.doesNotMatch(html, /scripts\/chords\.js/);
  assert.doesNotMatch(packageJson, /scripts\/chords\.js/);
  assert.ok(fs.existsSync(path.join(root, "src/components/site/SiteShell.vue")));
  assert.ok(fs.existsSync(path.join(root, "src/i18n/useSiteLocale.js")));
});

test("extends deterministic Cloudflare verification without changing backend boundaries", () => {
  const verifier = read("tools/scripts/verify-cloudflare-build.js");

  assert.match(verifier, /"chord-progressions\.html"/);
  assert.match(verifier, /Chord Progressions canonical metadata differs/);
  assert.match(verifier, /Chord Progressions still loads a legacy page runtime/);
  assert.match(verifier, /compiled Vue Chord Progressions mount marker is missing/);
  assert.doesNotMatch(read("chord-progressions.html"), /site-config\.js|\/api\//);
  ["worker.js", "wrangler.jsonc", "functions/api/feedback.js", "functions/api/subscribe.js", "src/composables/useSongWorkspace.js"].forEach(file => {
    assert.ok(fs.existsSync(path.join(root, file)), file);
  });
});

test("keeps dependency and version boundaries unchanged", () => {
  const packageJson = JSON.parse(read("package.json"));

  assert.deepEqual(packageJson.dependencies, { vue: "3.5.42" });
  ["vue-router", "pinia", "vue-i18n", "@vueuse/core", "vitest", "@vue/test-utils"].forEach(name => {
    assert.equal(packageJson.dependencies?.[name], undefined);
    assert.equal(packageJson.devDependencies?.[name], undefined);
  });
});
