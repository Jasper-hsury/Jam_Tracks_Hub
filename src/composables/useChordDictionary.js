import { computed, readonly, ref, shallowRef } from "vue";
import { generateLabVoicings, rankLabVoicings, simplifyLabChord } from "../music/chordLab.mjs";
import {
  CHORD_TYPES,
  chordToolLinks,
  DEFAULT_CHORD,
  filterShapes,
  inversionsOf,
  linkedChordText,
  readChord,
  shapeLimit,
  symbolForType,
  symbolOnRoot,
  typeOfChord
} from "../music/chordPage.mjs";
import { closestChord, suggestChords } from "../music/chordSuggestions.mjs";

const SIMPLER_CHORDS = 3;

export function useChordDictionary({ search = globalThis.location?.search || "" } = {}) {
  const chord = shallowRef(readChord(DEFAULT_CHORD));
  const inputText = ref("");
  // Text that names no chord, and whether the chord shown is its closest match.
  const unread = ref(null);
  const category = ref("seventh");
  const position = ref("all");
  const lowestString = ref("all");
  const extraPages = ref(0);

  const type = computed(() => typeOfChord(chord.value));
  const typeButtons = computed(() => CHORD_TYPES.filter(item => item.categoryId === category.value).map(item => ({
    id: item.id,
    selected: item.id === type.value?.id,
    symbol: symbolForType(chord.value, item)
  })));
  const ranked = computed(() => rankLabVoicings(generateLabVoicings(chord.value)).all);
  const filtered = computed(() => position.value !== "all" || lowestString.value !== "all");
  const matching = computed(() => filterShapes(ranked.value, { position: position.value, lowestString: lowestString.value }));
  const shapes = computed(() => matching.value.slice(0, shapeLimit(extraPages.value, filtered.value)));
  const simpler = computed(() => simplifyLabChord(chord.value, generateLabVoicings(chord.value))
    .filter(tier => tier.tier > 1).flatMap(tier => tier.items).slice(0, SIMPLER_CHORDS));

  // Shows the chord, or the closest one when the text cannot be read. Empty text or
  // text without any chord leaves the current chord in place.
  function show(value) {
    const text = String(value || "").trim();
    const read = readChord(text);
    const next = read || readChord(closestChord(text) || "");
    unread.value = read ? null : { text, closest: Boolean(next), suggestions: suggestChords(text) };
    inputText.value = read ? read.symbol : text;
    if (!next) return;
    chord.value = next;
    if (type.value) category.value = type.value.categoryId;
    position.value = "all";
    lowestString.value = "all";
    extraPages.value = 0;
  }

  function setPosition(value) {
    position.value = value;
    extraPages.value = 0;
  }

  function setLowestString(value) {
    lowestString.value = value;
    extraPages.value = 0;
  }

  function showMore() {
    extraPages.value = shapes.value.length < matching.value.length ? extraPages.value + 1 : 0;
  }

  show(linkedChordText(search) || DEFAULT_CHORD);

  return {
    category,
    chord: computed(() => chord.value),
    extraPages: readonly(extraPages),
    filtered,
    inputText,
    inversions: computed(() => inversionsOf(chord.value)),
    links: computed(() => chordToolLinks(chord.value)),
    lowestString: readonly(lowestString),
    matching,
    position: readonly(position),
    selectRoot: pitch => show(symbolOnRoot(chord.value, pitch)),
    setLowestString,
    setPosition,
    shapes,
    show,
    showMore,
    simpler,
    type,
    typeButtons,
    unread: readonly(unread)
  };
}
