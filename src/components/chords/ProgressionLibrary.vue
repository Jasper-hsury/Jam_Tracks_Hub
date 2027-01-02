<script setup>
import { computed, onMounted, ref, watch } from "vue";
import ChordShapeCard from "./ChordShapeCard.vue";
import { centerPressedButton } from "../../utils/centerPressedButton.js";

const props = defineProps({
  categories: { type: Array, required: true },
  chords: { type: Array, required: true },
  messages: { type: Object, required: true },
  format: { type: Function, required: true },
  playing: { type: Object, default: null },
  progressions: { type: Array, required: true },
  selectedStyle: { type: String, required: true },
  translateCopy: { type: Function, required: true }
});

defineEmits(["hearBar", "selectStyle", "togglePlay"]);

const playingChord = computed(() =>
  props.playing ? props.progressions[props.playing.progression]?.bars[props.playing.bar]?.chord : "");
const styleRow = ref(null);
const showSelectedStyle = () => centerPressedButton(styleRow.value);

watch(() => [props.selectedStyle, props.categories], showSelectedStyle, { flush: "post" });
onMounted(() => {
  showSelectedStyle();
  // The web font makes the row wider once it loads.
  document.fonts?.ready.then(showSelectedStyle);
});

function isPlaying(progression) {
  return props.playing?.progression === progression && !props.playing.single;
}

function isSounding(progression, bar) {
  return props.playing?.progression === progression && props.playing.bar === bar;
}

function playLabel(progression, index) {
  return props.format(isPlaying(index) ? props.messages.stopProgression : props.messages.playProgression, {
    name: props.translateCopy(progression.style)
  });
}
</script>

<template>
  <div ref="styleRow" class="chord-finder-categories" role="group" :aria-label="messages.stylesLabel">
    <button
      v-for="item in categories"
      :key="item.id"
      type="button"
      :data-style="item.id"
      :aria-pressed="String(selectedStyle === item.id)"
      @click="$emit('selectStyle', item.id)"
    >{{ translateCopy(item.category) }}</button>
  </div>

  <section class="progression-shapes" aria-labelledby="chordsNeededTitle">
    <h3 id="chordsNeededTitle">{{ messages.chordsNeeded }}</h3>
    <div class="progression-shape-grid">
      <ChordShapeCard
        v-for="chord in chords"
        :key="chord"
        :chord-name="chord"
        :dictionary-label="messages.dictionaryLabel"
        :open-label="format(messages.openDictionary, { chord })"
        :active="chord === playingChord"
      />
    </div>
  </section>

  <article
    v-for="(progression, index) in progressions"
    :key="progression.style"
    class="progression-row"
    :class="{ 'is-playing': isPlaying(index) }"
  >
    <div class="progression-row-heading">
      <div>
        <h3>{{ translateCopy(progression.style) }}</h3>
        <p>{{ translateCopy(progression.description) }}</p>
      </div>
      <button class="progression-play" type="button" :aria-label="playLabel(progression, index)" @click="$emit('togglePlay', index)">
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
          <path :d="isPlaying(index) ? 'M7 7h10v10H7z' : 'M8 5.5v13l10.5-6.5z'" fill="currentColor"></path>
        </svg>
      </button>
    </div>
    <ol class="progression-bars" :data-bars="progression.bars.length">
      <li v-for="(bar, barIndex) in progression.bars" :key="barIndex">
        <button
          class="progression-bar"
          :class="{ 'is-playing': isSounding(index, barIndex) }"
          type="button"
          :aria-label="format(messages.hearBar, { bar: barIndex + 1, chord: bar.chord })"
          @click="$emit('hearBar', index, barIndex)"
        >
          <span>{{ bar.numeral }}</span>
          <strong>{{ bar.chord }}</strong>
        </button>
      </li>
    </ol>
  </article>
</template>
