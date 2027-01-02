<script setup>
import { computed } from "vue";
import { diagramBaseFret, DIAGRAM_FRET_ROWS, fretsText, STRING_NAMES, toneForString } from "../../music/chordVoicings.mjs";
import { chordDictionaryUrl, rootPositionShape } from "../../music/chordProgressions.mjs";

const props = defineProps({
  active: { type: Boolean, default: false },
  chordName: { type: String, required: true },
  dictionaryLabel: { type: String, required: true },
  openLabel: { type: String, required: true }
});

const shape = computed(() => rootPositionShape(props.chordName));
const dictionaryUrl = computed(() => chordDictionaryUrl(props.chordName));
// "x32010", but "8 10 9 9 8 8" once a fret takes two digits.
const fretsLabel = computed(() => {
  const { frets } = shape.value.voicing;
  const text = fretsText(frets);
  return frets.some(fret => fret > 9) ? text : text.replace(/ /g, "");
});
const baseFret = computed(() => diagramBaseFret(shape.value.voicing.frets));
const strings = computed(() => shape.value.voicing.frets.map((fret, index) => {
  const tone = toneForString(shape.value.chord, index, fret);
  return {
    name: STRING_NAMES[index],
    fret,
    label: tone?.label || "",
    family: tone?.family || null,
    dot: fret > 0
      ? { left: `${(index / 5) * 100}%`, top: `${((fret - baseFret.value + 0.5) / DIAGRAM_FRET_ROWS) * 100}%` }
      : null
  };
}));
</script>

<template>
  <a
    v-if="shape"
    class="progression-shape-card"
    :class="{ 'is-playing': active }"
    :href="dictionaryUrl"
    :aria-label="openLabel"
  >
    <div class="progression-shape-card-head">
      <strong>{{ chordName }}</strong>
      <span class="progression-shape-frets">{{ fretsLabel }}</span>
    </div>
    <div class="progression-mini-diagram" aria-hidden="true">
      <div class="progression-open-row">
        <span
          v-for="string in strings"
          :key="string.name"
          :class="{ 'progression-open-tone': string.fret === 0 }"
          :data-tone-family="string.fret === 0 ? string.family : null"
        >{{ string.fret < 0 ? "x" : string.fret === 0 ? string.label : "" }}</span>
      </div>
      <span class="progression-base-fret">{{ baseFret > 1 ? baseFret : "" }}</span>
      <div class="progression-mini-neck" :class="{ 'is-nut': baseFret === 1 }">
        <template v-for="string in strings" :key="string.name">
          <span
            v-if="string.dot"
            class="progression-fret-marker"
            :data-tone-family="string.family"
            :style="string.dot"
          >{{ string.label }}</span>
        </template>
      </div>
      <div class="progression-string-row">
        <span v-for="string in strings" :key="string.name">{{ string.name }}</span>
      </div>
    </div>
  </a>
  <a v-else class="progression-shape-card progression-shape-card-fallback" :href="dictionaryUrl">
    <strong>{{ chordName }}</strong>
    <span>{{ dictionaryLabel }}</span>
  </a>
</template>
