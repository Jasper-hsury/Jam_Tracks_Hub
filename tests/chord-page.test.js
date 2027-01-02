const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const page = () => import(path.join(root, "src/music/chordPage.mjs"));
const open = async (search = "") => (await import(path.join(root, "src/composables/useChordDictionary.js"))).useChordDictionary({ search });
const symbols = state => [state.inputText.value, state.chord.value.symbol, state.type.value?.id, state.category.value];

test("one chord drives the input, the buttons and the shapes", async () => {
  const state = await open();
  assert.deepEqual(symbols(state), ["Cmaj7", "Cmaj7", "major7", "seventh"]);
  assert.deepEqual(state.typeButtons.value.filter(item => item.selected).map(item => item.symbol), ["Cmaj7"]);
  assert.equal(state.shapes.value.length, 5);

  state.show(" g7alt ");
  assert.deepEqual(symbols(state), ["G7alt", "G7alt", "altered7", "more"]);
  state.show("C minor 7");
  assert.equal(state.type.value.id, "minor7");
  state.show("Dsus4add13");
  assert.deepEqual([state.type.value, state.category.value], [null, "seventh"], "a typed combination keeps the open category");
  assert.ok(state.shapes.value.length);
  state.selectRoot(7);
  assert.equal(state.chord.value.symbol, "Gsus4add13", "a new root keeps the typed quality");
});

test("every type button opens the chord it names, on every root", async () => {
  const { CHORD_TYPES, readChord, symbolForType, symbolOnRoot, TYPE_CATEGORIES, typeOfChord } = await page();
  const { CHORDS, preferredRootName } = await import(path.join(root, "src/music/chordDictionary.mjs"));
  const english = JSON.parse(read("locales/en/common.json")).pages.chordDictionary;
  assert.deepEqual(Object.keys(english.types), CHORD_TYPES.map(type => type.id));
  assert.deepEqual(Object.keys(english.categories), TYPE_CATEGORIES);
  CHORD_TYPES.forEach(type => {
    for (let pitch = 0; pitch < 12; pitch += 1) {
      const symbol = symbolOnRoot(readChord(`C${type.suffix}`), pitch);
      const chord = readChord(symbol);
      assert.equal(typeOfChord(chord)?.id, type.id, symbol);
      assert.equal(symbolForType(readChord(`${chord.rootName}5`), type), symbol);
      const known = CHORDS.find(item => item.id === type.id);
      if (known) assert.equal(chord.rootName, preferredRootName(pitch, known), symbol);
    }
  });
});

test("keeps a typed or linked root spelling and picks the simpler one for buttons", async () => {
  const state = await open("?root=Db&chord=maj7");
  const shown = () => [state.chord.value.symbol, state.chord.value.tones.map(tone => tone.note).join(" ")];
  assert.deepEqual(shown(), ["Dbmaj7", "Db F Ab C"]);
  state.show("C#maj7");
  assert.deepEqual(shown(), ["C#maj7", "C# E# G# B#"]);
  assert.equal(state.typeButtons.value.find(item => item.selected).symbol, "C#maj7", "the selected button keeps the typed spelling");
  state.show("G#m");
  state.selectRoot(1);
  assert.deepEqual(shown(), ["C#m", "C# E G#"]);
});

test("links open the chord they name, in the new form and the older one", async () => {
  const cases = {
    "": "Cmaj7", "?chord=Cm7": "Cm7", "?chord=D%2FF%23": "D/F#", "?chord=D6%2F9(b9%2C%239)": "D6/9(b9,#9)",
    "?root=C&chord=major": "C", "?root=F%23&chord=minor": "F#m", "?root=Bb&chord=dominant7": "Bb7", "?root=Db&chord=maj7": "Dbmaj7",
    "?root=C&chord=min7": "Cm7", "?root=C&chord=M7": "Cmaj7", "?root=C&chord=minor-7": "Cm7", "?root=C&chord=sevenFlat9": "C7b9",
    "?root=C&chord=7alt": "C7alt", "?root=F%23": "F#", "?root=D%23&chord=minor": "D#m", "?chord=minor": "Cm"
  };
  for (const [search, symbol] of Object.entries(cases)) {
    const state = await open(search);
    assert.deepEqual([state.chord.value.symbol, state.unread.value], [symbol, null], search);
  }
  const unread = await open("?root=C&chord=mja7");
  assert.deepEqual([unread.inputText.value, unread.unread.value.text, unread.unread.value.suggestions[0]], ["Cmja7", "Cmja7", "Cmaj7"]);
  assert.equal(unread.chord.value.symbol, "Cmaj7", "the closest chord is shown");
});

test("text that names no chord keeps the last chord, and never claims a match", async () => {
  const state = await open("?chord=Am");
  state.show("hello");
  assert.deepEqual([state.chord.value.symbol, state.unread.value.text, state.unread.value.closest], ["Am", "hello", false]);
  state.show("Dsus4foo13");
  assert.equal(state.unread.value.closest, true);
  assert.equal(state.chord.value.rootName, "D");
  state.show("   ");
  assert.deepEqual([state.unread.value.text, state.chord.value.rootName], ["", "D"]);
  state.show("E");
  assert.equal(state.unread.value, null);
});

test("inversions put each chord tone in the bass", async () => {
  const state = await open("?chord=C7");
  const names = () => state.inversions.value.map(item => (item.selected ? "*" : "") + item.symbol);
  assert.deepEqual(names(), ["*C7", "C7/E", "C7/G", "C7/Bb"]);
  state.show("C7/E");
  assert.deepEqual(names(), ["C7", "*C7/E", "C7/G", "C7/Bb"]);
  assert.equal(state.type.value.id, "dominant7", "the type button stays selected");
  state.shapes.value.forEach(voicing => {
    const bass = voicing.frets.findIndex(fret => fret >= 0);
    assert.equal(([40, 45, 50, 55, 59, 64][bass] + voicing.frets[bass]) % 12, 4);
  });
  state.show("C/D");
  assert.deepEqual(names(), ["C", "C/E", "C/G", "*C/D"], "a bass from outside the chord is listed too");
  state.show("C5");
  assert.deepEqual(names(), ["*C5", "C5/G"]);
});

test("filters by fret position and by the lowest string, and lists more on request", async () => {
  const state = await open("?chord=C");
  const total = state.matching.value.length;
  state.showMore();
  assert.equal(state.shapes.value.length, 20);
  while (state.shapes.value.length < total) state.showMore();
  state.showMore();
  assert.equal(state.shapes.value.length, 5, "the last step folds the list again");

  state.setPosition(0);
  assert.ok(state.shapes.value.length > 0 && state.matching.value.every(voicing => voicing.hasOpen || voicing.position <= 2));
  state.setPosition(7);
  assert.ok(state.matching.value.every(voicing => !voicing.hasOpen && Math.abs(voicing.position - 7) <= 2));
  state.setPosition("all");
  state.setLowestString(5);
  assert.ok(state.matching.value.length && state.matching.value.every(voicing => voicing.frets[0] < 0 && voicing.frets[1] >= 0));
  state.show("G");
  assert.equal(state.filtered.value, false, "a new chord starts without filters");
});

test("the page names its chord in the address bar and never in analytics", () => {
  const view = read("src/views/ChordDictionaryView.vue");
  const body = view.match(/function updateAddress\(\) \{([\s\S]*?)\n\}/)[1];
  assert.match(body, /searchParams\.delete\("root"\)/);
  assert.match(body, /searchParams\.set\("chord", chord\.value\.symbol\)/);
  assert.match(body, /history\.replaceState/);
  assert.doesNotMatch(read("src/composables/useChordDictionary.js"), /history\.|location\.assign|vue-router/);
});

test("each shape card has its own play button and ninths are labelled 9", async () => {
  const card = read("src/components/chords/ChordVoicingCard.vue");
  assert.match(card, /class="chord-voicing-play"[^>]*:aria-label="playLabel" @click="\$emit\('play'\)"/);
  assert.match(card, /:data-tone-family="string\.family"/);
  const state = await open("?chord=Cadd9");
  assert.deepEqual(state.chord.value.tones.map(tone => tone.label), ["R", "3", "5", "9"]);
});
