<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref } from "vue";
import ChordDictionaryDiagram from "../components/chords/ChordDictionaryDiagram.vue";
import ChordSuggestions from "../components/chords/ChordSuggestions.vue";
import ToolPageHeading from "../components/site/ToolPageHeading.vue";
import { useChordDictionary } from "../composables/useChordDictionary.js";
import { useSiteLocale } from "../i18n/useSiteLocale.js";
import {
  chordDisplayName,
  chordNoteNames,
  chordSymbolText,
  parseChordSymbolInput,
  POSITION_TARGETS,
  preferredRootName,
  relatedScale,
  relatedToolUrls,
  rootButtonLabel,
  ROOTS,
  TUNING_MIDI
} from "../music/chordDictionary.mjs";
import { labToolUrl, parseLabChord } from "../music/chordLab.mjs";
import { suggestChords } from "../music/chordSuggestions.mjs";
import { SCALE_TYPES } from "../music/scaleExplorer.mjs";
import { createChordDictionaryAudioPlayer } from "../services/chordDictionaryAudio.mjs";
import { scrollToResult } from "../utils/scrollToResult.js";
import englishMessages from "../../locales/en/common.json";
import traditionalChineseMessages from "../../locales/zh-TW/common.json";

const localeMessages = { en: englishMessages, "zh-TW": traditionalChineseMessages };
const { language } = useSiteLocale();
const locale = computed(() => localeMessages[language.value] || localeMessages.en);
const messages = computed(() => locale.value.pages.chordDictionary);
const common = computed(() => locale.value.common);
const state = useChordDictionary({ typeTexts: () => messages.value.types });
const shapeGrid = ref(null);
const dictionaryDetail = ref(null);
const isPlaying = ref(false);
const audioPlayer = createChordDictionaryAudioPlayer();

const selectedName = computed(() => language.value === "zh-TW"
  ? `${state.rootText.value} ${messages.value.types[state.chord.value.id].name}`
  : chordDisplayName(state.rootPitch.value, state.chord.value, state.rootText.value));
const selectedSymbol = computed(() => chordSymbolText(state.rootPitch.value, state.chord.value, state.rootText.value));
const selectedNotes = computed(() => chordNoteNames(state.rootPitch.value, state.chord.value, state.rootText.value).join(" · "));
const selectedDescription = computed(() => messages.value.types[state.chord.value.id].description);
// Each button shows the name its chord opens with.
function qualityButtonSymbol(chord) {
  const root = state.chordId.value === chord.id ? state.rootText.value : preferredRootName(state.rootPitch.value, chord);
  return `${root}${chord.suffix || (language.value === "zh-TW" ? "" : " major")}`;
}
const toolUrls = computed(() => relatedToolUrls(state.rootPitch.value, state.chord.value));
const scaleLinkText = computed(() => {
  const scale = relatedScale(state.rootPitch.value, state.chord.value);
  if (!scale) return "";
  const { translationId } = SCALE_TYPES[scale.scaleId];
  return format(messages.value.viewScale, { scale: `${scale.rootName} ${locale.value.scale[translationId].name}` });
});
const shapeStartIndex = computed(() => state.page.value * 12);
const shapeCountText = computed(() => {
  const count = state.filteredVoicings.value.length;
  const total = state.voicings.value.length;
  const filtered = state.position.value !== "all" || state.rootString.value !== "all" || state.triadSet.value !== "all";
  const key = filtered
    ? (count === 1 ? "shapeCountFiltered_one" : "shapeCountFiltered_other")
    : (count === 1 ? "shapeCount_one" : "shapeCount_other");
  return format(messages.value[key], filtered ? { count, total } : { count });
});
// Text from the link or the search box that names no chord in this dictionary:
// offer Chord Lab when it can read the chord, otherwise close matches.
const notice = computed(() => {
  const typed = state.searchText.value.trim();
  const fromLink = !typed && state.unreadQuery.value;
  const text = fromLink || (state.categories.value.length || parseChordSymbolInput(typed) ? "" : typed);
  if (!text) return null;
  if (parseLabChord(text).ok) {
    return { text: format(messages.value.onlyInLab, { chord: text }), label: messages.value.openInLab, items: [{ symbol: text, href: labToolUrl(text) }] };
  }
  const items = suggestChords(text).map(symbol => parseChordSymbolInput(symbol) ? { symbol } : { symbol, href: labToolUrl(symbol) });
  if (!fromLink && !items.length) return null;
  return {
    text: format(fromLink ? messages.value.unreadLink : messages.value.unread, { text, chord: selectedSymbol.value }),
    label: messages.value.didYouMean,
    items
  };
});
const emptyHelp = computed(() => state.triadSet.value !== "all" && !state.stringSetAllowed.value
  ? messages.value.stringSetHelp
  : messages.value.noShapesHelp);
const rootStringOptions = computed(() => [
  { value: "all", label: common.value.all },
  ...["6", "5", "4", "3", "2", "1"].map(value => ({ value, label: messages.value[`string${value}`] }))
]);

function format(template, variables) {
  return String(template).replace(/\{\{\s*([\w.-]+)\s*\}\}/g, (match, name) =>
    Object.prototype.hasOwnProperty.call(variables, name) ? String(variables[name]) : match
  );
}

function dispatchShapesRendered() {
  window.dispatchEvent(new CustomEvent("dictionary:shapes-rendered", { detail: { root: shapeGrid.value } }));
}

// New cards start their draw-in before the first paint, so a shape never shows
// finished and then replays.
async function transitionShapes(update, scrollTarget = null) {
  update();
  await nextTick();
  dispatchShapesRendered();
  if (scrollTarget) scrollTarget.value?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function selectRoot(pitch) {
  transitionShapes(() => state.selectRoot(pitch));
}

function selectChord(chordId) {
  transitionShapes(() => state.selectChord(chordId), dictionaryDetail);
}

function search(event) {
  const value = event.target.value;
  if (parseChordSymbolInput(value)) transitionShapes(() => state.setSearch(value));
  else state.setSearch(value);
}

// Typing only updates the result; Enter or a suggestion also goes to it.
function goToResult(event) {
  if (!parseChordSymbolInput(state.searchText.value)) return;
  event?.target.blur();
  scrollToResult(dictionaryDetail.value);
}

async function pickSuggestion(symbol) {
  await transitionShapes(() => state.setSearch(symbol));
  goToResult();
}

function selectPosition(value) {
  transitionShapes(() => state.setPosition(value));
}

function selectRootString(value) {
  transitionShapes(() => state.setRootString(value));
}

function selectTriadSet(value) {
  transitionShapes(() => state.setTriadSet(value));
}

function previousPage() {
  transitionShapes(state.previousPage, shapeGrid);
}

function nextPage() {
  transitionShapes(state.nextPage, shapeGrid);
}

async function playChord() {
  const frets = state.filteredVoicings.value[0]?.frets;
  if (!frets) return;
  try {
    await audioPlayer.play({ frets, tuningMidi: TUNING_MIDI, onStateChange: value => { isPlaying.value = value; } });
  } catch (error) {
    isPlaying.value = false;
    console.error("Chord audio playback failed:", error);
  }
}

onMounted(() => nextTick(dispatchShapesRendered));
onUnmounted(() => audioPlayer.dispose(value => { isPlaying.value = value; }));
</script>

<template>
  <main class="tracks-page chord-dictionary-page v3-tool-page" id="main-content">
    <ToolPageHeading
      heading-class="dictionary-heading"
      aside="standardTuning"
      :eyebrow="messages.eyebrow"
    >
      <h1>{{ messages.title }}</h1>
      <p class="hero-tagline signature-slogan">{{ messages.tagline }}</p>
    </ToolPageHeading>

    <section class="dictionary-workspace" aria-labelledby="dictionaryBrowseTitle">
      <div class="dictionary-browser">
        <div class="dictionary-browser-heading">
          <div>
            <p class="dictionary-kicker">{{ messages.step }}</p>
            <h2 id="dictionaryBrowseTitle">{{ messages.browseTitle }}</h2>
          </div>
          <label class="dictionary-search" for="chordSearch">
            <span>{{ messages.searchLabel }}</span>
            <input id="chordSearch" type="search" :value="state.searchText.value" :placeholder="messages.searchPlaceholder" autocomplete="off" @input="search" @keydown.enter="goToResult">
          </label>
        </div>

        <p class="dictionary-notice" role="status">
          <template v-if="notice">
            {{ notice.text }}
            <ChordSuggestions v-if="notice.items.length" :items="notice.items" :label="notice.label" @pick="pickSuggestion" />
          </template>
        </p>

        <fieldset class="dictionary-root-field">
          <legend>{{ messages.rootNote }}</legend>
          <div class="dictionary-root-grid" id="dictionaryRootGrid">
            <button
              v-for="(root, pitch) in ROOTS"
              :key="root"
              type="button"
              :data-root="pitch"
              :class="{ 'is-selected': state.rootPitch.value === pitch }"
              :aria-pressed="String(state.rootPitch.value === pitch)"
              @click="selectRoot(pitch)"
            >{{ rootButtonLabel(pitch) }}</button>
          </div>
        </fieldset>

        <div class="dictionary-categories" id="chordCategoryList" aria-live="polite">
          <section v-for="category in state.categories.value" :key="category.id" class="dictionary-category">
            <div class="dictionary-category-heading">
              <div><h3>{{ messages.categories[category.id].name }}</h3><p>{{ messages.categories[category.id].description }}</p></div>
              <span>{{ category.chords.length }}</span>
            </div>
            <div class="dictionary-quality-grid">
              <button
                v-for="chord in category.chords"
                :key="chord.id"
                type="button"
                class="dictionary-quality-button"
                :data-chord-id="chord.id"
                :class="{ 'is-selected': state.chordId.value === chord.id }"
                :aria-pressed="String(state.chordId.value === chord.id)"
                @click="selectChord(chord.id)"
              ><strong>{{ messages.types[chord.id].name }}</strong><span>{{ qualityButtonSymbol(chord) }}</span></button>
            </div>
          </section>
          <div v-if="!state.categories.value.length && !notice" class="dictionary-empty">
            <strong>{{ messages.noTypes }}</strong>
            <span>{{ messages.noTypesHelp }}</span>
          </div>
        </div>
      </div>

      <aside ref="dictionaryDetail" class="dictionary-detail" aria-labelledby="selectedChordName">
        <div class="v3-selected-band">
          <div class="dictionary-detail-heading">
            <div>
              <p class="dictionary-kicker">{{ messages.selectedChord }}</p>
              <h2 id="selectedChordName">{{ selectedName }}</h2>
              <p id="selectedChordDescription">{{ selectedDescription }}</p>
            </div>
            <button class="dictionary-play-button" id="playChordButton" type="button" :disabled="isPlaying" @click="playChord">
              <span aria-hidden="true">&#9654;</span><span>{{ isPlaying ? messages.playing : messages.playChord }}</span>
            </button>
          </div>

          <dl class="dictionary-facts">
            <div><dt>{{ messages.symbol }}</dt><dd id="selectedChordSymbol">{{ selectedSymbol }}</dd></div>
            <div><dt>{{ messages.formula }}</dt><dd id="selectedChordFormula">{{ state.chord.value.formula.join(" · ") }}</dd></div>
            <div><dt>{{ messages.notes }}</dt><dd id="selectedChordNotes">{{ selectedNotes }}</dd></div>
          </dl>

          <div class="dictionary-related-actions" id="dictionaryRelatedActions" :aria-label="messages.relatedTools">
            <a v-if="toolUrls.scale" :href="toolUrls.scale">{{ scaleLinkText }}</a>
            <a :href="toolUrls.progressions">{{ messages.buildProgressions }}</a>
            <a :href="toolUrls.fretboard">{{ messages.practiceNotes }}</a>
          </div>
        </div>

        <div class="dictionary-shape-heading">
          <div><h3>{{ messages.availableShapes }}</h3><p>{{ messages.shapeHelp }}</p></div>
          <span id="shapeCount">{{ shapeCountText }}</span>
        </div>

        <div class="dictionary-position-filter" id="shapePositionFilter" :aria-label="messages.positionFilterLabel">
          <span>{{ messages.position }}</span>
          <button type="button" :class="{ 'is-selected': state.position.value === 'all' }" :aria-pressed="String(state.position.value === 'all')" data-position="all" @click="selectPosition('all')">{{ common.all }}</button>
          <button
            v-for="fret in POSITION_TARGETS"
            :key="fret"
            type="button"
            :data-position="fret"
            :class="{ 'is-selected': state.position.value === String(fret) }"
            :aria-pressed="String(state.position.value === String(fret))"
            @click="selectPosition(String(fret))"
          >{{ format(messages.near, { fret }) }}</button>
        </div>

        <div class="dictionary-position-filter dictionary-root-string-filter" id="shapeRootStringFilter" :aria-label="messages.rootStringFilterLabel">
          <span>{{ messages.rootString }}</span>
          <button
            v-for="item in rootStringOptions"
            :key="item.value"
            type="button"
            :data-root-string="item.value"
            :class="{ 'is-selected': state.rootString.value === item.value }"
            :aria-pressed="String(state.rootString.value === item.value)"
            @click="selectRootString(item.value)"
          >{{ item.label }}</button>
        </div>

        <div class="dictionary-position-filter dictionary-triad-filter" id="shapeTriadFilter" :aria-label="messages.stringSetFilterLabel">
          <span>{{ messages.stringSet }}</span>
          <button
            v-for="item in [{ value: 'all', label: messages.allShapes }, { value: 'top-three', label: messages.topThree }, { value: 'top-four', label: messages.topFour }, { value: 'top-five', label: messages.topFive }]"
            :key="item.value"
            type="button"
            :data-triad-set="item.value"
            :class="{ 'is-selected': state.triadSet.value === item.value }"
            :aria-pressed="String(state.triadSet.value === item.value)"
            @click="selectTriadSet(item.value)"
          >{{ item.label }}</button>
        </div>

        <div ref="shapeGrid" class="dictionary-shape-grid" id="chordShapeGrid">
          <ChordDictionaryDiagram
            v-for="(voicing, index) in state.visibleVoicings.value"
            :key="`${shapeStartIndex + index}-${voicing.frets.join(',')}`"
            :chord="state.chord.value"
            :index="shapeStartIndex + index"
            :messages="messages"
            :root-pitch="state.rootPitch.value"
            :root-text="state.rootText.value"
            :voicing="voicing"
          />
          <div v-if="!state.filteredVoicings.value.length" class="dictionary-empty">
            <strong>{{ messages.noShapesTitle }}</strong>
            <span>{{ emptyHelp }}</span>
          </div>
        </div>
        <nav class="dictionary-pagination" id="shapePagination" :aria-label="messages.pagesLabel" :hidden="state.pageCount.value <= 1">
          <button id="previousShapesButton" type="button" :disabled="state.page.value === 0" @click="previousPage">{{ common.previous }}</button>
          <span id="shapePageStatus" aria-live="polite">{{ format(messages.pageStatus, { page: state.page.value + 1, total: state.pageCount.value }) }}</span>
          <button id="nextShapesButton" type="button" :disabled="state.page.value >= state.pageCount.value - 1" @click="nextPage">{{ common.next }}</button>
        </nav>
      </aside>
    </section>
  </main>
</template>
