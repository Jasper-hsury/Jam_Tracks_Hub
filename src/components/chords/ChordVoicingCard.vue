<script setup>
import { computed } from "vue";
import { diagramBaseFret, DIAGRAM_FRET_ROWS, STRING_NAMES, toneForString } from "../../music/chordVoicings.mjs";

const props = defineProps({
  chord: { type: Object, required: true },
  voicing: { type: Object, required: true },
  fretsLabel: { type: String, required: true },
  positionText: { type: String, required: true },
  tag: { type: String, default: "" },
  diagramLabel: { type: String, required: true },
  playLabel: { type: String, required: true },
  playing: { type: Boolean, default: false },
  highlight: { type: Boolean, default: false }
});

defineEmits(["play"]);

const baseFret = computed(() => diagramBaseFret(props.voicing.frets));
const strings = computed(() => props.voicing.frets.map((fret, stringIndex) => {
  const tone = toneForString(props.chord, stringIndex, fret);
  const row = fret - baseFret.value;
  return {
    fret,
    label: tone?.label || "",
    name: STRING_NAMES[stringIndex],
    family: tone?.family || "other",
    isRoot: tone?.role === "root",
    title: tone ? `${tone.label} ${tone.note}` : "",
    // The draw-in animation adds the dots in chord-tone order.
    order: tone ? props.chord.tones.indexOf(tone) : 99,
    left: `${stringIndex * 20}%`,
    dotTop: fret > 0 && row < DIAGRAM_FRET_ROWS ? `${(row + 0.5) * (100 / DIAGRAM_FRET_ROWS)}%` : null
  };
}));
</script>

<template>
  <article class="chord-shape-card chord-voicing-card" :class="{ 'is-highlighted': highlight }">
    <div class="chord-voicing-heading">
      <strong>{{ fretsLabel }}</strong>
      <span>{{ positionText }}</span>
    </div>
    <div class="chord-diagram" role="img" :aria-label="diagramLabel">
      <div class="diagram-status-row">
        <span
          v-for="string in strings"
          :key="string.name"
          class="diagram-string-status"
          :class="{ 'is-muted': string.fret < 0, 'is-open': string.fret === 0, 'is-root': string.fret === 0 && string.isRoot }"
        >
          <template v-if="string.fret < 0">X</template>
          <template v-else-if="string.fret === 0">
            <span>O</span>
            <strong :data-tone-family="string.family" :data-tone-order="string.order">{{ string.label }}</strong>
          </template>
        </span>
      </div>
      <div class="diagram-neck">
        <span class="diagram-base-fret">{{ baseFret > 1 ? baseFret : "" }}</span>
        <i v-for="string in strings" :key="`string-${string.name}`" class="diagram-string-line" :style="{ left: string.left }"></i>
        <i
          v-for="line in DIAGRAM_FRET_ROWS + 1"
          :key="`fret-${line}`"
          class="diagram-fret-line"
          :class="{ 'is-nut': line === 1 && baseFret === 1 }"
          :style="{ top: `${(line - 1) * (100 / DIAGRAM_FRET_ROWS)}%` }"
        ></i>
        <template v-for="string in strings" :key="`dot-${string.name}`">
          <span
            v-if="string.dotTop"
            class="diagram-finger"
            :class="{ 'is-root': string.isRoot }"
            :data-tone-family="string.family"
            :data-tone-order="string.order"
            :style="{ left: string.left, top: string.dotTop }"
            :title="string.title"
          >{{ string.label }}</span>
        </template>
      </div>
      <div class="diagram-string-names">
        <span v-for="string in strings" :key="string.name">{{ string.name }}</span>
      </div>
    </div>
    <div class="chord-voicing-footer">
      <span>{{ tag }}</span>
      <button type="button" class="chord-voicing-play" :class="{ 'is-playing': playing }" :aria-label="playLabel" @click="$emit('play')">
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"></path></svg>
      </button>
    </div>
  </article>
</template>
