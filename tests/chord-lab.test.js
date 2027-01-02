const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const lab = () => import(path.join(root, "src/music/chordLab.mjs"));
const labExport = () => import(path.join(root, "src/services/chordLabExport.mjs"));
const TUNING = [40, 45, 50, 55, 59, 64];

function chordOf(m, symbol) {
  const parsed = m.parseLabChord(symbol);
  assert.equal(parsed.ok, true, symbol);
  return parsed.chord;
}

function degrees(chord) {
  return chord.tones.map(tone => `${tone.degree}${tone.required ? "" : "?"}`).join(" ");
}

test("parses add, sus, extensions, alterations, slash, omit, alt, 6/9, m(maj7), dim and aug", async () => {
  const m = await lab();
  const cases = {
    Gmaj7add13: "1 3 5? 7 13",
    Cmaj7: "1 3 5? 7",
    Dm7: "1 b3 5? b7",
    Gadd9: "1 3 5? 9",
    Dsus2: "1 2 5?",
    A7sus4: "1 4 5? b7",
    Am11: "1 b3 5? b7 9? 11",
    F13: "1 3 5? b7 9? 13",
    "Cmaj7#11": "1 3 5? 7 #11",
    E7b9b13: "1 3 5? b7 b9 b13",
    C7omit5: "1 3 b7",
    "G7(omit3)": "1 5? b7",
    G7alt: "1 3 b5? #5? b7 b9? #9?",
    "C6/9": "1 3 5? 6 9",
    Am6: "1 b3 5? 6",
    "Am(maj7)": "1 b3 5? 7",
    Bm7b5: "1 b3 b5 b7",
    Bdim7: "1 b3 b5 bb7",
    Caug: "1 3 #5",
    C5: "1 5"
  };
  Object.entries(cases).forEach(([symbol, expected]) => assert.equal(degrees(chordOf(m, symbol)), expected, symbol));
  assert.equal(chordOf(m, "CM7").tones.find(tone => tone.role === "seventh").degree, "7");
  assert.equal(chordOf(m, "Cm7").tones.find(tone => tone.role === "seventh").degree, "b7");
  assert.equal(chordOf(m, "C∆7").symbol, "Cmaj7");
  assert.equal(chordOf(m, "Bbø").symbol, "Bbm7b5");
  assert.equal(chordOf(m, "F♯m7").rootName, "F#");
});

test("reads maj6 as a major sixth chord without a seventh", async () => {
  const m = await lab();
  ["C6", "Cmaj6", "CM6", "Cma6"].forEach(symbol => assert.equal(degrees(chordOf(m, symbol)), "1 3 5? 6", symbol));
  ["C6/9", "Cmaj6/9", "CM69"].forEach(symbol => assert.equal(degrees(chordOf(m, symbol)), "1 3 5? 6 9", symbol));
  ["Cmaj7", "CM7", "Cma7"].forEach(symbol => assert.equal(degrees(chordOf(m, symbol)), "1 3 5? 7", symbol));
  assert.equal(degrees(chordOf(m, "Cmaj13")), "1 3 5? 7 9? 13");
  assert.equal(degrees(chordOf(m, "Cm(add9)")), "1 b3 5? 9");
});

test("an altered ninth replaces the natural ninth of an 11 or 13 chord", async () => {
  const m = await lab();
  const cases = { C13b9: "1 3 5? b7 b9 13", "C13#9": "1 3 5? b7 #9 13", "C13(b9)": "1 3 5? b7 b9 13", C13: "1 3 5? b7 9? 13", "C13#11": "1 3 5? b7 9? #11 13" };
  Object.entries(cases).forEach(([symbol, expected]) => assert.equal(degrees(chordOf(m, symbol)), expected, symbol));
  m.generateLabVoicings(chordOf(m, "C13b9")).forEach(voicing => voicing.frets.forEach((fret, index) =>
    assert.ok(fret < 0 || (TUNING[index] + fret) % 12 !== 2, `D in ${voicing.frets}`)));
});

// Every base chord with up to three add, sus or altered tones, in any order.
test("keeps every note named in a combination of up to three symbols", async () => {
  const m = await lab();
  const bases = {
    "": [4, 7], m: [3, 7], 5: [7], 6: [4, 7, 9], m6: [3, 7, 9], "6/9": [4, 7, 9, 2], 7: [4, 7, 10], maj7: [4, 7, 11], m7: [3, 7, 10], "m(maj7)": [3, 7, 11],
    dim: [3, 6], dim7: [3, 6, 9], m7b5: [3, 6, 10], aug: [4, 8], 9: [4, 7, 10, 2], maj9: [4, 7, 11, 2], m9: [3, 7, 10, 2],
    11: [4, 7, 10, 2, 5], m11: [3, 7, 10, 2, 5], 13: [4, 7, 10, 2, 9], maj13: [4, 7, 11, 2, 9], m13: [3, 7, 10, 2, 5, 9]
  };
  const extras = {
    b5: 6, "#5": 8, b9: 1, "#9": 3, "#11": 6, b13: 8, add2: 2, add4: 5, add6: 9, add9: 2, add11: 5, add13: 9,
    addb9: 1, "add#9": 3, "add#11": 6, addb13: 8, sus2: 2, sus4: 5
  };
  const replaced = { b9: 2, "#9": 2, "#11": 5, b13: 9 };
  const names = Object.keys(extras);
  const sets = names.flatMap(a => [[a], ...names.filter(b => b !== a).flatMap(b => [[a, b], ...names.filter(c => c !== a && c !== b).map(c => [a, b, c])])]);
  const wrong = [];
  Object.entries(bases).forEach(([base, intervals]) => sets.forEach(set => {
    const expected = new Set([0, ...intervals]);
    if (set.some(name => name.startsWith("sus"))) [3, 4].forEach(third => expected.delete(third));
    if (base !== "5" && set.some(name => /^.5$/.test(name))) expected.delete(7);
    if (/(9|11|13)$/.test(base) && base !== "6/9") set.forEach(name => expected.delete(replaced[name]));
    set.forEach(name => expected.add(extras[name]));
    const symbol = `C${base}(${set.join(",")})`;
    const parsed = m.parseLabChord(symbol);
    const found = parsed.ok ? parsed.chord.tones.map(tone => tone.semitone).sort((a, b) => a - b).join() : "unread";
    if (found !== [...expected].sort((a, b) => a - b).join()) wrong.push(`${symbol}: ${found}`);
  }));
  assert.deepEqual(wrong.slice(0, 10), [], `${wrong.length} wrong`);
  assert.equal(degrees(chordOf(m, "C5add9")), "1 5 9");
  assert.equal(degrees(chordOf(m, "C7b5#5")), "1 3 b5 #5 b7");
  assert.equal(degrees(chordOf(m, "C11#11")), "1 3 5? b7 9? #11");
});

test("reads the other common spellings of a chord", async () => {
  const m = await lab();
  const same = {
    "C7+": "C7#5", "C9+": "C9#5", "C7/9": "C9", "C7/b9": "C7b9", "C7/13": "C7add13", Cdom7: "C7", Cdominant7: "C7",
    Cmajor7: "Cmaj7", Cmajor: "C", Cminor: "Cm", Cminor7: "Cm7", CminorMajor7: "Cm(maj7)", "C6/9": "C69"
  };
  Object.entries(same).forEach(([symbol, usual]) => assert.equal(degrees(chordOf(m, symbol)), degrees(chordOf(m, usual)), symbol));
  ["Csus2sus4", "Csus4sus2", "Csus24", "Csus2/4"].forEach(symbol => assert.equal(degrees(chordOf(m, symbol)), "1 2 4 5?", symbol));
  assert.equal(degrees(chordOf(m, "C7sus4")), "1 4 5? b7");
  assert.equal(chordOf(m, "C7/E").bassName, "E");
  ["C2", "C4"].forEach(symbol => assert.equal(m.parseLabChord(symbol).ok, false, `${symbol} has two readings`));
});

test("reads less common but unambiguous spellings", async () => {
  const m = await lab();
  const cases = {
    CaugM7: "1 3 #5 7", CdimM7: "1 b3 b5 7", C7M: "1 3 5? 7", Cm7M: "1 b3 5? 7", Csus4maj9: "1 4 5? 7 9", Caugmaj9: "1 3 #5 7 9",
    Cmb6: "1 b3 5? b6", "C7#4": "1 3 5? b7 #11", C7b2: "1 3 5? b7 b9", "C7#2": "1 3 5? b7 #9", Csus4add3: "1 3 4 5?", Cmadd3: "1 b3 3 5?",
    "Cadd#5": "1 3 5? #5", Caddb7: "1 3 5? b7", Caddmaj7: "1 3 5? 7", Cm13no11: "1 b3 5? b7 9? 13", C13omit9: "1 3 5? b7 13", C9no7: "1 3 5? 9",
    "C7omit3,5": "1 b7", C7omit35: "1 b7", "C7[b9]": "1 3 5? b7 b9", "Csus/9": "1 4 5? 9", Chalfdim: "1 b3 b5 b7", "Chalf-diminished7": "1 b3 b5 b7",
    Cdiminished7: "1 b3 b5 bb7", Caugmented: "1 3 #5", Csuspended4: "1 4 5?", "C7 flat 9": "1 3 5? b7 b9", "C7 sharp 11": "1 3 5? b7 #11",
    CDIM7: "1 b3 b5 bb7", CMIN7: "1 b3 5? b7", CMAJ7: "1 3 5? 7", "Cmin(maj9)": "1 b3 5? 7 9", Dsus4add13: "1 4 5? 13"
  };
  Object.entries(cases).forEach(([symbol, expected]) => assert.equal(degrees(chordOf(m, symbol)), expected, symbol));
  ["Cadd7", "Cm/9", "C7#"].forEach(symbol => assert.equal(m.parseLabChord(symbol).ok, false, `${symbol} has no single reading`));
});

test("spells chord tones from the typed root and keeps slash basses", async () => {
  const m = await lab();
  assert.deepEqual(chordOf(m, "Gmaj7add13").tones.map(tone => tone.note), ["G", "B", "D", "F#", "E"]);
  assert.deepEqual(chordOf(m, "Bbm7b5").tones.map(tone => tone.note), ["Bb", "Db", "Fb", "Ab"]);
  const slash = chordOf(m, "D/F#");
  assert.equal(slash.symbol, "D/F#");
  assert.equal(slash.bassName, "F#");
  assert.equal(slash.allowRootless, false);
  const foreignBass = chordOf(m, "C/D");
  assert.equal(foreignBass.tones.find(tone => tone.role === "bass").note, "D");
});

test("rejects symbols it cannot read with a reason", async () => {
  const m = await lab();
  assert.deepEqual(m.parseLabChord("").error.code, "empty");
  assert.deepEqual(m.parseLabChord("H7").error.code, "root");
  assert.deepEqual(m.parseLabChord("Cxyz").error, { code: "quality", detail: "xyz" });
});

test("suggests close chords for text it cannot read", async () => {
  const { suggestChords } = await import(path.join(root, "src/music/chordSuggestions.mjs"));
  const m = await lab();
  const cases = {
    C2: ["Csus2", "Cadd9"], C4: ["Csus4", "Cadd11"], "C/9": ["Cadd9", "C9"], "Cm/9": ["Cm(add9)", "Cm9"], Cadd7: ["C7", "Cmaj7"], Cmja7: ["Cmaj7"], Cmaj8: ["Cmaj7", "Cmaj9"], "Ebmja7/G": ["Ebmaj7/G"],
    Gmaj7ad13: ["Gmaj7add13"], C7xyz: ["C7"], H7: ["B7"], Cxyz: [], hello: [], "": [], Cm7: []
  };
  Object.entries(cases).forEach(([text, expected]) => {
    assert.deepEqual(suggestChords(text), expected, text);
    suggestChords(text).forEach(symbol => assert.ok(m.parseLabChord(symbol).ok, symbol));
  });
  assert.equal(m.initialLabChord("?chord=Cmja7"), "Cmja7", "a bad link is shown as typed, not swapped for another chord");
  assert.equal(m.initialLabChord(""), "Gmaj7add13");
});

test("a chord too big for one hand gets shapes that say what they leave out", async () => {
  const m = await lab();
  ["D6/9(b9,#9)", "D(add4,b9,#9)", "F#13(#9,b9,#11)", "Am7(b9,#11,b13)", "C7(b5,#5,b9)", "Eb(b5,omit3,omit5)", "D(add9,add11,#11)/F#"].forEach(symbol => {
    const chord = chordOf(m, symbol);
    const voicings = m.generateLabVoicings(chord);
    const { top } = m.rankLabVoicings(voicings);
    assert.ok(top.length >= 3, `${symbol} has ${top.length} shapes`);
    const size = voicings[0].missing.length;
    voicings.forEach(voicing => {
      const present = voicing.frets.map((fret, index) => fret < 0 ? null : (TUNING[index] + fret - chord.rootPitch + 12) % 12).filter(value => value !== null);
      const absent = chord.tones.filter(tone => tone.required && !present.includes(tone.semitone) && !(voicing.rootless && tone.role === "root"));
      assert.deepEqual(voicing.missing, absent, `${symbol} ${m.fretsText(voicing.frets)}`);
      assert.ok(absent.length <= size + 1 && voicing.fingers <= 4, symbol);
      present.forEach(semitone => assert.ok(chord.tones.some(tone => tone.semitone === semitone), `${symbol} stray note`));
    });
  });
  ["Cmaj7", "G7alt", "Gmaj7add13", "Dsus4add13"].forEach(symbol =>
    m.generateLabVoicings(chordOf(m, symbol)).forEach(voicing => assert.deepEqual(voicing.missing, [], symbol)));
});

test("text it cannot read still leads to the closest chord", async () => {
  const { closestChord } = await import(path.join(root, "src/music/chordSuggestions.mjs"));
  const m = await lab();
  const cases = {
    Dsus4add15: "Dsus4", Dsus4foo13: "Dsus413", Cmaj7add15b9: "Cmaj7addb9", "Cm7add15/G": "Cm7/G", "C2/4": "Csus2sus4", C7xyz: "C7", Cmja7: "Cmaj7", C2: "Csus2", Cxyz: "C", "F♯quartal": "F#", H7: "B7", "": null, hello: null, 123: null
  };
  Object.entries(cases).forEach(([text, expected]) => {
    assert.equal(closestChord(text), expected, text);
    if (expected) assert.ok(m.generateLabVoicings(chordOf(m, expected)).length, text);
  });
});

test("every generated shape is playable and contains the chord's required tones", async () => {
  const m = await lab();
  m.LAB_EXAMPLES.flatMap(group => group.examples).forEach(symbol => {
    const chord = chordOf(m, symbol);
    const voicings = m.generateLabVoicings(chord);
    assert.ok(voicings.length >= 5, `${symbol} has ${voicings.length} shapes`);
    voicings.forEach(voicing => {
      const fretted = voicing.frets.filter(fret => fret > 0);
      assert.ok(Math.max(...fretted, 0) - Math.min(...fretted, 99) <= 3 || !fretted.length, `${symbol} span`);
      assert.ok(voicing.fingers <= 4, `${symbol} fingers`);
      const sounding = voicing.frets.map((fret, index) => fret < 0 ? null : (TUNING[index] + fret - chord.rootPitch) % 12).filter(value => value !== null);
      sounding.forEach(semitone => assert.ok(chord.tones.some(tone => tone.semitone === semitone), `${symbol} stray note`));
      chord.tones.filter(tone => tone.required && !(voicing.rootless && tone.role === "root"))
        .forEach(tone => assert.ok(sounding.includes(tone.semitone), `${symbol} ${m.fretsText(voicing.frets)} misses ${tone.degree}`));
      if (voicing.rootless) {
        assert.ok(!sounding.includes(0), `${symbol} rootless shape has a root`);
        assert.ok(!voicing.frets.includes(0) && voicing.frets[0] < 0, `${symbol} rootless shapes are closed grips`);
      } else if (chord.bassSemitone !== null) {
        assert.equal(sounding[0], chord.bassSemitone, `${symbol} bass`);
      } else {
        assert.equal(sounding[0], 0, `${symbol} root in the bass`);
      }
    });
  });
});

function shape(text) {
  return [...text].map(character => character === "x" ? -1 : Number(character));
}

function findShape(m, symbol, text) {
  return m.generateLabVoicings(chordOf(m, symbol)).find(voicing => voicing.frets.join() === shape(text).join());
}

test("counts a flat ring finger as one finger, so the standard ninth grip exists", async () => {
  const m = await lab();
  assert.equal(findShape(m, "C9", "x32333").fingers, 3);
  assert.equal(findShape(m, "F", "133211").fingers, 4, "a run with a lower note after it still needs its own fingers");
  ["C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "B"].forEach(root => {
    const chord = chordOf(m, `${root}9`);
    const rootFret = (chord.rootPitch + 3) % 12 || 12;
    const expected = [-1, rootFret, rootFret - 1, rootFret, rootFret, rootFret].join();
    assert.ok(m.generateLabVoicings(chord).some(voicing => voicing.frets.join() === expected), `${root}9 ${expected}`);
  });
});

test("a movable grip stays in every key, even where an open string also fits", async () => {
  const m = await lab();
  const grips = { 13: "3x345x", maj7: "3x443x", 7: "3x343x", 6: "3x243x", 5: "355xxx" };
  Object.entries(grips).forEach(([suffix, grip]) => {
    ["F#", "G", "Ab", "A", "Bb", "B", "C", "Db", "D"].forEach((root, step) => {
      const expected = shape(grip).map(fret => fret < 0 ? -1 : fret + step - 1).join();
      assert.ok(m.generateLabVoicings(chordOf(m, `${root}${suffix}`)).some(voicing => voicing.frets.join() === expected), `${root}${suffix} ${expected}`);
    });
  });
  assert.equal(findShape(m, "C", "x3201x"), undefined, "open shapes still drop near-duplicates");
});

test("every standard grip is offered in every key, and the customary open chord comes first", async () => {
  const m = await lab();
  const { MOVABLE_SHAPES, OPEN_SHAPES } = await import(path.join(root, "src/music/standardShapes.mjs"));
  const shapes = symbol => m.rankLabVoicings(m.generateLabVoicings(chordOf(m, symbol))).all;
  Object.entries(OPEN_SHAPES).forEach(([symbol, list]) => {
    const all = shapes(symbol).map(voicing => voicing.frets.join());
    list.forEach(text => assert.ok(all.includes(shape(text).join()), `${symbol} ${text}`));
    assert.ok(list.map(text => shape(text).join()).includes(all[0]), `${symbol} starts with ${all[0]}`);
  });
  Object.entries({ "E7#9": "x7678x", G13: "3x345x", C9: "x32333" }).forEach(([symbol, text]) => {
    assert.equal(shapes(symbol)[0].frets.join(), shape(text).join(), symbol);
  });
  const roots = ["C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
  Object.entries(MOVABLE_SHAPES).forEach(([suffix, list]) => roots.forEach(name => {
    const standard = shapes(`${name}${suffix}`).filter(voicing => voicing.standard);
    list.forEach(text => {
      const grip = shape(text);
      const bass = grip.findIndex(fret => fret >= 0);
      const found = standard.some(voicing => voicing.bassString === bass
        && grip.every((fret, index) => fret < 0 ? voicing.frets[index] < 0 : voicing.frets[index] - voicing.frets[bass] === fret - grip[bass]));
      assert.ok(found, `${name}${suffix} ${text}`);
    });
  }));
});

test("a slash chord may put its bass a whole step under the next note", async () => {
  const m = await lab();
  assert.ok(findShape(m, "Am/G", "302210"));
  m.generateLabVoicings(chordOf(m, "Gadd9")).forEach(voicing => {
    const notes = voicing.frets.map((fret, index) => fret < 0 ? null : TUNING[index] + fret).filter(note => note !== null);
    assert.ok(notes[0] >= 50 || notes[1] - notes[0] >= 3, `Gadd9 ${voicing.frets}`);
  });
});

test("ranks five varied shapes, keeps one rootless shape and filters by fret and root", async () => {
  const m = await lab();
  const chord = chordOf(m, "Gmaj7add13");
  const voicings = m.generateLabVoicings(chord);
  const best = m.rankLabVoicings(voicings);
  assert.equal(best.top.length, 5);
  assert.equal(best.top.filter(voicing => voicing.rootless).length, 1);
  assert.equal(best.all.length, voicings.length);
  const near12 = m.rankLabVoicings(voicings, { near: "12" });
  assert.ok(near12.top.every(voicing => Math.abs(voicing.position - 12) <= 3), near12.top.map(v => v.position).join(","));
  assert.ok(m.rankLabVoicings(voicings, { rootMode: "rootless" }).all.every(voicing => voicing.rootless));
  assert.ok(m.rankLabVoicings(voicings, { rootMode: "root" }).all.every(voicing => !voicing.rootless));
  assert.equal(chordOf(m, "C").allowRootless, false);
  assert.ok(m.generateLabVoicings(chordOf(m, "C")).every(voicing => !voicing.rootless));
});

test("suggests three tiers of simpler chords", async () => {
  const m = await lab();
  const tiers = m.simplifyLabChord(chordOf(m, "Gmaj7add13"));
  assert.deepEqual(tiers.map(tier => tier.tier), [1, 2, 3]);
  assert.ok(tiers[0].items.every(item => item.symbol === "Gmaj7add13" && item.changes.every(change => change.type === "omit")));
  assert.deepEqual(tiers[1].items.map(item => item.symbol), ["G6", "Gmaj7"]);
  assert.deepEqual(tiers[2].items.map(item => item.symbol), ["Gsus4"]);
  const toMinorSeventh = m.simplifyLabChord(chordOf(m, "Am(maj7)")).find(tier => tier.tier === 3).items[0];
  const replaced = toMinorSeventh.changes.find(change => change.type === "replace");
  assert.deepEqual([toMinorSeventh.symbol, replaced.from.degree, replaced.to.degree], ["Am7", "7", "b7"]);
  const slash = m.simplifyLabChord(chordOf(m, "D/F#"));
  assert.equal(slash.find(tier => tier.tier === 2).items[0].symbol, "D");
  assert.ok(slash.find(tier => tier.tier === 2).items[0].changes.some(change => change.type === "dropBass"));
});

test("offers the plain triad for sixth and seventh chords, and never turns maj7 into a dominant", async () => {
  const m = await lab();
  const suggested = (symbol, tier) => (m.simplifyLabChord(chordOf(m, symbol)).find(item => item.tier === tier)?.items || []).map(item => item.symbol);
  const triads = { Cmaj7: "C", C7: "C", Dm7: "Dm", C6: "C", Am6: "Am", "Am(maj7)": "Am", Bm7b5: "Bdim", Bdim7: "Bdim" };
  Object.entries(triads).forEach(([symbol, triad]) => assert.deepEqual(suggested(symbol, 2), [triad], symbol));
  ["Cmaj7", "Cmaj9", "Gmaj7add13"].forEach(symbol => assert.ok(!suggested(symbol, 3).includes(`${symbol[0]}7`), symbol));
  assert.deepEqual(suggested("C", 2), []);
});

test("the image export draws the chord, five cards and an ASCII file name", async () => {
  const m = await lab();
  const { generateChordLabSvg, chordLabFilename } = await labExport();
  const chord = chordOf(m, "Gmaj7add13");
  const { top } = m.rankLabVoicings(m.generateLabVoicings(chord));
  const svg = generateChordLabSvg({
    chord,
    tonesText: "R G · 3 B",
    items: top.map((voicing, index) => ({ voicing, rankText: `#${index + 1}`, positionText: `Fret ${voicing.position}` }))
  }, { theme: "light", imageText: { tool: "和弦實驗室", shapes: "推薦指型" } });
  assert.match(svg, /Jam Tracks Hub · 和弦實驗室/);
  assert.match(svg, />Gmaj7add13</);
  assert.equal((svg.match(/>#\d</g) || []).length, 5);
  assert.match(svg, />Rootless</);
  assert.match(svg, /fill="#ece7de"/);
  assert.equal(chordLabFilename("D/F#"), "d-over-fsharp-chord-lab");
});

test("registers Chord Lab as its own Vue page in the Tools menu", () => {
  const html = read("chord-lab.html");
  assert.match(html, /<link rel="canonical" href="https:\/\/jamtrackshub\.com\/chord-lab">/);
  assert.match(html, /data-i18n-title="titles\.chordLab" data-vue-page="chord-lab"/);
  assert.match(html, /<div id="vue-chord-lab-root"><\/div>/);
  assert.match(html, /<script type="module" src="\/src\/entries\/chord-lab\.js"><\/script>/);
  assert.match(html, /styles\/chord-lab\.css">\s*<link rel="stylesheet" href="styles\/tool-pages\.css/);
  assert.match(read("src/entries/chord-lab.js"), /activePage: "chord-lab"/);
  const config = read("vite.config.mjs");
  assert.match(config, /"chord-lab": resolve\(root, "chord-lab\.html"\)/);
  assert.match(config, /"\/chord-lab", "\/chord-lab\.html"/);
  assert.ok(require("../tools/scripts/asset-versions.js").HASHED_ASSETS.includes("styles/chord-lab.css"));
  assert.match(read("tools/scripts/build-cloudflare.js"), /"chord-lab\.html",/);
  assert.match(read("tools/scripts/verify-cloudflare-build.js"), /Chord Lab compiled Vue entry is missing/);
  const header = read("src/components/site/SiteHeader.vue");
  assert.match(header, /href: "\/chord-lab\.html", page: "chord-lab", key: "nav\.chordLab"/);
  assert.match(header, /"nav\.chordDictionary"[^\n]*\n[^\n]*"nav\.chordLab"/, "Chord Lab sits right after Chord Dictionary");
});

test("Chord Lab copy exists in both languages with the same keys", () => {
  const en = JSON.parse(read("locales/en/common.json"));
  const zh = JSON.parse(read("locales/zh-TW/common.json"));
  const keys = value => Object.entries(value).flatMap(([key, child]) => typeof child === "object" ? keys(child).map(sub => `${key}.${sub}`) : [key]).sort();
  assert.deepEqual(keys(en.pages.chordLab), keys(zh.pages.chordLab));
  assert.equal(zh.pages.chordLab.simplifyButton, "覺得太難按嗎？推薦稍微簡化的和弦。");
  assert.match(zh.pages.chordLab.rootlessNote, /Funk 和爵士很常用/);
  assert.match(zh.pages.chordLab.rootlessNote, /目前網站其他工具的指型都含根音/);
  assert.equal(en.nav.chordLab, "Chord Lab");
  assert.equal(zh.nav.chordLab, "和弦實驗室");
  const view = read("src/views/ChordLabView.vue");
  const used = [...view.matchAll(/messages\.value\.(\w+)/g)].map(match => match[1]);
  used.forEach(key => assert.ok(key in en.pages.chordLab, `missing ${key}`));
  assert.doesNotMatch(view, /v-html|innerHTML/);
});
