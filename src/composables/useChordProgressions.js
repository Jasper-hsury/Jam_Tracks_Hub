import { computed, readonly, ref } from "vue";
import { pitchFromName } from "../music/chordDictionary.mjs";
import {
  buildDiatonicChords,
  findKeyDefinition,
  KEY_DEFINITIONS,
  keyDefinitionForMode,
  MAJOR_PROGRESSIONS,
  MINOR_PROGRESSIONS,
  numeralText,
  PROGRESSION_STYLE_IDS,
  progressionCategories,
  progressionChords
} from "../music/chordProgressions.mjs";

const pitchOf = definition => pitchFromName(definition.majorNotes[0]);

export function useChordProgressions({ search = globalThis.location?.search || "" } = {}) {
  const requested = new URLSearchParams(search);
  const requestedKey = requested.get("key") || "";
  const mode = ref(requestedKey.toLowerCase().includes("minor") ? "minor" : "major");
  const extension = ref(requested.get("chords") === "sevenths" ? "sevenths" : "triads");
  const style = ref(PROGRESSION_STYLE_IDS.find(id => id === requested.get("style")) || PROGRESSION_STYLE_IDS[0]);
  const selectedDefinition = ref(findKeyDefinition(requestedKey) || KEY_DEFINITIONS[0]);

  const keyButtons = computed(() => KEY_DEFINITIONS.map(definition => {
    const selected = pitchOf(definition) === pitchOf(selectedDefinition.value);
    // A link can open a key by its other name, such as F# for Gb. Its button then shows that name.
    return {
      definition,
      selected,
      ...keyDefinitionForMode(selected ? selectedDefinition.value : definition, mode.value)
    };
  }));
  const selectedKey = computed(() => keyDefinitionForMode(selectedDefinition.value, mode.value));
  const categories = computed(() => progressionCategories(mode.value === "minor" ? MINOR_PROGRESSIONS : MAJOR_PROGRESSIONS));
  const chordMap = computed(() => buildDiatonicChords(selectedDefinition.value, mode.value, extension.value));
  // The open style's progressions, one chord per bar.
  const progressions = computed(() => categories.value.find(({ id }) => id === style.value).progressions.map(progression => {
    const chords = progressionChords(progression, chordMap.value);
    return {
      ...progression,
      bars: chords.map((chord, index) => ({ chord, numeral: numeralText(progression.numerals[index], chord) }))
    };
  }));
  // Every chord those progressions use, once.
  const chords = computed(() => [...new Set(progressions.value.flatMap(({ bars }) => bars.map(({ chord }) => chord)))]);
  // What the page address needs to open the same view again.
  const addressParams = computed(() => ({
    key: selectedKey.value.key,
    chords: extension.value === "sevenths" ? "sevenths" : "",
    style: style.value === PROGRESSION_STYLE_IDS[0] ? "" : style.value
  }));

  function setMode(nextMode) {
    mode.value = nextMode === "minor" ? "minor" : "major";
  }

  function setExtension(nextExtension) {
    extension.value = nextExtension === "sevenths" ? "sevenths" : "triads";
  }

  function setStyle(nextStyle) {
    if (PROGRESSION_STYLE_IDS.includes(nextStyle)) style.value = nextStyle;
  }

  function selectKey(definition) {
    if (KEY_DEFINITIONS.includes(definition) && pitchOf(definition) !== pitchOf(selectedDefinition.value)) {
      selectedDefinition.value = definition;
    }
  }

  return {
    addressParams,
    categories,
    chordMap,
    chords,
    extension: readonly(extension),
    keyButtons,
    mode: readonly(mode),
    progressions,
    selectedKey,
    selectKey,
    setExtension,
    setMode,
    setStyle,
    style: readonly(style)
  };
}
