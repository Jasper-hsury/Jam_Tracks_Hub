const NOTE_NAMES_SHARP = Object.freeze(["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]);
const NOTE_NAMES_FLAT = Object.freeze(["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"]);
export const ROOTS = Object.freeze(["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"]);
export const TUNING_MIDI = Object.freeze([40, 45, 50, 55, 59, 64]);
export const STRING_NAMES = Object.freeze(["E", "A", "D", "G", "B", "e"]);
export const POSITION_TARGETS = Object.freeze([0, 3, 5, 7, 9, 12]);
export const DIAGRAM_FRET_ROWS = 4;

const FLAT_ROOTS = new Set([3, 5, 8, 10]);
const LETTERS = Object.freeze(["C", "D", "E", "F", "G", "A", "B"]);
const NATURAL_PITCHES = Object.freeze({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 });

export const CHORD_CATEGORIES = Object.freeze([
  {
    id: "triads", name: "Triads", description: "Three-note foundations", chords: [
      { id: "major", name: "Major", suffix: "", intervals: [0, 4, 7], formula: ["1", "3", "5"], description: "The basic major triad: stable, open, and resolved." },
      { id: "minor", name: "Minor", suffix: "m", intervals: [0, 3, 7], formula: ["1", "b3", "5"], description: "A minor triad with a darker, more introspective center." },
      { id: "diminished", name: "Diminished", suffix: "dim", intervals: [0, 3, 6], formula: ["1", "b3", "b5"], description: "A tense, symmetrical triad built from two minor thirds." },
      { id: "augmented", name: "Augmented", suffix: "aug", intervals: [0, 4, 8], formula: ["1", "3", "#5"], description: "A bright, unsettled triad with a raised fifth." }
    ]
  },
  {
    id: "seventh", name: "Seventh Chords", description: "Triads with an added seventh", chords: [
      { id: "dominant7", name: "Dominant 7", suffix: "7", intervals: [0, 4, 7, 10], formula: ["1", "3", "5", "b7"], description: "A major triad with a flat seventh, carrying strong dominant tension." },
      { id: "major7", name: "Major 7", suffix: "maj7", intervals: [0, 4, 7, 11], formula: ["1", "3", "5", "7"], description: "A smooth major color with a warm, floating natural seventh." },
      { id: "minor7", name: "Minor 7", suffix: "m7", intervals: [0, 3, 7, 10], formula: ["1", "b3", "5", "b7"], description: "A relaxed minor sound common in soul, jazz, funk, and pop." },
      { id: "minorMajor7", name: "Minor Major 7", suffix: "m(maj7)", intervals: [0, 3, 7, 11], formula: ["1", "b3", "5", "7"], description: "A minor triad with a dramatic natural seventh." },
      { id: "diminished7", name: "Diminished 7", suffix: "dim7", intervals: [0, 3, 6, 9], formula: ["1", "b3", "b5", "bb7"], description: "A fully symmetrical diminished chord with intense movement." },
      { id: "halfDiminished7", name: "Half-Diminished 7", suffix: "m7b5", intervals: [0, 3, 6, 10], formula: ["1", "b3", "b5", "b7"], description: "A diminished triad with a minor seventh, often used in minor-key harmony." }
    ]
  },
  {
    id: "sixth-added", name: "Sixth & Added Tone", description: "Color without a dominant seventh", chords: [
      { id: "sixth", name: "Major 6", suffix: "6", intervals: [0, 4, 7, 9], formula: ["1", "3", "5", "6"], description: "A major triad colored by a sweet, consonant sixth." },
      { id: "minor6", name: "Minor 6", suffix: "m6", intervals: [0, 3, 7, 9], formula: ["1", "b3", "5", "6"], description: "A minor chord with a sophisticated natural sixth." },
      { id: "add9", name: "Add 9", suffix: "add9", intervals: [0, 2, 4, 7], formula: ["1", "2", "3", "5"], description: "A major triad with an added ninth and no seventh." },
      { id: "minorAdd9", name: "Minor Add 9", suffix: "m(add9)", intervals: [0, 2, 3, 7], formula: ["1", "2", "b3", "5"], description: "A minor triad with a spacious added ninth." },
      { id: "sixNine", name: "6 / 9", suffix: "6/9", intervals: [0, 2, 4, 7, 9], formula: ["1", "2", "3", "5", "6"], description: "A polished major sound combining the sixth and ninth." }
    ]
  },
  {
    id: "extended", name: "Extended Chords", description: "Ninths, elevenths, and thirteenths", chords: [
      { id: "ninth", name: "Dominant 9", suffix: "9", intervals: [0, 2, 4, 7, 10], formula: ["1", "3", "5", "b7", "9"], description: "A dominant seventh expanded with a colorful ninth." },
      { id: "major9", name: "Major 9", suffix: "maj9", intervals: [0, 2, 4, 7, 11], formula: ["1", "3", "5", "7", "9"], description: "A lush major seventh with an added ninth." },
      { id: "minor9", name: "Minor 9", suffix: "m9", intervals: [0, 2, 3, 7, 10], formula: ["1", "b3", "5", "b7", "9"], description: "A broad, mellow minor seventh with an added ninth." },
      { id: "eleventh", name: "Dominant 11", suffix: "11", intervals: [0, 2, 4, 5, 7, 10], formula: ["1", "3", "5", "b7", "9", "11"], description: "A dense dominant sound extending through the eleventh." },
      { id: "minor11", name: "Minor 11", suffix: "m11", intervals: [0, 2, 3, 5, 7, 10], formula: ["1", "b3", "5", "b7", "9", "11"], description: "An expansive minor sound often voiced without every chord tone." },
      { id: "thirteenth", name: "Dominant 13", suffix: "13", intervals: [0, 2, 4, 7, 9, 10], formula: ["1", "3", "5", "b7", "9", "13"], description: "A rich dominant chord whose characteristic color is the thirteenth." },
      { id: "major13", name: "Major 13", suffix: "maj13", intervals: [0, 2, 4, 7, 9, 11], formula: ["1", "3", "5", "7", "9", "13"], description: "A wide major color combining the natural seventh, ninth, and thirteenth." },
      { id: "minor13", name: "Minor 13", suffix: "m13", intervals: [0, 2, 3, 7, 9, 10], formula: ["1", "b3", "5", "b7", "9", "13"], description: "A soulful minor extension with a natural thirteenth." }
    ]
  },
  {
    id: "suspended-power", name: "Suspended & Power", description: "Open harmony and neutral thirds", chords: [
      { id: "sus2", name: "Suspended 2", suffix: "sus2", intervals: [0, 2, 7], formula: ["1", "2", "5"], description: "The third is replaced by the second for an open, unresolved sound." },
      { id: "sus4", name: "Suspended 4", suffix: "sus4", intervals: [0, 5, 7], formula: ["1", "4", "5"], description: "The third is replaced by the fourth, creating a classic suspension." },
      { id: "sevenSus4", name: "7 Sus 4", suffix: "7sus4", intervals: [0, 5, 7, 10], formula: ["1", "4", "5", "b7"], description: "A dominant seventh chord with the third suspended to the fourth." },
      { id: "power", name: "Power Chord", suffix: "5", intervals: [0, 7], formula: ["1", "5"], description: "Root and fifth only: direct, neutral, and ideal for distorted guitar." }
    ]
  },
  {
    id: "altered", name: "Altered Dominant", description: "Dominant tension with changed chord tones", chords: [
      { id: "sevenFlat5", name: "7 Flat 5", suffix: "7b5", intervals: [0, 4, 6, 10], formula: ["1", "3", "b5", "b7"], description: "A dominant seventh with a lowered fifth." },
      { id: "sevenSharp5", name: "7 Sharp 5", suffix: "7#5", intervals: [0, 4, 8, 10], formula: ["1", "3", "#5", "b7"], description: "A dominant seventh with a raised fifth." },
      { id: "sevenFlat9", name: "7 Flat 9", suffix: "7b9", intervals: [0, 1, 4, 7, 10], formula: ["1", "b9", "3", "5", "b7"], description: "A dominant seventh with a tense flat ninth." },
      { id: "sevenSharp9", name: "7 Sharp 9", suffix: "7#9", intervals: [0, 3, 4, 7, 10], formula: ["1", "#9", "3", "5", "b7"], description: "A dominant sound combining major and minor-third colors." },
      { id: "nineSus4", name: "9 Sus 4", suffix: "9sus4", intervals: [0, 2, 5, 7, 10], formula: ["1", "9", "4", "5", "b7"], description: "A dominant ninth with the third replaced by the fourth." },
      { id: "thirteenFlat9", name: "13 Flat 9", suffix: "13b9", intervals: [0, 1, 4, 7, 9, 10], formula: ["1", "b9", "3", "5", "13", "b7"], description: "A dense altered dominant combining a flat ninth and natural thirteenth." }
    ]
  }
].map(category => Object.freeze({
  ...category,
  chords: Object.freeze(category.chords.map(chord => Object.freeze({
    ...chord,
    intervals: Object.freeze(chord.intervals),
    formula: Object.freeze(chord.formula)
  })))
})));

export const CHORDS = Object.freeze(CHORD_CATEGORIES.flatMap(category =>
  category.chords.map(chord => Object.freeze({ ...chord, categoryId: category.id, categoryName: category.name }))
));

function noteNames(rootPitch) {
  return FLAT_ROOTS.has(Number(rootPitch)) ? NOTE_NAMES_FLAT : NOTE_NAMES_SHARP;
}

export function rootName(rootPitch) {
  return noteNames(rootPitch)[Number(rootPitch)];
}

export function pitchFromName(noteName) {
  const pitchMap = {
    c: 0, "b#": 0, "c#": 1, db: 1, d: 2, "d#": 3, eb: 3,
    e: 4, fb: 4, "e#": 5, f: 5, "f#": 6, gb: 6, g: 7,
    "g#": 8, ab: 8, a: 9, "a#": 10, bb: 10, b: 11, cb: 11
  };
  return pitchMap[String(noteName || "").trim().toLowerCase()] ?? null;
}

// Both names of a black-key root, e.g. "C#/Db".
export function rootButtonLabel(rootPitch) {
  const names = [NOTE_NAMES_SHARP[rootPitch], NOTE_NAMES_FLAT[rootPitch]];
  return names[0] === names[1] ? names[0] : names.join("/");
}

// Distance in semitones from the plain letter a chord tone is written on.
function accidentalDistance(rootText, pitch, degree) {
  const letter = LETTERS[(LETTERS.indexOf(rootText[0]) + Number(degree) - 1) % 7];
  const distance = (pitch - NATURAL_PITCHES[letter] + 12) % 12;
  return { letter, distance: distance > 6 ? distance - 12 : distance };
}

// The root name that spells this chord with the fewest accidentals: Dbmaj7 but
// C#m. Double accidentals and E#, B#, Cb, Fb count as harder to read.
export function preferredRootName(rootPitch, chord) {
  const pitch = Number(rootPitch);
  const cost = rootText => chord.formula.reduce((total, formula) => {
    const { letter, distance } = accidentalDistance(rootText, (pitch + degreeSemitones(formula)) % 12, formula.match(/\d+/)[0]);
    const size = Math.abs(distance);
    const unusual = ["E#", "B#", "Cb", "Fb"].includes(`${letter}${distance > 0 ? "#" : "b"}`) && size === 1;
    return total + (size > 1 ? 4 : size) + (unusual ? 1 : 0);
  }, 0);
  const usual = rootName(pitch);
  const other = [NOTE_NAMES_SHARP[pitch], NOTE_NAMES_FLAT[pitch]].find(name => name !== usual);
  return other && cost(other) < cost(usual) ? other : usual;
}

const DEGREE_SEMITONES = { 1: 0, 2: 2, 3: 4, 4: 5, 5: 7, 6: 9, 7: 11, 9: 2, 11: 5, 13: 9 };

function degreeSemitones(formula) {
  const match = String(formula || "").match(/^(bb|b|#)?(\d+)$/);
  if (!match || DEGREE_SEMITONES[match[2]] === undefined) return null;
  const shift = match[1] === "bb" ? -2 : match[1] === "b" ? -1 : match[1] === "#" ? 1 : 0;
  return (DEGREE_SEMITONES[match[2]] + shift + 12) % 12;
}

function chordIdFromSuffix(suffix) {
  const compact = String(suffix || "").replace(/[\s_-]/g, "");
  const lower = compact.toLowerCase();
  if (!compact || compact === "M") return "major";
  if (["M7", "Maj7", "MAJ7", "Δ7", "△7"].includes(compact)) return "major7";
  const aliases = {
    maj: "major", major: "major", m: "minor", min: "minor", "-": "minor",
    dim: "diminished", o: "diminished", aug: "augmented", "+": "augmented",
    7: "dominant7", dom7: "dominant7", maj7: "major7", major7: "major7", ma7: "major7",
    m7: "minor7", min7: "minor7", "-7": "minor7", mmaj7: "minorMajor7",
    "m(maj7)": "minorMajor7", mmajor7: "minorMajor7", minmaj7: "minorMajor7",
    dim7: "diminished7", o7: "diminished7", m7b5: "halfDiminished7", "ø": "halfDiminished7",
    "ø7": "halfDiminished7", halfdim7: "halfDiminished7", 6: "sixth", m6: "minor6",
    min6: "minor6", add9: "add9", madd9: "minorAdd9", "m(add9)": "minorAdd9",
    minadd9: "minorAdd9", "6/9": "sixNine", 69: "sixNine", 9: "ninth", maj9: "major9",
    major9: "major9", m9: "minor9", min9: "minor9", 11: "eleventh", m11: "minor11",
    min11: "minor11", 13: "thirteenth", maj13: "major13", major13: "major13",
    m13: "minor13", min13: "minor13", sus2: "sus2", sus4: "sus4", "7sus4": "sevenSus4",
    sus47: "sevenSus4", 5: "power", "7b5": "sevenFlat5", "7#5": "sevenSharp5",
    "7b9": "sevenFlat9", "7#9": "sevenSharp9", "9sus4": "nineSus4", "13b9": "thirteenFlat9"
  };
  return aliases[lower] || null;
}

export function parseChordSymbolInput(value) {
  const raw = String(value || "").trim();
  if (!raw || /\s/.test(raw)) return null;
  const match = raw.match(/^([A-Ga-g])([#b]?)(.*)$/);
  if (!match) return null;
  const rootText = `${match[1].toUpperCase()}${match[2] || ""}`;
  const pitch = pitchFromName(rootText);
  const chordId = chordIdFromSuffix(match[3]);
  const chord = CHORDS.find(item => item.id === chordId);
  return pitch === null || !chord ? null : { pitch, chord, rootText };
}

// A Scale Explorer scale that holds every tone of the chord: [scale id, how many
// semitones the scale's root sits above the chord's]. Some chords live inside a
// scale on another root, such as Cm7b5 in Db major. null: no scale on the site fits.
const RELATED_SCALES = Object.freeze({
  major: ["major", 0], major7: ["major", 0], major9: ["major", 0], major13: ["major", 0],
  sixth: ["major", 0], sixNine: ["major", 0], add9: ["major", 0], sus2: ["major", 0], sus4: ["major", 0], power: ["major", 0],
  minor: ["natural-minor", 0], minor7: ["natural-minor", 0], minor9: ["natural-minor", 0], minor11: ["natural-minor", 0], minorAdd9: ["natural-minor", 0],
  minor6: ["dorian", 0], minor13: ["dorian", 0],
  minorMajor7: ["harmonic-minor", 0],
  dominant7: ["mixolydian", 0], ninth: ["mixolydian", 0], eleventh: ["mixolydian", 0], thirteenth: ["mixolydian", 0],
  sevenSus4: ["mixolydian", 0], nineSus4: ["mixolydian", 0],
  diminished: ["major", 1], halfDiminished7: ["major", 1],
  diminished7: ["harmonic-minor", 1],
  sevenFlat9: ["harmonic-minor", 5], sevenSharp5: ["harmonic-minor", 5],
  augmented: ["harmonic-minor", 9],
  sevenFlat5: null, sevenSharp9: null, thirteenFlat9: null
});

export function relatedScale(rootPitch, chord) {
  const match = RELATED_SCALES[chord.id];
  if (!match) return null;
  const pitch = (Number(rootPitch) + match[1]) % 12;
  return { scaleId: match[0], rootPitch: pitch, rootName: rootName(pitch) };
}

export function relatedToolUrls(rootPitch, chord) {
  const scale = relatedScale(rootPitch, chord);
  const keyMode = chord.formula.includes("b3") ? "minor" : "major";
  return {
    scale: scale ? `scale.html?root=${encodeURIComponent(scale.rootName)}&type=${scale.scaleId}` : null,
    progressions: `chord-progressions.html?key=${encodeURIComponent(`${rootName(rootPitch)} ${keyMode}`)}`,
    fretboard: "fretboard-trainer.html"
  };
}

// The chord type a link asks for: m7, min7, minor7 and minor-7 all work.
function chordFromQuery(value) {
  const normalized = value.toLowerCase();
  const aliasId = chordIdFromSuffix(value);
  return CHORDS.find(item => item.id === aliasId)
    || CHORDS.find(item => item.id.toLowerCase() === normalized
      || item.suffix.toLowerCase() === normalized
      || item.name.toLowerCase().replace(/\s+/g, "-") === normalized);
}

// Reads ?root=Db&chord=maj7 or ?chord=Dbmaj7. rootText keeps the link's spelling,
// so Db does not open as C#. unread holds text that could not be understood.
export function readChordQuery(search = "") {
  const params = new URLSearchParams(search);
  const root = String(params.get("root") || "").trim().slice(0, 12);
  const chordText = String(params.get("chord") || "").trim().slice(0, 24);
  const state = { rootPitch: 0, chordId: CHORDS[0].id, rootText: null, unread: null };
  const pitch = root ? pitchFromName(root) : null;
  if (pitch !== null) {
    state.rootPitch = pitch;
    state.rootText = `${root[0].toUpperCase()}${root.slice(1).toLowerCase()}`;
  }
  const chord = chordText ? chordFromQuery(chordText) : null;
  const whole = chordText && !chord && !root ? parseChordSymbolInput(chordText) : null;
  if (chord) {
    state.chordId = chord.id;
  } else if (whole) {
    Object.assign(state, { rootPitch: whole.pitch, chordId: whole.chord.id, rootText: whole.rootText });
  }
  if ((root && pitch === null) || (chordText && !chord && !whole)) state.unread = `${state.rootText || root}${chordText}`;
  return state;
}
