import { computed, readonly, ref } from "vue";
import { pitchFromName } from "../music/chordDictionary.mjs";
import {
  buildDiatonicChords,
  findKeyDefinition,
  KEY_DEFINITIONS,
  keyDefinitionForMode,
  MAJOR_PROGRESSIONS,
  MINOR_PROGRESSIONS
} from "../music/chordProgressions.mjs";

const pitchOf = definition => pitchFromName(definition.majorNotes[0]);

export function useChordProgressions({ search = globalThis.location?.search || "" } = {}) {
  const requested = new URLSearchParams(search);
  const requestedKey = requested.get("key") || "";
  const mode = ref(requestedKey.toLowerCase().includes("minor") ? "minor" : "major");
  const extension = ref(requested.get("chords") === "sevenths" ? "sevenths" : "triads");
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
  const progressions = computed(() => mode.value === "minor" ? MINOR_PROGRESSIONS : MAJOR_PROGRESSIONS);
  const chordMap = computed(() => buildDiatonicChords(selectedDefinition.value, mode.value, extension.value));
  // What the page address needs to open the same view again.
  const addressParams = computed(() => ({
    key: selectedKey.value.key,
    chords: extension.value === "sevenths" ? "sevenths" : ""
  }));

  function setMode(nextMode) {
    mode.value = nextMode === "minor" ? "minor" : "major";
  }

  function setExtension(nextExtension) {
    extension.value = nextExtension === "sevenths" ? "sevenths" : "triads";
  }

  function selectKey(definition) {
    if (KEY_DEFINITIONS.includes(definition) && pitchOf(definition) !== pitchOf(selectedDefinition.value)) {
      selectedDefinition.value = definition;
    }
  }

  return {
    addressParams,
    chordMap,
    extension: readonly(extension),
    keyButtons,
    mode: readonly(mode),
    progressions,
    selectedKey,
    selectKey,
    setExtension,
    setMode
  };
}
