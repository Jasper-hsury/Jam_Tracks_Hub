// Chord Lab: parses free-form chord symbols (Gmaj7add13, D/F#, G7alt …),
// searches the neck for playable voicings, and suggests simpler chords.
import { DIAGRAM_FRET_ROWS, pitchFromName, STRING_NAMES, TUNING_MIDI } from "./chordDictionary.mjs";
import { MOVABLE_SHAPES, OPEN_SHAPES } from "./standardShapes.mjs";

export { DIAGRAM_FRET_ROWS, STRING_NAMES, TUNING_MIDI };
export const LAB_POSITION_TARGETS = Object.freeze([0, 3, 5, 7, 9, 12]);
export const TOP_VOICING_COUNT = 5;

const LETTERS = Object.freeze(["C", "D", "E", "F", "G", "A", "B"]);
const NATURAL_PITCHES = Object.freeze({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 });
const MAX_FRET = 15;
const MAX_SPAN = 3;
const MAX_FINGERS = 4;
const OPEN_SHAPE_BONUS = 30;
const MOVABLE_SHAPE_BONUS = 20;
const DEGREE_STEPS = Object.freeze({ 1: 0, 2: 2, 3: 4, 4: 5, 5: 7, 6: 9, 7: 11, 9: 2, 11: 5, 13: 9 });
// A bass note outside the chord is named by its distance from the root.
const BASS_DEGREE_BY_SEMITONE = Object.freeze(["1", "b9", "9", "b3", "3", "11", "#11", "5", "b13", "13", "b7", "7"]);
const ROLE_ORDER = Object.freeze(["root", "third", "fifth", "sixth", "seventh", "tension", "bass"]);
// How much a shape loses when it leaves out a tone the chord names.
const MISSING_PENALTY = Object.freeze({ root: 16, third: 12, seventh: 10, fifth: 8 });
const voicingCache = new Map();

export const LAB_EXAMPLES = Object.freeze([
  { id: "seventh", examples: ["Cmaj7", "Dm7"] },
  { id: "add", examples: ["Gadd9", "Gmaj7add13"] },
  { id: "sus", examples: ["Dsus2", "A7sus4"] },
  { id: "extended", examples: ["Am11", "F13"] },
  { id: "altered", examples: ["Cmaj7#11", "E7b9b13"] },
  { id: "slash", examples: ["D/F#", "C/E"] },
  { id: "omit", examples: ["C7omit5", "G7(omit3)"] },
  { id: "alt", examples: ["G7alt"] },
  { id: "sixth", examples: ["Am6", "C6/9"] },
  { id: "minorMajor", examples: ["Am(maj7)"] },
  { id: "dimAug", examples: ["Bm7b5", "Caug"] }
]);

function semitoneForDegree(degree) {
  const match = String(degree).match(/^(bb|b|#)?(\d+)$/);
  if (!match || DEGREE_STEPS[match[2]] === undefined) return null;
  const shift = match[1] === "bb" ? -2 : match[1] === "b" ? -1 : match[1] === "#" ? 1 : 0;
  return (DEGREE_STEPS[match[2]] + shift + 12) % 12;
}

export function toneFamilyForRole(role, degree) {
  if (role === "root") return "root";
  if (role === "third") return ["3", "b3"].includes(degree) ? "third" : "extension";
  if (role === "fifth") return "fifth";
  if (role === "seventh") return "seventh";
  if (degree === "#9") return "third";
  return "extension";
}

function spellNote(rootLetter, rootPitch, degree, semitone) {
  const match = String(degree).match(/(\d+)$/);
  const pitch = (rootPitch + semitone) % 12;
  if (!match) return null;
  const letterIndex = (LETTERS.indexOf(rootLetter) + (Number(match[1]) - 1)) % 7;
  const letter = LETTERS[letterIndex];
  let distance = (pitch - NATURAL_PITCHES[letter] + 12) % 12;
  if (distance > 6) distance -= 12;
  if (Math.abs(distance) > 2) return null;
  return `${letter}${distance > 0 ? "#".repeat(distance) : "b".repeat(-distance)}`;
}

function fallbackNoteName(pitch, preferFlats) {
  const sharp = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  const flat = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
  return (preferFlats ? flat : sharp)[((pitch % 12) + 12) % 12];
}

function normalizeSymbol(value) {
  return String(value || "")
    .trim()
    .replace(/\s+/g, "")
    .replace(/♯/g, "#")
    .replace(/♭/g, "b")
    .replace(/[−–—]/g, "-")
    .replace(/[øØ]7?/g, "m7b5")
    .replace(/°7/g, "dim7")
    .replace(/°/g, "dim")
    .replace(/[Δ∆△](?=\d)/g, "maj")
    .replace(/[Δ∆△]/g, "maj7");
}

function parseNote(text) {
  const match = String(text || "").match(/^([A-Ga-g])(#|b)?$/);
  if (!match) return null;
  const name = `${match[1].toUpperCase()}${match[2] || ""}`;
  const pitch = pitchFromName(name);
  return pitch === null ? null : { name, letter: match[1].toUpperCase(), pitch };
}

function fail(code, detail = "") {
  return { ok: false, error: { code, detail } };
}

// Parses the quality/extension text after the root into a chord "spec".
function parseQuality(text) {
  let rest = text;
  const spec = {
    third: "major", fifth: "5", seventh: null, sixth: false, top: null,
    sus: null, power: false, adds: [], alterations: [], omits: [], alt: false
  };
  const take = pattern => {
    const match = rest.match(pattern);
    if (!match) return null;
    rest = rest.slice(match[0].length);
    return match;
  };

  // C5 and a chord that already has an altered fifth (Cm7b5#5) keep both fifths.
  const addFifth = degree => {
    if (!spec.power && ["5", degree].includes(spec.fifth)) spec.fifth = degree;
    else spec.alterations.push(degree);
  };

  // A capital M before or after a number is "maj" anywhere (CaugM7, C7M).
  rest = rest.replace(/^M(?=\d)|(?<![A-Z])M(?=7|9|11|13)/g, "maj").replace(/7M(?![A-Za-z])/, "maj7").replace(/^M$/, "");
  rest = rest.toLowerCase().replace(/(omit|no)([35])[,/]?([35])/g, "$1$2$1$3")
    .replace(/[(),[\]{}]/g, "").replace(/6\/9/g, "69")
    .replace(/half-?dim(?:inished)?7?/, "m7b5").replace(/diminished/g, "dim").replace(/augmented/g, "aug")
    .replace(/suspended/g, "sus").replace(/added/g, "add").replace(/flat/g, "b").replace(/sharp/g, "#")
    .replace(/major/g, "maj").replace(/minor/g, "m")
    .replace(/^dom(?:inant)?(?=\d)/, "")
    // In C7/9 the slash stacks a tension; it does not name a bass note.
    .replace(/(\d|sus)\/(?=[b#]?(?:5|9|11|13))/g, "$1")
    .replace(/sus(?:2\/?4|4\/?2|2sus4|4sus2)/, "sus24");

  if (take(/^(?:mmaj|minmaj|m\/maj|-maj|mma|mm(?=7|9|11|13))/)) {
    spec.third = "minor";
    spec.seventh = "7";
  } else if (take(/^(?:maj|ma)(?=\d)(?!6)/)) {
    spec.seventh = "7";
  } else if (take(/^(?:major|maj)(?!\d)|^(?:maj|ma)(?=6)/)) {
    // Cmaj6 is C6: "maj" names the triad there, not a major seventh.
    spec.seventh = null;
  } else if (take(/^(?:min|mi|m|-)/)) {
    spec.third = "minor";
  } else if (take(/^(?:dim|o(?!mit))/)) {
    spec.third = "minor";
    spec.fifth = "b5";
    spec.diminished = true;
  } else if (take(/^(?:aug|\+)/)) {
    spec.fifth = "#5";
  }

  const number = take(/^(13|11|69|9|7|6|5)/);
  if (number) {
    const value = number[1];
    if (value === "5" && spec.third === "major" && !spec.seventh && spec.fifth === "5") {
      spec.power = true;
    } else if (value === "6") {
      spec.sixth = true;
    } else if (value === "69") {
      spec.sixth = true;
      spec.adds.push("9");
    } else if (value === "5") {
      return null;
    } else {
      if (spec.diminished && !spec.seventh) spec.seventh = "bb7";
      if (!spec.seventh) spec.seventh = "b7";
      spec.top = value === "7" ? null : value;
    }
  }

  while (rest.length) {
    let match;
    if ((match = take(/^sus(24|2|4)?/))) {
      const degree = match[1] || "4";
      spec.sus = spec.sus && spec.sus !== degree ? "24" : degree;
    } else if ((match = take(/^add(b|#)?(2|4|6|9|11|13)/)) || (match = take(/^add(b)?(3)/))) {
      spec.adds.push(`${match[1] || ""}${match[2]}`);
    } else if ((match = take(/^add(b|#)5/))) {
      spec.alterations.push(`${match[1]}5`);
    } else if (take(/^addb7/)) {
      spec.seventh = "b7";
    } else if (take(/^add(?=maj7)/)) {
      // "addmaj7" adds the seventh that the next round reads.
    } else if ((match = take(/^(?:omit|no)(3|5|7|9|11|13)/))) {
      spec.omits.push(match[1]);
    } else if (take(/^alt(?:ered)?/)) {
      spec.alt = true;
      if (!spec.seventh) spec.seventh = "b7";
    } else if ((match = take(/^(b|#|\+|-)(5|9|11|13)/))) {
      const accidental = match[1] === "+" ? "#" : match[1] === "-" ? "b" : match[1];
      if (match[2] === "5") addFifth(`${accidental}5`);
      else spec.alterations.push(`${accidental}${match[2]}`);
    } else if ((match = take(/^(b2|#2|#4)/))) {
      spec.alterations.push({ b2: "b9", "#2": "#9", "#4": "#11" }[match[1]]);
    } else if (take(/^b6/)) {
      spec.adds.push("b6");
    } else if (take(/^\+/)) {
      addFifth("#5");
    } else if ((match = take(/^(?:maj|ma)(7|9|11|13)/))) {
      spec.seventh = "7";
      if (match[1] !== "7") spec.top = match[1];
    } else if ((match = take(/^(13|11|9|7|6)/))) {
      if (match[1] === "7") {
        if (!spec.seventh) spec.seventh = spec.diminished ? "bb7" : "b7";
      } else if (match[1] === "6") {
        spec.sixth = true;
      } else {
        spec.adds.push(match[1]);
      }
    } else {
      return null;
    }
  }
  return spec;
}

function addTone(tones, tone) {
  const semitone = semitoneForDegree(tone.degree);
  if (semitone === null) return;
  const existing = tones.find(item => item.semitone === semitone);
  if (existing) {
    existing.required = existing.required || tone.required;
    if (tone.group) existing.group = tone.group;
    return;
  }
  tones.push({ ...tone, semitone });
}

function buildTones(spec) {
  const tones = [];
  addTone(tones, { degree: "1", role: "root", required: true });
  // An altered ninth, eleventh or thirteenth replaces the natural one that the
  // number implies: C13b9 has Db and no D, C11#11 has F# and no F.
  const natural = degree => !spec.alterations.some(altered => altered.slice(1) === degree);
  const dominantEleven = spec.top === "11" && spec.third === "major" && !spec.sus && natural("11");
  if (spec.sus) {
    [...spec.sus].forEach(degree => addTone(tones, { degree, role: "third", required: true }));
  } else if (!spec.power && !spec.omits.includes("3")) {
    addTone(tones, { degree: spec.third === "minor" ? "b3" : "3", role: "third", required: !dominantEleven });
  }
  // omit5 drops the plain fifth; a fifth named on its own (b5) stays.
  const alteredFifth = spec.fifth !== "5";
  const namedFifth = spec.power || alteredFifth;
  if (alteredFifth || !spec.omits.includes("5") && (spec.power || !spec.alt)) {
    addTone(tones, { degree: spec.fifth, role: "fifth", required: namedFifth });
  }
  if (spec.sixth) addTone(tones, { degree: "6", role: "sixth", required: true });
  if (spec.seventh) addTone(tones, { degree: spec.seventh, role: "seventh", required: true });
  if (["9", "11", "13"].includes(spec.top) && natural("9")) {
    addTone(tones, { degree: "9", role: "tension", required: spec.top === "9" });
  }
  if ((spec.top === "11" || spec.top === "13" && spec.third === "minor") && natural("11")) {
    addTone(tones, { degree: "11", role: "tension", required: spec.top === "11" });
  }
  if (spec.top === "13" && natural("13")) addTone(tones, { degree: "13", role: "tension", required: true });
  spec.adds.forEach(degree => addTone(tones, { degree, role: { 6: "sixth", 3: "third", b3: "third" }[degree] || "tension", required: true }));
  spec.alterations.forEach(degree => addTone(tones, { degree, role: degree.endsWith("5") ? "fifth" : "tension", required: true }));
  if (spec.alt) {
    ["b9", "#9", "b5", "#5"].forEach(degree => addTone(tones, { degree, role: degree.endsWith("5") ? "fifth" : "tension", required: false, group: "alt" }));
  }
  // C13no11, C9omit7: leave out the plain tone of that number.
  return tones.filter(tone => tone.role === "seventh" ? !spec.omits.includes("7") : !(tone.role === "tension" && spec.omits.includes(tone.degree)));
}

// The quality "core" used to name simplified chords (maj7, m7b5, 7sus4 …).
function coreSuffix(spec, overrides = {}) {
  const s = { ...spec, ...overrides };
  if (s.power) return "5";
  if (s.sus) return `${s.seventh === "b7" ? "7" : s.seventh === "7" ? "maj7" : ""}sus${s.sus}`;
  if (s.third === "minor") {
    if (s.fifth === "b5") return s.seventh === "bb7" ? "dim7" : s.seventh === "b7" ? "m7b5" : "dim";
    if (s.seventh === "7") return "m(maj7)";
    if (s.seventh === "b7") return "m7";
    return s.sixth ? "m6" : "m";
  }
  if (s.fifth === "#5") return s.seventh === "b7" ? "7#5" : s.seventh === "7" ? "maj7#5" : "aug";
  if (s.fifth === "b5" && s.seventh === "b7") return "7b5";
  if (s.seventh === "7") return "maj7";
  if (s.seventh === "b7") return "7";
  return s.sixth ? "6" : "";
}

export function parseLabChord(value) {
  const symbol = normalizeSymbol(value);
  if (!symbol) return fail("empty");
  const rootMatch = symbol.match(/^([A-Ga-g])(#|b)?/);
  if (!rootMatch) return fail("root");
  const root = parseNote(rootMatch[0]);
  let rest = symbol.slice(rootMatch[0].length);
  let bass = null;
  const slash = rest.match(/\/([A-Ga-g](?:#|b)?)$/);
  if (slash) {
    bass = parseNote(slash[1]);
    rest = rest.slice(0, -slash[0].length);
  }
  const spec = parseQuality(rest);
  if (!spec) return fail("quality", rest);

  const tones = buildTones(spec);
  const preferFlats = root.name.includes("b") || ["F"].includes(root.name);
  tones.forEach(tone => {
    tone.note = spellNote(root.letter, root.pitch, tone.degree, tone.semitone) || fallbackNoteName(root.pitch + tone.semitone, preferFlats);
    tone.label = tone.degree === "1" ? "R" : tone.degree;
    tone.family = toneFamilyForRole(tone.role, tone.degree);
  });

  let bassSemitone = null;
  if (bass) {
    bassSemitone = (bass.pitch - root.pitch + 12) % 12;
    if (bassSemitone === 0) {
      bass = null;
      bassSemitone = null;
    } else if (!tones.some(tone => tone.semitone === bassSemitone)) {
      const degree = BASS_DEGREE_BY_SEMITONE[bassSemitone];
      tones.push({
        degree, semitone: bassSemitone, role: "bass", required: true, label: degree,
        note: bass.name, family: "extension"
      });
    } else {
      const tone = tones.find(item => item.semitone === bassSemitone);
      tone.required = true;
      tone.note = bass.name;
    }
  }

  tones.sort((a, b) => ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role)
    || (Number(a.degree.replace(/\D/g, "")) - Number(b.degree.replace(/\D/g, ""))));

  const rootText = root.name;
  const display = `${rootText}${symbol.slice(rootMatch[0].length, symbol.length - (slash ? slash[0].length : 0))}${bass ? `/${bass.name}` : ""}`;
  const seventhOrMore = Boolean(spec.seventh) || spec.sixth;
  return {
    ok: true,
    chord: Object.freeze({
      symbol: display,
      rootName: rootText,
      rootLetter: root.letter,
      rootPitch: root.pitch,
      bassName: bass?.name || null,
      bassSemitone,
      spec: Object.freeze({ ...spec, adds: [...spec.adds], alterations: [...spec.alterations], omits: [...spec.omits] }),
      tones: Object.freeze(tones.map(tone => Object.freeze(tone))),
      allowRootless: !bass && !spec.power && seventhOrMore && tones.length >= 4,
      key: `${root.pitch}|${bassSemitone ?? ""}|${tones.map(tone => `${tone.semitone}${tone.required ? "!" : ""}${tone.group || ""}`).join(",")}`
    })
  };
}

export function toneForSemitone(chord, semitone) {
  return chord.tones.find(tone => tone.semitone === ((semitone % 12) + 12) % 12) || null;
}

export function toneForString(chord, stringIndex, fret) {
  if (fret < 0) return null;
  return toneForSemitone(chord, TUNING_MIDI[stringIndex] + fret - chord.rootPitch);
}

// Strings beside each other on one fret at the treble end of a shape, such as
// the 3-3-3 in C9 (x32333), lie flat under one finger.
function trebleBarreSize(frets, minimum) {
  let last = frets.length - 1;
  while (last >= 0 && frets[last] < 0) last -= 1;
  if (last < 0 || frets[last] <= minimum) return 1;
  let size = 1;
  while (frets[last - size] === frets[last]) size += 1;
  return size;
}

function fingerCount(frets) {
  const fretted = frets.map((fret, index) => ({ fret, index })).filter(item => item.fret > 0);
  if (!fretted.length) return 0;
  const minimum = Math.min(...fretted.map(item => item.fret));
  const count = fretted.length - (trebleBarreSize(frets, minimum) - 1);
  const atMinimum = fretted.filter(item => item.fret === minimum);
  if (atMinimum.length < 2) return count;
  const from = atMinimum[0].index;
  const to = atMinimum[atMinimum.length - 1].index;
  // One finger can barre the lowest fret when nothing between needs to ring open.
  const barreable = frets.slice(from, to + 1).every(fret => fret < 0 || fret >= minimum);
  return barreable ? count - atMinimum.length + 1 : count;
}

export function voicingPosition(frets) {
  const fretted = frets.filter(fret => fret > 0);
  return fretted.length ? Math.min(...fretted) : 0;
}

export function diagramBaseFret(frets) {
  const fretted = frets.filter(fret => fret > 0);
  return !fretted.length || Math.max(...fretted) <= DIAGRAM_FRET_ROWS ? 1 : Math.min(...fretted);
}

// missingAllowed: how many named tones the shape may leave out.
function evaluateVoicing(chord, frets, missingAllowed = 0) {
  const sounding = [];
  frets.forEach((fret, index) => { if (fret >= 0) sounding.push({ fret, index, midi: TUNING_MIDI[index] + fret }); });
  const minimumNotes = chord.tones.length <= 2 ? 2 : 3;
  if (sounding.length < minimumNotes) return null;
  const first = sounding[0].index;
  const last = sounding[sounding.length - 1].index;
  let interiorMutes = 0;
  for (let index = first; index <= last; index += 1) if (frets[index] < 0) interiorMutes += 1;
  if (interiorMutes > 1) return null;

  const fretted = sounding.filter(item => item.fret > 0).map(item => item.fret);
  const minimum = fretted.length ? Math.min(...fretted) : 0;
  const maximum = fretted.length ? Math.max(...fretted) : 0;
  const span = fretted.length ? maximum - minimum : 0;
  if (span > MAX_SPAN) return null;
  const openCount = sounding.filter(item => item.fret === 0).length;
  if (openCount && maximum > 7) return null;
  const fingers = fingerCount(frets);
  if (fingers > MAX_FINGERS) return null;

  const tones = [];
  for (let position = 0; position < sounding.length; position += 1) {
    const item = sounding[position];
    const semitone = ((item.midi - chord.rootPitch) % 12 + 12) % 12;
    const tone = toneForSemitone(chord, semitone);
    if (!tone) return null;
    if (tone.role === "bass" && position !== 0) return null;
    tones.push(tone);
  }

  const bassTone = tones[0];
  const present = new Set(tones.map(tone => tone.semitone));
  const hasRoot = present.has(0);
  let rootless = false;
  if (chord.bassSemitone !== null) {
    if (bassTone.semitone !== chord.bassSemitone || !hasRoot) return null;
  } else if (bassTone.semitone !== 0) {
    if (hasRoot || !chord.allowRootless) return null;
    rootless = true;
  }
  const missingRequired = chord.tones.filter(tone => tone.required && !present.has(tone.semitone)
    && !(rootless && tone.role === "root"));
  if (missingRequired.length > missingAllowed) return null;
  const groups = new Set(chord.tones.filter(tone => tone.group).map(tone => tone.group));
  for (const group of groups) {
    if (!chord.tones.some(tone => tone.group === group && present.has(tone.semitone))) return null;
  }
  // Rootless shapes are closed, mid-neck grips: no open strings, nothing on the low E.
  if (rootless && (present.size < 3 || openCount || first === 0)) return null;

  const lowInterval = sounding.length > 1 ? sounding[1].midi - sounding[0].midi : 12;
  // A whole step this low sounds muddy, unless a slash chord asks for that bass (Am/G).
  if (sounding[0].midi < 50 && lowInterval < (chord.bassSemitone === null ? 3 : 2)) return null;

  const optional = chord.tones.filter(tone => !tone.required && present.has(tone.semitone));
  const doublings = sounding.length - present.size;
  const averageFret = fretted.length ? fretted.reduce((sum, fret) => sum + fret, 0) / fretted.length : 0;
  const color = colorTone(chord);
  const topTone = tones[tones.length - 1];
  let score = 100;
  score += optional.reduce((sum, tone) => sum + (tone.role === "fifth" && !tone.group ? 2 : 4), 0);
  score += rootless ? -8 : 6;
  score -= missingRequired.reduce((sum, tone) => sum + (MISSING_PENALTY[tone.role] || 6), 0);
  score -= 2 * Math.max(0, fingers - 2);
  score -= 2 * span;
  score -= 5 * interiorMutes;
  score -= 0.35 * averageFret;
  score += minimum <= 4 ? 1.5 * openCount : 0;
  score += 3 * sounding.length;
  score -= 0.5 * doublings;
  if (sounding.length === 3 && chord.tones.length >= 3) score -= 4;
  if (color && topTone.semitone === color.semitone) score += 4;
  if (sounding[0].midi < 48 && lowInterval < 5) score -= 4;
  if (sounding[sounding.length - 1].midi < 57) score -= 4;
  if (span === 3 && fingers === 4) score -= 2;

  const difficulty = fingers * 2 + span * 1.5 + interiorMutes * 1.5 + (fingers < fretted.length ? 1.5 : 0) + (minimum > 7 ? 0.5 : 0);
  return Object.freeze({
    frets: Object.freeze([...frets]),
    score: Math.round(score * 10) / 10,
    difficulty,
    fingers,
    span: fretted.length ? span + 1 : 0,
    noteCount: fretted.length,
    position: minimum,
    hasOpen: openCount > 0,
    rootless,
    bassString: first,
    present: Object.freeze([...present]),
    labels: Object.freeze(tones.map(tone => tone.label)),
    missing: Object.freeze(missingRequired)
  });
}

// The tone that gives the chord its name: the highest tension, else the 7th/6th.
function colorTone(chord) {
  const ranked = ["tension", "sixth", "seventh"];
  for (const role of ranked) {
    const candidates = chord.tones.filter(tone => tone.role === role && tone.required);
    if (candidates.length) return candidates[candidates.length - 1];
  }
  return null;
}

function shapeFrets(text) {
  return [...text].map(character => character === "x" ? -1 : Number(character));
}

// The part of a chord key that does not depend on the root.
function qualityKey(chord) {
  return chord.key.slice(chord.key.indexOf("|"));
}

let standardShapes = null;
function standardShapeIndex() {
  if (!standardShapes) {
    const index = (shapes, symbolFor, keyFor) => new Map(Object.entries(shapes)
      .map(([name, list]) => [keyFor(parseLabChord(symbolFor(name)).chord), list.map(shapeFrets)]));
    standardShapes = {
      open: index(OPEN_SHAPES, name => name, chord => chord.key),
      movable: index(MOVABLE_SHAPES, suffix => `C${suffix}`, qualityKey)
    };
  }
  return standardShapes;
}

// Score bonus by shape for the customary grips of this chord.
function standardShapeBonuses(chord) {
  const { open, movable } = standardShapeIndex();
  const bonuses = new Map();
  (movable.get(qualityKey(chord)) || []).forEach(frets => {
    const bass = frets.findIndex(fret => fret >= 0);
    const shift = (chord.rootPitch - TUNING_MIDI[bass] - frets[bass] + 120) % 12;
    bonuses.set(frets.map(fret => fret < 0 ? -1 : fret + shift).join(","), MOVABLE_SHAPE_BONUS);
  });
  (open.get(chord.key) || []).forEach(frets => bonuses.set(frets.join(","), OPEN_SHAPE_BONUS));
  return bonuses;
}

function searchVoicings(chord, missingAllowed) {
  const allowed = new Set(chord.tones.map(tone => (chord.rootPitch + tone.semitone) % 12));
  const results = new Map();
  const bonuses = standardShapeBonuses(chord);
  for (let start = 1; start <= MAX_FRET - MAX_SPAN; start += 1) {
    const options = TUNING_MIDI.map(open => {
      const list = [-1];
      if (allowed.has(open % 12)) list.push(0);
      for (let fret = start; fret <= start + MAX_SPAN; fret += 1) {
        if (allowed.has((open + fret) % 12)) list.push(fret);
      }
      return list;
    });
    const current = Array(6).fill(-1);
    (function search(stringIndex) {
      if (stringIndex === 6) {
        const key = current.join(",");
        if (results.has(key)) return;
        const voicing = evaluateVoicing(chord, current, missingAllowed);
        const bonus = bonuses.get(key);
        if (voicing) results.set(key, bonus ? Object.freeze({ ...voicing, score: voicing.score + bonus, standard: true }) : voicing);
        return;
      }
      options[stringIndex].forEach(fret => {
        current[stringIndex] = fret;
        search(stringIndex + 1);
      });
    })(0);
  }
  return [...results.values()]
    .filter(voicing => voicing.standard || !isRedundant(voicing, results))
    .sort((a, b) => b.score - a.score || a.position - b.position);
}

// Playable shapes, best first. A chord with more notes than one hand can hold
// (D6/9(b9,#9)) gets the shapes that leave out as few named tones as possible.
export function generateLabVoicings(chord) {
  if (voicingCache.has(chord.key)) return voicingCache.get(chord.key);
  let found = [];
  for (let missing = 0; !found.length && missing < chord.tones.length; missing += 1) found = searchVoicings(chord, missing);
  const frozen = Object.freeze(found);
  voicingCache.set(chord.key, frozen);
  return frozen;
}

// Drops an open-string shape when adding one more ringing open string gives the
// same shape with a better score, so the list is not padded with near-duplicates.
// Closed shapes always stay: players move them along the neck, so a shape must
// not vanish in the few keys where an open string happens to fit.
function isRedundant(voicing, results) {
  if (!voicing.hasOpen) return false;
  return voicing.frets.some((fret, index) => {
    if (fret !== -1) return false;
    const fuller = [...voicing.frets];
    fuller[index] = 0;
    const other = results.get(fuller.join(","));
    return other && other.score > voicing.score && other.rootless === voicing.rootless;
  });
}

function similar(a, b) {
  return a.bassString === b.bassString && Math.abs(a.position - b.position) <= 2 && a.rootless === b.rootless;
}

function diversify(list, count, maxRootless = count) {
  const chosen = [];
  const rootlessCount = () => chosen.filter(voicing => voicing.rootless).length;
  // Pass 1: varied shapes; pass 2: any shape; both keep the rootless limit.
  [true, false].forEach(varied => list.forEach(voicing => {
    if (chosen.length >= count || chosen.includes(voicing)) return;
    if (varied && chosen.some(other => similar(other, voicing))) return;
    if (voicing.rootless && rootlessCount() >= maxRootless) return;
    chosen.push(voicing);
  }));
  return chosen;
}

export function rankLabVoicings(voicings, { near = "best", rootMode = "all" } = {}) {
  let list = voicings;
  if (rootMode === "root") list = list.filter(voicing => !voicing.rootless);
  if (rootMode === "rootless") list = list.filter(voicing => voicing.rootless);
  const maxRootless = rootMode === "rootless" ? TOP_VOICING_COUNT : 1;
  let top;
  if (near !== "best") {
    const target = Number(near);
    const distance = voicing => target === 0
      ? (voicing.hasOpen ? 0 : voicing.position)
      : Math.abs((voicing.hasOpen && voicing.position <= 4 ? 0 : voicing.position) - target);
    list = [...list].sort((a, b) => distance(a) - distance(b) || b.score - a.score);
    // Vary the shapes near the chosen fret first; only then reach further away.
    // Varied shapes around the chosen fret first, then the next closest ones.
    top = diversify(list.filter(voicing => distance(voicing) <= 2), TOP_VOICING_COUNT, maxRootless);
    const rootlessCount = () => top.filter(voicing => voicing.rootless).length;
    [true, false].forEach(limitRootless => list.forEach(voicing => {
      if (top.length >= TOP_VOICING_COUNT || top.includes(voicing)) return;
      if (limitRootless && voicing.rootless && rootlessCount() >= maxRootless) return;
      top.push(voicing);
    }));
  } else {
    top = diversify(list, TOP_VOICING_COUNT, maxRootless);
  }
  if (near === "best" && rootMode === "all" && top.length === TOP_VOICING_COUNT && !top.some(voicing => voicing.rootless)) {
    const rootless = list.find(voicing => voicing.rootless);
    if (rootless) top[top.length - 1] = rootless;
  }
  const rest = list.filter(voicing => !top.includes(voicing));
  return { top, all: [...top, ...rest] };
}

function easiest(voicings, limit = 8) {
  const rooted = voicings.filter(voicing => !voicing.rootless);
  const pool = rooted.slice(0, limit);
  const full = pool.filter(voicing => voicing.labels.length >= 4);
  return [...(full.length ? full : pool)].sort((a, b) => a.difficulty - b.difficulty || b.score - a.score)[0] || null;
}

function toneDiff(from, to) {
  const changes = [];
  const removed = from.tones.filter(tone => tone.role !== "bass" && !to.tones.some(other => other.semitone === tone.semitone));
  const added = to.tones.filter(tone => tone.required && !from.tones.some(other => other.semitone === tone.semitone));
  const removedLeft = [...removed];
  const addedLeft = [...added];
  ["third", "fifth", "seventh"].forEach(role => {
    const before = removedLeft.find(tone => tone.role === role);
    const after = addedLeft.find(tone => tone.role === role);
    if (before && after) {
      changes.push({ type: "replace", from: before, to: after });
      removedLeft.splice(removedLeft.indexOf(before), 1);
      addedLeft.splice(addedLeft.indexOf(after), 1);
    }
  });
  removedLeft.forEach(tone => changes.push({ type: "remove", tone }));
  addedLeft.forEach(tone => changes.push({ type: "add", tone }));
  if (from.bassName && !to.bassName) changes.push({ type: "dropBass", note: from.bassName });
  return changes;
}

function variantSymbols(chord) {
  const spec = chord.spec;
  const root = chord.rootName;
  const core = coreSuffix(spec);
  const close = [];
  const color = [];
  const hasExtras = spec.top || spec.adds.length || spec.alterations.length || spec.alt || spec.sixth && spec.seventh;
  if (chord.bassName) close.push(`${root}${chord.symbol.slice(root.length, chord.symbol.lastIndexOf("/"))}`);
  if (spec.seventh === "7" && (spec.top === "13" || spec.adds.includes("13") || spec.adds.includes("6"))) {
    close.push(`${root}${spec.third === "minor" ? "m6" : "6"}`);
  }
  if (spec.alt) close.push(`${root}7#9`);
  if (hasExtras) close.push(`${root}${core}`);
  if (spec.seventh && spec.top === "9" && !spec.alterations.length && !spec.sus && spec.fifth === "5") {
    close.push(`${root}${spec.third === "minor" ? "m(add9)" : "add9"}`);
  }
  // A plain sixth or seventh chord comes down to its triad.
  const plain = !hasExtras && !spec.alt && !chord.bassName && !spec.sus && !spec.omits.length;
  if (plain && (spec.seventh || spec.sixth) && spec.fifth === "5") close.push(`${root}${spec.third === "minor" ? "m" : ""}`);
  if (plain && spec.third === "minor" && spec.fifth === "b5" && spec.seventh === "b7") close.push(`${root}dim`);
  if (spec.third === "minor" && spec.seventh === "7") close.push(`${root}m`);
  if (spec.diminished && spec.seventh === "bb7") close.push(`${root}dim`);

  if (spec.third === "minor" && spec.seventh === "7") color.push(`${root}m7`);
  if (spec.fifth === "b5" && spec.third === "minor") color.push(`${root}${spec.seventh ? "m7" : "m"}`);
  if (spec.fifth === "#5" && !spec.seventh) color.push(root);
  if (!spec.sus && !spec.power && spec.fifth === "5") {
    color.push(`${root}${spec.seventh === "b7" ? "7sus4" : "sus4"}`);
    if (!spec.seventh) color.push(`${root}sus2`);
  }
  return { close, color };
}

function variantEntry(chord, symbol, tier) {
  const parsed = parseLabChord(symbol);
  if (!parsed.ok || parsed.chord.key === chord.key) return null;
  const voicing = easiest(generateLabVoicings(parsed.chord));
  if (!voicing) return null;
  return { tier, symbol: parsed.chord.symbol, chord: parsed.chord, voicing, changes: toneDiff(chord, parsed.chord) };
}

// Three tiers: (1) the same chord with fewer notes, (2) a close relative,
// (3) an easier chord whose color changes.
export function simplifyLabChord(chord, voicings = generateLabVoicings(chord)) {
  const best = voicings[0];
  const tiers = [];
  if (best) {
    const easier = [...voicings]
      .filter(voicing => voicing.difficulty < best.difficulty
        || (voicing.rootless && !best.rootless && voicing.difficulty <= best.difficulty))
      .sort((a, b) => b.score - a.score || a.difficulty - b.difficulty);
    const picks = [];
    const omittedKey = voicing => chord.tones.filter(tone => !voicing.present.includes(tone.semitone)).map(tone => tone.degree).join(",");
    easier.forEach(voicing => {
      if (picks.length < 2 && !picks.some(pick => omittedKey(pick) === omittedKey(voicing))) picks.push(voicing);
    });
    if (picks.length) {
      tiers.push({
        tier: 1,
        items: picks.map(voicing => ({
          tier: 1, symbol: chord.symbol, chord, voicing,
          changes: chord.tones.filter(tone => !voicing.present.includes(tone.semitone)).map(tone => ({ type: "omit", tone }))
        }))
      });
    }
  }
  const seen = new Set([chord.key]);
  const { close, color } = variantSymbols(chord);
  [[2, close], [3, color]].forEach(([tier, symbols]) => {
    const items = [];
    symbols.forEach(symbol => {
      if (items.length >= 2) return;
      const entry = variantEntry(chord, symbol, tier);
      if (!entry || seen.has(entry.chord.key)) return;
      seen.add(entry.chord.key);
      items.push(entry);
    });
    if (items.length) tiers.push({ tier, items });
  });
  return tiers;
}

export function fretsText(frets) {
  return frets.map(fret => fret < 0 ? "x" : String(fret)).join(" ");
}

export function labToolUrl(symbol) {
  return `chord-lab.html?chord=${encodeURIComponent(symbol)}`;
}

export function initialLabChord(search = "", fallback = "Gmaj7add13") {
  // Unreadable text is kept, so the page can say so instead of showing another chord.
  return String(new URLSearchParams(search).get("chord") || "").trim().slice(0, 40) || fallback;
}
