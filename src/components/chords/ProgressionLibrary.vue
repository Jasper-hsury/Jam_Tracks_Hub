<script setup>
import { onMounted, ref, watch } from "vue";
import ChordShapeCard from "./ChordShapeCard.vue";
import { centerPressedButton } from "../../utils/centerPressedButton.js";

const props = defineProps({
  categories: { type: Array, required: true },
  chords: { type: Array, required: true },
  messages: { type: Object, required: true },
  openLabel: { type: Function, required: true },
  progressions: { type: Array, required: true },
  selectedStyle: { type: String, required: true },
  translateCopy: { type: Function, required: true }
});

defineEmits(["selectStyle"]);

const styleRow = ref(null);
const showSelectedStyle = () => centerPressedButton(styleRow.value);

watch(() => [props.selectedStyle, props.categories], showSelectedStyle, { flush: "post" });
onMounted(() => {
  showSelectedStyle();
  // The web font makes the row wider once it loads.
  document.fonts?.ready.then(showSelectedStyle);
});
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
        :open-label="openLabel(chord)"
      />
    </div>
  </section>

  <article v-for="progression in progressions" :key="progression.style" class="progression-row">
    <div class="progression-row-heading">
      <div>
        <h3>{{ translateCopy(progression.style) }}</h3>
        <p>{{ translateCopy(progression.description) }}</p>
      </div>
    </div>
    <ol class="progression-bars" :data-bars="progression.bars.length">
      <li v-for="(bar, index) in progression.bars" :key="index">
        <span class="progression-bar">
          <span>{{ bar.numeral }}</span>
          <strong>{{ bar.chord }}</strong>
        </span>
      </li>
    </ol>
  </article>
</template>
