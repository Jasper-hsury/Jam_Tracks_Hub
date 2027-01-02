import { pitchFromName } from "./chordDictionary.mjs";
import { generateLabVoicings, parseLabChord, rankLabVoicings } from "./chordLab.mjs";

export const KEY_DEFINITIONS = Object.freeze([
  { majorLabel: "C", majorKey: "C major", majorNotes: ["C", "D", "E", "F", "G", "A", "B"], minorLabel: "Cm", minorKey: "C minor", minorNotes: ["C", "D", "Eb", "F", "G", "Ab", "Bb"] },
  { majorLabel: "Db", majorKey: "Db major", majorNotes: ["Db", "Eb", "F", "Gb", "Ab", "Bb", "C"], minorLabel: "C#m", minorKey: "C# minor", minorNotes: ["C#", "D#", "E", "F#", "G#", "A", "B"] },
  { majorLabel: "D", majorKey: "D major", majorNotes: ["D", "E", "F#", "G", "A", "B", "C#"], minorLabel: "Dm", minorKey: "D minor", minorNotes: ["D", "E", "F", "G", "A", "Bb", "C"] },
  { majorLabel: "Eb", majorKey: "Eb major", majorNotes: ["Eb", "F", "G", "Ab", "Bb", "C", "D"], minorLabel: "Ebm", minorKey: "Eb minor", minorNotes: ["Eb", "F", "Gb", "Ab", "Bb", "Cb", "Db"] },
  { majorLabel: "E", majorKey: "E major", majorNotes: ["E", "F#", "G#", "A", "B", "C#", "D#"], minorLabel: "Em", minorKey: "E minor", minorNotes: ["E", "F#", "G", "A", "B", "C", "D"] },
  { majorLabel: "F", majorKey: "F major", majorNotes: ["F", "G", "A", "Bb", "C", "D", "E"], minorLabel: "Fm", minorKey: "F minor", minorNotes: ["F", "G", "Ab", "Bb", "C", "Db", "Eb"] },
  { majorLabel: "Gb", majorKey: "Gb major", majorNotes: ["Gb", "Ab", "Bb", "Cb", "Db", "Eb", "F"], minorLabel: "F#m", minorKey: "F# minor", minorNotes: ["F#", "G#", "A", "B", "C#", "D", "E"] },
  { majorLabel: "G", majorKey: "G major", majorNotes: ["G", "A", "B", "C", "D", "E", "F#"], minorLabel: "Gm", minorKey: "G minor", minorNotes: ["G", "A", "Bb", "C", "D", "Eb", "F"] },
  { majorLabel: "Ab", majorKey: "Ab major", majorNotes: ["Ab", "Bb", "C", "Db", "Eb", "F", "G"], minorLabel: "Abm", minorKey: "Ab minor", minorNotes: ["Ab", "Bb", "Cb", "Db", "Eb", "Fb", "Gb"] },
  { majorLabel: "A", majorKey: "A major", majorNotes: ["A", "B", "C#", "D", "E", "F#", "G#"], minorLabel: "Am", minorKey: "A minor", minorNotes: ["A", "B", "C", "D", "E", "F", "G"] },
  { majorLabel: "Bb", majorKey: "Bb major", majorNotes: ["Bb", "C", "D", "Eb", "F", "G", "A"], minorLabel: "Bbm", minorKey: "Bb minor", minorNotes: ["Bb", "C", "Db", "Eb", "F", "Gb", "Ab"] },
  { majorLabel: "B", majorKey: "B major", majorNotes: ["B", "C#", "D#", "E", "F#", "G#", "A#"], minorLabel: "Bm", minorKey: "B minor", minorNotes: ["B", "C#", "D", "E", "F#", "G", "A"] }
].map(definition => Object.freeze({
  ...definition,
  majorNotes: Object.freeze(definition.majorNotes),
  minorNotes: Object.freeze(definition.minorNotes)
})));

export const MAJOR_PROGRESSIONS = Object.freeze([
  { numerals: ["I", "V", "vi", "IV"], style: "Pop / Rock / Worship", category: "Pop staples", description: "A direct four-chord loop for modern songs and big choruses." },
  { numerals: ["vi", "IV", "I", "V"], style: "Emotional Pop", category: "Pop staples", description: "Starts on the relative minor for a more wistful version of the pop loop." },
  { numerals: ["I", "vi", "IV", "V"], style: "50s Progression / Ballad", category: "Pop staples", description: "Classic circular movement for ballads, oldies, and gentle songwriting." },
  { numerals: ["I", "IV", "V", "I"], style: "Classic / Folk Foundation", category: "Songwriting basics", description: "The plain-language foundation for folk, rock, country, and simple melodies." },
  { numerals: ["I", "I", "I", "I", "IV", "IV", "I", "I", "V", "IV", "I", "V"], style: "12 Bar Blues", category: "12 bar blues", description: "Twelve-bar form with the turnaround on the last bar." },
  { numerals: ["ii", "V", "I"], style: "Jazz / Smooth Turnaround", category: "Jazz essentials", description: "The core jazz cadence. Aim melodic lines toward the third and seventh of each chord." },
  { numerals: ["I", "vi", "ii", "V"], style: "Jazz / Pop Turnaround", category: "Jazz essentials", description: "A warm loop that can sound old-school, jazz-pop, or city-pop." },
  { numerals: ["I", "iii", "vi", "ii", "V"], style: "Neo Soul / Jazz", category: "Neo soul / jazz colors", description: "A smooth chain of diatonic movement that works well with seventh chords." },
  { numerals: ["IV", "iii", "vi", "ii", "V", "I"], style: "Neo Soul / R&B Resolution", category: "Neo soul / jazz colors", description: "Starts away from home, then gradually pulls the harmony back to I." }
].map(progression => Object.freeze({ ...progression, numerals: Object.freeze(progression.numerals) })));

export const MINOR_PROGRESSIONS = Object.freeze([
  { numerals: ["i", "VI", "III", "VII"], style: "Emotional / Pop Rock", category: "Minor pop staples", description: "A strong minor-key loop for emotional rock, pop, and cinematic writing." },
  { numerals: ["i", "VII", "VI", "VII"], style: "Rock / Dramatic", category: "Minor pop staples", description: "A descending minor color with a lift back into the loop." },
  { numerals: ["i", "iv", "VII", "III"], style: "Dark Pop / Cinematic", category: "Minor pop staples", description: "Keeps the home chord dark, then opens up through the relative major area." },
  { numerals: ["i", "iv", "v", "i"], style: "Natural Minor / Traditional", category: "Songwriting basics", description: "A plain natural-minor movement with no raised leading tone." },
  { numerals: ["i", "i", "i", "i", "iv", "iv", "i", "i", "V", "iv", "i", "V"], style: "Minor 12 Bar Blues", category: "12 bar blues", description: "Minor blues form with a dominant V turnaround for stronger pull." },
  { numerals: ["iiø", "V", "i"], style: "Minor Jazz Cadence", category: "Jazz essentials", description: "The minor-key version of ii - V - I, with a half-diminished ii chord." },
  { numerals: ["i", "VI", "iiø", "V"], style: "Minor Jazz Turnaround", category: "Jazz essentials", description: "A compact minor loop that moves from stable minor color into dominant tension." },
  { numerals: ["i", "iv", "VII", "III", "VI", "iiø", "V", "i"], style: "Neo Soul / Jazz Minor", category: "Neo soul / jazz colors", description: "A longer minor path with a clear jazz cadence at the end." },
  { numerals: ["i", "VI", "iv", "V"], style: "Harmonic Minor Flavor", category: "Neo soul / jazz colors", description: "The major V adds a raised leading tone and a stronger pull back to i." }
].map(progression => Object.freeze({ ...progression, numerals: Object.freeze(progression.numerals) })));

export const PROGRESSION_COPY_TRANSLATION_KEYS = Object.freeze({
  "Pop staples": "progression.extra.01",
  "Songwriting basics": "progression.extra.02",
  "12 bar blues": "progression.extra.03",
  "Jazz essentials": "progression.extra.04",
  "Neo soul / jazz colors": "progression.extra.05",
  "Minor pop staples": "progression.extra.06",
  "Pop / Rock / Worship": "progression.extra.07",
  "Emotional Pop": "progression.extra.08",
  "50s Progression / Ballad": "progression.extra.09",
  "Classic / Folk Foundation": "progression.extra.10",
  "Jazz / Smooth Turnaround": "progression.extra.11",
  "Neo Soul / R&B Resolution": "progression.extra.12",
  "Minor Jazz Cadence": "progression.extra.13",
  "A direct four-chord loop for modern songs and big choruses.": "progression.extra.14",
  "Starts on the relative minor for a more wistful version of the pop loop.": "progression.extra.15",
  "Classic circular movement for ballads, oldies, and gentle songwriting.": "progression.extra.16",
  "Twelve-bar form with the turnaround on the last bar.": "progression.extra.17",
  "12 Bar Blues": "progression.extra.18",
  "Jazz / Pop Turnaround": "progression.extra.19",
  "Neo Soul / Jazz": "progression.extra.20",
  "Emotional / Pop Rock": "progression.extra.21",
  "Rock / Dramatic": "progression.extra.22",
  "Dark Pop / Cinematic": "progression.extra.23",
  "Natural Minor / Traditional": "progression.extra.24",
  "Minor 12 Bar Blues": "progression.extra.25",
  "Minor Jazz Turnaround": "progression.extra.26",
  "Neo Soul / Jazz Minor": "progression.extra.27",
  "Harmonic Minor Flavor": "progression.extra.28",
  "The plain-language foundation for folk, rock, country, and simple melodies.": "progression.extra.29",
  "The core jazz cadence. Aim melodic lines toward the third and seventh of each chord.": "progression.extra.30",
  "A warm loop that can sound old-school, jazz-pop, or city-pop.": "progression.extra.31",
  "A smooth chain of diatonic movement that works well with seventh chords.": "progression.extra.32",
  "Starts away from home, then gradually pulls the harmony back to I.": "progression.extra.33",
  "A strong minor-key loop for emotional rock, pop, and cinematic writing.": "progression.extra.34",
  "A descending minor color with a lift back into the loop.": "progression.extra.35",
  "Keeps the home chord dark, then opens up through the relative major area.": "progression.extra.36",
  "A plain natural-minor movement with no raised leading tone.": "progression.extra.37",
  "Minor blues form with a dominant V turnaround for stronger pull.": "progression.extra.38",
  "The minor-key version of ii - V - I, with a half-diminished ii chord.": "progression.extra.39",
  "A compact minor loop that moves from stable minor color into dominant tension.": "progression.extra.40",
  "A longer minor path with a clear jazz cadence at the end.": "progression.extra.41",
  "The major V adds a raised leading tone and a stronger pull back to i.": "progression.extra.42"
});

const voicingCache = new Map();

export function keyDefinitionForMode(definition, mode) {
  const prefix = mode === "minor" ? "minor" : "major";
  return {
    label: definition[`${prefix}Label`],
    key: definition[`${prefix}Key`],
    notes: definition[`${prefix}Notes`]
  };
}

const SCALE_STEPS = Object.freeze({ major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10] });
const LETTERS = "CDEFGAB";

// The key's notes on seven letters in a row, or null when that takes more than
// six sharps or flats and the other name of the key is easier to read.
function spellKey(tonic, mode) {
  const rootPitch = pitchFromName(tonic);
  let accidentals = 0;
  const notes = SCALE_STEPS[mode].map((step, index) => {
    const letter = LETTERS[(LETTERS.indexOf(tonic[0]) + index) % 7];
    const distance = (rootPitch + step - pitchFromName(letter) + 18) % 12 - 6;
    accidentals += Math.abs(distance);
    return letter + (distance > 0 ? "#" : "b").repeat(Math.abs(distance));
  });
  return accidentals <= 6 ? notes : null;
}

// Other pages link with either name of a black key. F# major keeps its own
// spelling; C# major, with seven sharps, opens as Db major.
export function findKeyDefinition(requestedKey) {
  const match = String(requestedKey || "").trim().match(/^([a-g])([#b]?)\s+(major|minor)$/i);
  if (!match) return null;
  const tonic = match[1].toUpperCase() + match[2].toLowerCase();
  const mode = match[3].toLowerCase();
  const key = `${tonic} ${mode}`;
  const exact = KEY_DEFINITIONS.find(definition => definition[`${mode}Key`] === key);
  if (exact) return exact;
  const definition = KEY_DEFINITIONS.find(item => pitchFromName(item[`${mode}Notes`][0]) === pitchFromName(tonic));
  const notes = spellKey(tonic, mode);
  return notes
    ? Object.freeze({ ...definition, [`${mode}Label`]: tonic + (mode === "minor" ? "m" : ""), [`${mode}Key`]: key, [`${mode}Notes`]: Object.freeze(notes) })
    : definition;
}

export function buildMajorDiatonicChords(notes, useSevenths = false) {
  if (useSevenths) {
    return { I: `${notes[0]}maj7`, ii: `${notes[1]}m7`, iii: `${notes[2]}m7`, IV: `${notes[3]}maj7`, V: `${notes[4]}7`, vi: `${notes[5]}m7`, vii: `${notes[6]}m7b5` };
  }
  return { I: notes[0], ii: `${notes[1]}m`, iii: `${notes[2]}m`, IV: notes[3], V: notes[4], vi: `${notes[5]}m`, vii: `${notes[6]}dim` };
}

export function buildMinorDiatonicChords(notes, useSevenths = false) {
  if (useSevenths) {
    return { i: `${notes[0]}m7`, "iiø": `${notes[1]}m7b5`, iidim: `${notes[1]}m7b5`, III: `${notes[2]}maj7`, iv: `${notes[3]}m7`, v: `${notes[4]}m7`, V: `${notes[4]}7`, VI: `${notes[5]}maj7`, VII: `${notes[6]}7` };
  }
  return { i: `${notes[0]}m`, "iiø": `${notes[1]}dim`, iidim: `${notes[1]}dim`, III: notes[2], iv: `${notes[3]}m`, v: `${notes[4]}m`, V: notes[4], VI: notes[5], VII: notes[6] };
}

export function buildDiatonicChords(keyDefinition, mode, extension) {
  const selected = keyDefinitionForMode(keyDefinition, mode);
  return mode === "minor"
    ? buildMinorDiatonicChords(selected.notes, extension === "sevenths")
    : buildMajorDiatonicChords(selected.notes, extension === "sevenths");
}

export function parseChordForDictionary(chordName) {
  const match = String(chordName || "").match(/^([A-G](?:#|b)?)(m7b5|maj7|m7|dim|m|7)?$/);
  if (!match) return null;
  const qualityMap = { "": "major", m: "minor", 7: "dominant7", maj7: "major7", m7: "minor7", dim: "diminished", m7b5: "halfDiminished7" };
  return { root: match[1], chord: qualityMap[match[2] || ""] || "major" };
}

export function chordDictionaryUrl(chordName) {
  const parsed = parseChordForDictionary(chordName);
  if (!parsed) return "chord-dictionary.html";
  return `chord-dictionary.html?root=${encodeURIComponent(parsed.root)}&chord=${encodeURIComponent(parsed.chord)}`;
}

// The Chord Dictionary's first shape with the root in the bass, so both pages teach the same grip.
export function rootPositionShape(chordName) {
  if (!voicingCache.has(chordName)) {
    const parsed = parseChordForDictionary(chordName) ? parseLabChord(chordName) : null;
    const voicing = parsed?.ok
      ? rankLabVoicings(generateLabVoicings(parsed.chord)).find(item => item.labels[0] === "R")
      : null;
    voicingCache.set(chordName, voicing ? { chord: parsed.chord, voicing } : null);
  }
  return voicingCache.get(chordName);
}

export function progressionChords(progression, chordMap) {
  const blues = progression.category === "12 bar blues";
  return progression.numerals.map(numeral => {
    const chord = chordMap[numeral] || numeral;
    // The blues is built on dominant chords: C7 F7 G7, not the key's own Cmaj7 and Fmaj7.
    return blues ? chord.replace(/maj7$/, "7") : chord;
  });
}

// ø names a half-diminished seventh chord, so the triad on the same step is written ii°.
export function numeralText(numeral, chord) {
  return chord.endsWith("dim") ? numeral.replace("ø", "°") : numeral;
}

// Major and minor have the same five styles in the same order, so one id names both.
export const PROGRESSION_STYLE_IDS = Object.freeze(["pop", "basics", "blues", "jazz", "neo-soul"]);

export function progressionCategories(progressions) {
  return Array.from(new Set(progressions.map(progression => progression.category))).map((category, index) => ({
    id: PROGRESSION_STYLE_IDS[index],
    category,
    progressions: progressions.filter(progression => progression.category === category)
  }));
}
