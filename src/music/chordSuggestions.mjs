// "Did you mean …?" for chord symbols the site cannot read.
import { CHORDS } from "./chordDictionary.mjs";
import { parseLabChord } from "./chordLab.mjs";

export const MAX_SUGGESTIONS = 3;

// Qualities with two accepted readings: C2 is Csus2 in some charts, Cadd9 in others;
// Cadd7 may mean either seventh.
const AMBIGUOUS = Object.freeze({ 2: ["sus2", "add9"], 4: ["sus4", "add11"], "2/4": ["sus2sus4"], "/9": ["add9", "9"], "m/9": ["m(add9)", "m9"], add7: ["7", "maj7"] });
// Likely targets for a typing slip, the most common chords first.
const TARGETS = Object.freeze([
  "7", "maj7", "m7", "m", "sus4", "sus2", "add9", "9", "6", "dim", "aug", "m7b5", "dim7", "7sus4", "maj9", "m9", "m6", "13", "m11",
  ...CHORDS.map(chord => chord.suffix), "maj7#11", "7#11", "7alt", "maj7#5", "add11", "7b9b13", "maj7add13", "7add13"
].filter((suffix, index, all) => suffix && all.indexOf(suffix) === index));

// Edits between two strings; swapping neighbouring letters counts as one.
function editDistance(a, b) {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (__, j) => i || j ? Math.max(i, j) : 0));
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
    }
  }
  return rows[a.length][b.length];
}

const isMinor = quality => /^(?:m(?!aj)|-)/.test(quality);

function readable(symbol) {
  return parseLabChord(symbol).ok;
}

// Readable chord symbols close to what was typed, best guess first. Empty when
// the text is readable already or nothing is close enough to be a fair guess.
export function suggestChords(value) {
  const text = String(value || "").trim().replace(/\s+/g, "").replace(/♯/g, "#").replace(/♭/g, "b").slice(0, 24);
  if (!text || readable(text)) return [];
  // German charts call B natural H.
  const match = text.replace(/^h/i, "B").match(/^([a-g])([#b]?)(.*)$/i);
  if (!match) return [];
  const root = `${match[1].toUpperCase()}${match[2]}`;
  const [, quality, bass = ""] = match[3].match(/^(.*?)(\/[a-g][#b]?)?$/i);
  const found = [];
  const add = suffix => {
    const symbol = `${root}${suffix}${bass}`;
    if (!found.includes(symbol) && readable(symbol)) found.push(symbol);
  };

  (AMBIGUOUS[quality] || []).forEach(add);
  if (found.length) return found;
  if (/^h/i.test(text)) add(quality);

  const typed = quality.toLowerCase().replace(/[()]/g, "");
  const limit = typed.length > 3 ? 2 : 1;
  TARGETS
    .map((suffix, order) => ({ suffix, order, distance: editDistance(typed, suffix.replace(/[()]/g, "")) }))
    .filter(item => item.distance <= limit && item.distance < typed.length)
    // One slip may drop an "m"; a looser match must not turn minor into major.
    .filter(item => item.distance === 1 || isMinor(typed) === isMinor(item.suffix))
    .sort((a, b) => a.distance - b.distance || a.order - b.order)
    .filter((item, _, all) => item.distance === all[0].distance)
    .forEach(item => add(item.suffix));
  // Otherwise leave out the shortest piece that makes the rest readable, so the
  // other symbols all stay: Dsus4foo13 becomes Dsus413, C7xyz becomes C7.
  for (let size = 1; !found.length && !/^h/i.test(text) && size < quality.length; size += 1) {
    for (let start = quality.length - size; start >= 0; start -= 1) {
      const rest = quality.slice(0, start) + quality.slice(start + size);
      // Never cut a number in half: "add15" is not a typing slip for "add5".
      if (/\d/.test(quality[start - 1] || "") && /\d/.test(quality[start])) continue;
      if (/\d/.test(quality[start + size - 1]) && /\d/.test(quality[start + size] || "")) continue;
      add(rest);
    }
  }
  return found.slice(0, MAX_SUGGESTIONS);
}

// The chord to show for text the site cannot read: the best suggestion, else
// the triad on the typed root. Null when the text names no root.
export function closestChord(value) {
  const [suggestion] = suggestChords(value);
  if (suggestion) return suggestion;
  const root = String(value || "").trim().replace(/♯/g, "#").replace(/♭/g, "b").match(/^([a-g])([#b]?)/i);
  return root ? `${root[1].toUpperCase()}${root[2]}` : null;
}
