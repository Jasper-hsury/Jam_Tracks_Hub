<script setup>
import { fretsText, STRING_NAMES, toneForString } from "../../music/chordLab.mjs";
import { chordDictionaryUrl, rootPositionShape } from "../../music/chordProgressions.mjs";

const props = defineProps({
  chordName: { type: String, required: true },
  dictionaryLabel: { type: String, required: true },
  openLabel: { type: String, required: true },
  rootPositionLabel: { type: String, required: true }
});

const DIAGRAM_ROWS = 4;
const shape = computed(() => rootPositionShape(props.chordName));
const dictionaryUrl = computed(() => chordDictionaryUrl(props.chordName));
const baseFret = computed(() => Math.min(...shape.value.voicing.frets.filter(fret => fret > 0)));
const strings = computed(() => shape.value.voicing.frets.map((fret, index) => {
  const tone = toneForString(shape.value.chord, index, fret);
  const row = fret - baseFret.value;
  return {
    name: STRING_NAMES[index],
    fret,
    label: tone?.label || "",
    family: tone?.family || null,
    dot: fret > 0 && row < DIAGRAM_ROWS
      ? { left: `${(index / 5) * 100}%`, top: `${((row + 0.5) / DIAGRAM_ROWS) * 100}%` }
      : null
  };
}));
</script>

<template>
  <a
    v-if="shape"
    class="progression-shape-card"
    :href="dictionaryUrl"
    :aria-label="openLabel"
  >
    <div class="progression-shape-card-head">
      <strong>{{ chordName }}</strong>
      <span>{{ rootPositionLabel }}</span>
    </div>
    <div class="progression-shape-frets">{{ fretsText(shape.voicing.frets) }}</div>
    <div class="progression-mini-diagram" aria-hidden="true">
      <div class="progression-open-row">
        <span
          v-for="string in strings"
          :key="string.name"
          :class="{ 'progression-open-tone': string.fret === 0 }"
          :data-tone-family="string.fret === 0 ? string.family : null"
        >{{ string.fret < 0 ? "x" : string.fret === 0 ? string.label : "" }}</span>
      </div>
      <span class="progression-base-fret">{{ baseFret }}</span>
      <div class="progression-mini-neck">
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
