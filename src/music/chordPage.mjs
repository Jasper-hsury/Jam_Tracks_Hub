// What the Chord Dictionary page shows around a chord: its type button, the same
// chord on another root, its inversions, the shape filters and the chord a link asks for.
import { CHORD_CATEGORIES, CHORDS, preferredRootName, readChordQuery, relatedScale, relatedToolUrls, rootName } from "./chordDictionary.mjs";
import { parseLabChord } from "./chordLab.mjs";

export const DEFAULT_CHORD = "Cmaj7";
export const LOWEST_STRINGS = Object.freeze([6, 5, 4]);
export const BEST_SHAPES = 5;
const FILTERED_SHAPES = 10;
const MORE_SHAPES = 20;
const INVERSION_ROLES = ["third", "fifth", "seventh"];

const MORE_TYPES = [
  { id: "altered7", suffix: "7alt" },
  { id: "major7Sharp11", suffix: "maj7#11" },
  { id: "major7Add13", suffix: "maj7add13" },
  { id: "sevenFlat9Flat13", suffix: "7b9b13" },
  { id: "add11", suffix: "add11" }
];

export const CHORD_TYPES = Object.freeze([
  ...CHORDS.map(chord => ({ id: chord.id, suffix: chord.suffix, categoryId: chord.categoryId })),
  ...MORE_TYPES.map(type => ({ ...type, categoryId: "more" }))
].map(Object.freeze));
export const TYPE_CATEGORIES = Object.freeze([...CHORD_CATEGORIES.map(category => category.id), "more"]);

export function readChord(text) {
  const result = parseLabChord(text);
  return result.ok ? result.chord : null;
}

// The part of the symbol after the root, without a slash bass: "maj7" in Cmaj7/E.
function qualityText(chord) {
  const end = chord.bassName ? chord.symbol.lastIndexOf("/") : chord.symbol.length;
  return chord.symbol.slice(chord.rootName.length, end);
}

function withoutBass(chord) {
  return (chord.bassName && readChord(chord.rootName + qualityText(chord))) || chord;
}

function formulaOf(chord) {
  return { formula: withoutBass(chord).tones.map(tone => tone.degree) };
}

// The type button that makes this chord, or null for a chord only typing can make.
export function typeOfChord(chord) {
  const { key } = withoutBass(chord);
  return CHORD_TYPES.find(type => readChord(chord.rootName + type.suffix).key === key) || null;
}

// A new root takes its simplest spelling: Dbmaj7, but C#m.
export function symbolOnRoot(chord, rootPitch) {
  return preferredRootName(rootPitch, formulaOf(chord)) + qualityText(chord);
}

export function symbolForType(chord, type) {
  if (typeOfChord(chord)?.id === type.id) return chord.rootName + type.suffix;
  return preferredRootName(chord.rootPitch, formulaOf(readChord(rootName(chord.rootPitch) + type.suffix))) + type.suffix;
}

// Root position first, then the chord over its own third, fifth and seventh. A bass
// from outside the chord, as in C/D, is listed last. Empty when there is no choice.
export function inversionsOf(chord) {
  const quality = qualityText(chord);
  const plain = withoutBass(chord);
  const list = plain.tones
    .filter(tone => INVERSION_ROLES.includes(tone.role))
    .map(tone => ({ symbol: `${chord.rootName}${quality}/${tone.note}`, bass: tone.note, selected: Boolean(chord.bassName) && chord.bassSemitone === tone.semitone }))
    .filter(item => readChord(item.symbol));
  if (chord.bassName && !list.some(item => item.selected)) list.push({ symbol: chord.symbol, bass: chord.bassName, selected: true });
  return list.length ? [{ symbol: chord.rootName + quality, bass: "", selected: !chord.bassName }, ...list] : [];
}

// position: "all", 0 for open strings, or a fret (two frets either way count).
// lowestString: "all", or the number of the lowest string that sounds.
export function filterShapes(voicings, { position = "all", lowestString = "all" } = {}) {
  return voicings.filter(voicing =>
    (position === "all" || Math.abs((voicing.hasOpen ? 0 : voicing.position) - position) <= 2)
    && (lowestString === "all" || 6 - voicing.bassString === lowestString));
}

// How many shapes to list: the best five first, then more on request.
export function shapeLimit(extraPages, filtered) {
  return extraPages ? extraPages * MORE_SHAPES : filtered ? FILTERED_SHAPES : BEST_SHAPES;
}

// Scale and progression links. A typed combination has no matching scale.
export function chordToolLinks(chord) {
  const known = CHORDS.find(item => item.id === typeOfChord(chord)?.id) || formulaOf(chord);
  return { ...relatedToolUrls(chord.rootPitch, known), scaleOf: relatedScale(chord.rootPitch, known) };
}

// Reads ?chord=Dbmaj7 and the older ?root=Db&chord=maj7. Text that names no chord is
// returned as it is, so the page can say so.
export function linkedChordText(search = "") {
  const params = new URLSearchParams(search);
  const rootText = String(params.get("root") || "").trim();
  const chordText = String(params.get("chord") || "").trim().slice(0, 40);
  if (!rootText && !chordText) return "";
  if (!rootText && readChord(chordText)) return chordText;
  const query = readChordQuery(search);
  if (!query.unread) return (query.rootText || rootName(query.rootPitch)) + CHORDS.find(chord => chord.id === query.chordId).suffix;
  return rootText.slice(0, 12) + chordText;
}
