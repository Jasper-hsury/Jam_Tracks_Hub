<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import ChordSuggestions from "../components/chords/ChordSuggestions.vue";
import ChordVoicingCard from "../components/chords/ChordVoicingCard.vue";
import ToolPageHeading from "../components/site/ToolPageHeading.vue";
import { useChordDictionary } from "../composables/useChordDictionary.js";
import { useSiteLocale } from "../i18n/useSiteLocale.js";
import { POSITION_TARGETS, rootButtonLabel, TUNING_MIDI } from "../music/chordDictionary.mjs";
import { BEST_SHAPES, LOWEST_STRINGS, TYPE_CATEGORIES } from "../music/chordPage.mjs";
import { SCALE_TYPES } from "../music/scaleExplorer.mjs";
import { createChordDictionaryAudioPlayer } from "../services/chordDictionaryAudio.mjs";
import { exportChordLabImage } from "../services/chordLabExport.mjs";
import { scrollToResult } from "../utils/scrollToResult.js";
import englishMessages from "../../locales/en/common.json";
import traditionalChineseMessages from "../../locales/zh-TW/common.json";

const localeMessages = { en: englishMessages, "zh-TW": traditionalChineseMessages };
const { language } = useSiteLocale();
const locale = computed(() => localeMessages[language.value] || localeMessages.en);
const messages = computed(() => locale.value.pages.chordDictionary);
const state = useChordDictionary();
const { chord } = state;
const filtersOpen = ref(false);
const playingKey = ref("");
const downloading = ref(false);
const statusText = ref("");
const band = ref(null);
const categoryRow = ref(null);
const resultHeading = ref(null);
const shapeGrid = ref(null);
const audioPlayer = createChordDictionaryAudioPlayer();

const typeText = computed(() => messages.value.types[state.type.value?.id] || { name: messages.value.customType, description: messages.value.customDescription });
// Chords with more notes than one hand can hold: every shape leaves some out.
const partialText = computed(() => {
  const count = state.matching.value[0]?.missing.length;
  if (!count) return "";
  return format(count === 1 ? messages.value.partialNoteOne : messages.value.partialNote, { name: chord.value.symbol, count });
});
const scaleText = computed(() => {
  const { scaleOf } = state.links.value;
  if (!scaleOf) return "";
  const { name } = locale.value.scale[SCALE_TYPES[scaleOf.scaleId].translationId];
  return format(messages.value.viewScale, { scale: `${scaleOf.rootName} ${name}` });
});
const unreadText = computed(() => {
  const { unread } = state;
  if (!unread.value) return "";
  return unread.value.text ? format(messages.value.unread, { text: unread.value.text }) : messages.value.unreadEmpty;
});
const suggestions = computed(() => (state.unread.value?.suggestions || []).map(symbol => ({ symbol })));
const listTitle = computed(() => {
  if (state.filtered.value) return messages.value.matchTitle;
  if (state.extraPages.value) return messages.value.allTitle;
  return format(messages.value.bestTitle, { count: state.shapes.value.length });
});
const moreText = computed(() => {
  if (state.shapes.value.length >= state.matching.value.length) return state.extraPages.value ? messages.value.showLess : "";
  return state.extraPages.value || state.filtered.value
    ? messages.value.showMore
    : format(messages.value.showAll, { count: state.matching.value.length });
});
const filterGroups = computed(() => [
  {
    id: "position",
    label: messages.value.position,
    selected: state.position.value,
    select: state.setPosition,
    options: [
      { value: "all", label: locale.value.common.all },
      ...POSITION_TARGETS.map(fret => ({ value: fret, label: fret ? String(fret) : messages.value.open }))
    ]
  },
  {
    id: "lowest-string",
    label: messages.value.lowestString,
    selected: state.lowestString.value,
    select: state.setLowestString,
    options: [
      { value: "all", label: locale.value.common.all },
      ...LOWEST_STRINGS.map(number => ({ value: number, label: messages.value[`string${number}`] }))
    ]
  }
]);

function format(template, variables) {
  return String(template).replace(/\{\{\s*([\w.-]+)\s*\}\}/g, (match, name) =>
    Object.prototype.hasOwnProperty.call(variables, name) ? String(variables[name]) : match
  );
}

function toneList(tones) {
  return tones.map(tone => format(messages.value.toneWithNote, tone)).join(messages.value.listSeparator);
}

// "x32010", but "8 10 9 9 8 8" once a fret takes two digits.
function fretsLabel({ frets }) {
  return frets.map(fret => fret < 0 ? "x" : fret).join(frets.some(fret => fret > 9) ? " " : "");
}

function positionText({ hasOpen, position }) {
  return hasOpen || !position ? messages.value.open : format(messages.value.fretPosition, { fret: position });
}

function missingText(voicing) {
  return voicing.missing.length ? format(messages.value.leavesOut, { tones: toneList(voicing.missing) }) : "";
}

function isFirstChoice(index) {
  return index === 0 && !state.filtered.value;
}

function shapeTag(voicing, index) {
  const facts = [missingText(voicing), voicing.rootless ? messages.value.rootless : ""].filter(Boolean);
  return facts.join(" · ") || (isFirstChoice(index) && voicing.standard ? messages.value.mostCommon : "");
}

function diagramLabel(voicing) {
  return format(messages.value.diagramLabel, { name: chord.value.symbol, frets: fretsLabel(voicing), tones: voicing.labels.join(" ") });
}

function inversionLabel(item) {
  if (!item.bass) return messages.value.rootPosition;
  return item.symbol.length > 10 ? `/${item.bass}` : item.symbol;
}

function changeText({ changes }) {
  const labels = type => changes.filter(change => change.type === type).map(change => change.tone.label).join(messages.value.listSeparator);
  const parts = changes.filter(change => change.type === "replace").map(change => `${change.from.label} → ${change.to.label}`);
  if (labels("remove")) parts.push(format(messages.value.changeRemove, { tones: labels("remove") }));
  if (labels("add")) parts.push(format(messages.value.changeAdd, { tones: labels("add") }));
  if (changes.some(change => change.type === "dropBass")) parts.push(messages.value.changeDropBass);
  return parts.join(" · ") || messages.value.changeSame;
}

function shapeKey(voicing) {
  return `${chord.value.symbol}-${voicing.frets.join()}`;
}

// The address bar always names the chord on screen, so copying it shares the chord.
function updateAddress() {
  if (!globalThis.history?.replaceState) return;
  const url = new URL(globalThis.location.href);
  url.searchParams.delete("root");
  url.searchParams.set("chord", chord.value.symbol);
  globalThis.history.replaceState(globalThis.history.state, "", url);
}

function change(update) {
  update();
  statusText.value = "";
  updateAddress();
}

function selectType(symbol) {
  change(() => state.show(symbol));
  nextTick(() => scrollToResult(band.value, 0.85));
}

// Typing a chord, or picking one from another part of the page, goes to the result.
// Text that cannot be read stays at the input, where the suggestions are.
async function goToChord(symbol) {
  change(() => state.show(symbol));
  await nextTick();
  if (state.unread.value) return;
  resultHeading.value?.focus({ preventScroll: true });
  scrollToResult(band.value);
}

async function play(voicing) {
  const key = shapeKey(voicing);
  try {
    await audioPlayer.play({
      frets: voicing.frets,
      tuningMidi: TUNING_MIDI,
      onStateChange: value => { playingKey.value = value ? key : ""; }
    });
  } catch (error) {
    playingKey.value = "";
    console.error("Chord audio playback failed:", error);
  }
}

async function downloadImage() {
  if (downloading.value) return;
  downloading.value = true;
  try {
    const result = await exportChordLabImage({
      chord: chord.value,
      tonesText: chord.value.tones.map(tone => `${tone.label} ${tone.note}`).join(" · "),
      items: state.shapes.value.slice(0, BEST_SHAPES).map((voicing, index) => ({
        voicing,
        missingText: missingText(voicing),
        rankText: `#${index + 1}`,
        positionText: positionText(voicing)
      }))
    }, {
      theme: document.documentElement.dataset.theme || "default",
      imageText: {
        tool: locale.value.term.chordDictionary,
        standardTuning: locale.value.pages.scaleExplorer.standardTuning,
        shapes: messages.value.imageShapes,
        rootless: messages.value.rootless,
        rights: locale.value.footer.rights
      }
    });
    statusText.value = result.format === "png" ? messages.value.downloaded : messages.value.downloadedSvg;
  } finally {
    downloading.value = false;
  }
}

// New cards start their draw-in before the first paint, so a shape never shows
// finished and then replays.
function dispatchShapesRendered() {
  window.dispatchEvent(new CustomEvent("dictionary:shapes-rendered", { detail: { root: shapeGrid.value } }));
}

watch(state.shapes, dispatchShapesRendered, { flush: "post" });
onMounted(() => nextTick(dispatchShapesRendered));

// On a phone the category row scrolls sideways, so the open category could sit out of view.
function showOpenCategory() {
  const row = categoryRow.value;
  const open = row?.querySelector('[aria-pressed="true"]');
  if (open) row.scrollLeft = open.offsetLeft - row.offsetLeft - (row.clientWidth - open.offsetWidth) / 2;
}
watch(state.category, showOpenCategory, { flush: "post" });
onMounted(() => {
  nextTick(showOpenCategory);
  // The web font makes the row wider once it loads.
  document.fonts?.ready.then(showOpenCategory);
});
onUnmounted(() => audioPlayer.dispose(() => { playingKey.value = ""; }));
</script>

<template>
  <main class="tracks-page chord-dictionary-page chord-finder-page v3-tool-page" id="main-content">
    <ToolPageHeading heading-class="dictionary-heading" aside="standardTuning" :eyebrow="messages.eyebrow">
      <h1>{{ messages.title }}</h1>
      <p class="hero-tagline signature-slogan">{{ messages.tagline }}</p>
    </ToolPageHeading>

    <section class="chord-finder-panel" :aria-label="messages.pickerLabel">
      <form class="chord-finder-form" @submit.prevent="goToChord(state.inputText.value)">
        <label for="chordSearch">
          <span>{{ messages.inputLabel }}</span>
          <input
            id="chordSearch"
            v-model="state.inputText.value"
            type="text"
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
            maxlength="40"
            enterkeyhint="search"
            :placeholder="messages.inputPlaceholder"
            :aria-invalid="String(Boolean(state.unread.value))"
            aria-describedby="chordSearchNotice"
          >
        </label>
        <button class="chord-finder-submit" type="submit">{{ messages.submit }}</button>
      </form>
      <div class="chord-finder-notice" id="chordSearchNotice" role="status">
        <template v-if="state.unread.value">
          <strong>{{ unreadText }}</strong>
          <ChordSuggestions v-if="suggestions.length" :items="suggestions" :label="messages.didYouMean" @pick="goToChord" />
          <span v-else>{{ messages.tryName }}</span>
          <span v-if="state.unread.value.closest">{{ format(messages.closestShown, { chord: chord.symbol }) }}</span>
        </template>
      </div>

      <fieldset class="dictionary-root-field">
        <legend>{{ messages.rootNote }}</legend>
        <div class="dictionary-root-grid" id="dictionaryRootGrid">
          <button
            v-for="(_, pitch) in 12"
            :key="pitch"
            type="button"
            :data-root="pitch"
            :aria-pressed="String(chord.rootPitch === pitch)"
            @click="change(() => state.selectRoot(pitch))"
          >{{ rootButtonLabel(pitch) }}</button>
        </div>
      </fieldset>

      <div class="chord-finder-types">
        <div ref="categoryRow" class="chord-finder-categories" role="group" :aria-label="messages.categoriesLabel">
          <button
            v-for="id in TYPE_CATEGORIES"
            :key="id"
            type="button"
            :data-category="id"
            :aria-pressed="String(state.category.value === id)"
            @click="state.category.value = id"
          >{{ messages.categories[id].name }}</button>
        </div>
        <div class="chord-finder-type-grid" id="chordTypeGrid" role="group" :aria-label="messages.typesLabel">
          <button
            v-for="item in state.typeButtons.value"
            :key="item.id"
            type="button"
            class="dictionary-quality-button"
            :data-chord-id="item.id"
            :aria-pressed="String(item.selected)"
            @click="selectType(item.symbol)"
          ><strong>{{ item.symbol }}</strong><span>{{ messages.types[item.id].name }}</span></button>
        </div>
      </div>
    </section>

    <section ref="band" class="chord-finder-band" aria-labelledby="selectedChordName">
      <div class="chord-finder-chord">
        <div>
          <h2 id="selectedChordName" ref="resultHeading" tabindex="-1">{{ chord.symbol }}</h2>
          <p id="selectedChordDescription"><strong>{{ typeText.name }}</strong><span> · {{ typeText.description }}</span></p>
          <p v-if="partialText">{{ partialText }}</p>
        </div>
        <ul :aria-label="messages.tonesLabel">
          <li v-for="tone in chord.tones" :key="tone.semitone">
            <span :data-tone-family="tone.family">{{ tone.label }}</span><strong>{{ tone.note }}</strong>
          </li>
        </ul>
      </div>
      <nav class="chord-finder-links" id="dictionaryRelatedActions" :aria-label="messages.relatedTools">
        <a v-if="scaleText" :href="state.links.value.scale">{{ scaleText }}</a>
        <a :href="state.links.value.progressions">{{ messages.buildProgressions }}</a>
      </nav>
    </section>

    <section class="chord-finder-shapes" aria-labelledby="chordShapesTitle">
      <div v-if="state.inversions.value.length" class="chord-finder-inversions" role="group" aria-labelledby="chordInversionsLabel">
        <strong id="chordInversionsLabel">{{ messages.inversions }}</strong>
        <button
          v-for="item in state.inversions.value"
          :key="item.symbol"
          type="button"
          :aria-pressed="String(item.selected)"
          @click="change(() => state.show(item.symbol))"
        >{{ inversionLabel(item) }}</button>
      </div>

      <div class="chord-finder-list-heading">
        <h3 id="chordShapesTitle">{{ listTitle }}</h3>
        <div>
          <button
            class="chord-finder-outline-button"
            type="button"
            aria-controls="chordShapeFilters"
            :aria-expanded="String(filtersOpen)"
            @click="filtersOpen = !filtersOpen"
          >{{ state.filtered.value ? messages.filtersOn : messages.filters }}</button>
          <button class="chord-finder-outline-button" type="button" :disabled="downloading || !state.shapes.value.length" @click="downloadImage">
            {{ downloading ? messages.downloading : messages.download }}
          </button>
        </div>
      </div>
      <p class="chord-finder-status" role="status">{{ statusText }}</p>

      <div v-show="filtersOpen" class="chord-finder-filters" id="chordShapeFilters">
        <div v-for="group in filterGroups" :key="group.id" role="group" :aria-labelledby="`chordFilter-${group.id}`">
          <strong :id="`chordFilter-${group.id}`">{{ group.label }}</strong>
          <button
            v-for="option in group.options"
            :key="option.value"
            type="button"
            :data-filter-value="option.value"
            :aria-pressed="String(group.selected === option.value)"
            @click="group.select(option.value)"
          >{{ option.label }}</button>
        </div>
      </div>

      <p v-if="!state.shapes.value.length" class="chord-finder-empty">{{ messages.noShapes }}</p>
      <div ref="shapeGrid" class="chord-finder-shape-grid" id="chordShapeGrid">
        <ChordVoicingCard
          v-for="(voicing, index) in state.shapes.value"
          :key="shapeKey(voicing)"
          :chord="chord"
          :voicing="voicing"
          :frets-label="fretsLabel(voicing)"
          :position-text="positionText(voicing)"
          :tag="shapeTag(voicing, index)"
          :diagram-label="diagramLabel(voicing)"
          :play-label="format(messages.playShape, { name: chord.symbol, frets: fretsLabel(voicing) })"
          :playing="playingKey === shapeKey(voicing)"
          :highlight="isFirstChoice(index)"
          @play="play(voicing)"
        />
      </div>
      <button v-if="moreText" class="chord-finder-outline-button chord-finder-more" type="button" @click="state.showMore">{{ moreText }}</button>
    </section>

    <section v-if="state.simpler.value.length" class="chord-finder-simpler" aria-labelledby="simplerChordsTitle">
      <div>
        <h3 id="simplerChordsTitle">{{ messages.simplifyTitle }}</h3>
        <p>{{ messages.simplifyLead }}</p>
      </div>
      <div>
        <button v-for="item in state.simpler.value" :key="item.symbol" type="button" @click="goToChord(item.symbol)">
          <strong>{{ item.symbol }}</strong><span>{{ changeText(item) }}</span>
        </button>
      </div>
    </section>
  </main>
</template>
