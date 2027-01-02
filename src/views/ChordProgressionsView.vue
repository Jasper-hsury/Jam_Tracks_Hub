<script setup>
import { computed, onUnmounted } from "vue";
import ProgressionLibrary from "../components/chords/ProgressionLibrary.vue";
import ToolPageHeading from "../components/site/ToolPageHeading.vue";
import { useChordProgressions } from "../composables/useChordProgressions.js";
import { useProgressionPlayback } from "../composables/useProgressionPlayback.js";
import { useSiteLocale } from "../i18n/useSiteLocale.js";
import { PROGRESSION_COPY_TRANSLATION_KEYS } from "../music/chordProgressions.mjs";
import englishMessages from "../../locales/en/common.json";
import traditionalChineseMessages from "../../locales/zh-TW/common.json";

const localeMessages = {
  en: englishMessages,
  "zh-TW": traditionalChineseMessages
};
const { language } = useSiteLocale();
const messages = computed(() => {
  const locale = localeMessages[language.value] || localeMessages.en;
  return {
    ...locale.pages.chordProgressions,
    dictionaryLabel: locale.nav.chordDictionary
  };
});
const copyMessages = computed(() => (localeMessages[language.value] || localeMessages.en).progression.extra);
const state = useChordProgressions();
const playback = useProgressionPlayback(state.progressions);
const keyName = computed(() => keyText(state.selectedKey.value));
const choices = computed(() => [
  {
    id: "keyModeToggle",
    label: messages.value.switchMode,
    selected: state.mode.value,
    select: mode => changeSongs(() => state.setMode(mode)),
    options: [
      { value: "major", label: messages.value.major },
      { value: "minor", label: messages.value.minor }
    ]
  },
  {
    id: "chordTypeToggle",
    label: messages.value.chordType,
    selected: state.extension.value,
    select: extension => changeChords(() => state.setExtension(extension)),
    options: [
      { value: "triads", label: messages.value.triads },
      { value: "sevenths", label: messages.value.sevenths }
    ]
  }
]);

function format(template, variables) {
  return String(template).replace(/\{\{\s*([\w.-]+)\s*\}\}/g, (match, name) =>
    Object.prototype.hasOwnProperty.call(variables, name) ? String(variables[name]) : match
  );
}

function translateCopy(value) {
  const key = PROGRESSION_COPY_TRANSLATION_KEYS[value];
  const segment = key?.split(".").at(-1);
  return segment && copyMessages.value[segment] ? copyMessages.value[segment] : value;
}

function keyText({ key }) {
  const [tonic, mode] = key.split(" ");
  return format(mode === "minor" ? messages.value.minorKey : messages.value.majorKey, { tonic });
}

// A new key or chord type plays on from the same bar, with its new chord.
function changeChords(update) {
  change(update);
  playback.restart();
}

// Another style, or major instead of minor, shows other progressions.
function changeSongs(update) {
  playback.stop();
  change(update);
}

// The address bar always describes the page on screen, so a reload or a shared link opens it again.
function change(update) {
  update();
  if (!globalThis.history?.replaceState) return;
  const url = new URL(globalThis.location.href);
  Object.entries(state.addressParams.value).forEach(([name, value]) => {
    if (value) url.searchParams.set(name, value);
    else url.searchParams.delete(name);
  });
  globalThis.history.replaceState(globalThis.history.state, "", url);
}

onUnmounted(playback.stop);
</script>

<template>
  <main class="tracks-page chord-progressions-page chord-finder-page v3-tool-page" id="main-content">
    <ToolPageHeading
      heading-class="page-heading-row"
      :eyebrow="messages.eyebrow"
    >
      <h1>{{ messages.title }}</h1>
      <p class="hero-tagline signature-slogan">{{ messages.tagline }}</p>
    </ToolPageHeading>

    <section class="chord-finder-panel" :aria-label="messages.pickerLabel">
      <div class="progression-choices">
        <div v-for="group in choices" :id="group.id" :key="group.id" class="v3-mode-buttons" role="group" :aria-label="group.label">
          <button
            v-for="option in group.options"
            :key="option.value"
            type="button"
            :data-choice="option.value"
            :aria-pressed="String(group.selected === option.value)"
            @click="group.select(option.value)"
          >{{ option.label }}</button>
        </div>
      </div>
      <div class="progression-key-grid" role="group" :aria-label="messages.selectKey">
        <button
          v-for="button in state.keyButtons.value"
          :key="button.definition.majorKey"
          class="key-button"
          type="button"
          :aria-label="format(messages.progressionsFor, { key: keyText(button) })"
          :aria-pressed="String(button.selected)"
          @click="changeChords(() => state.selectKey(button.definition))"
        >{{ button.label }}</button>
      </div>
    </section>

    <section class="chord-finder-band" aria-labelledby="selectedKeyName">
      <div>
        <h2 id="selectedKeyName" aria-live="polite">{{ keyName }}</h2>
        <p class="progression-key-notes">
          <span>{{ format(messages.notesInKey, { key: keyName }) }}</span>
          <strong>{{ state.selectedKey.value.notes.join(" · ") }}</strong>
        </p>
      </div>
      <div class="progression-playback">
        <div class="progression-tempo" role="group" :aria-label="messages.tempo">
          <button type="button" :aria-label="messages.slower" @click="playback.changeTempo(-1)">−</button>
          <output aria-live="polite">{{ playback.bpm.value }} BPM</output>
          <button type="button" :aria-label="messages.faster" @click="playback.changeTempo(1)">+</button>
        </div>
        <button
          class="progression-loop"
          type="button"
          :aria-label="messages.loop"
          :aria-pressed="String(playback.loop.value)"
          @click="playback.toggleLoop"
        >{{ playback.loop.value ? messages.loopOn : messages.loopOff }}</button>
      </div>
    </section>

    <section class="progression-library" :aria-label="messages.commonProgressions">
      <ProgressionLibrary
        :categories="state.categories.value"
        :chords="state.chords.value"
        :messages="messages"
        :format="format"
        :playing="playback.playing.value"
        :progressions="state.progressions.value"
        :selected-style="state.style.value"
        :translate-copy="translateCopy"
        @hear-bar="playback.hearBar"
        @select-style="style => changeSongs(() => state.setStyle(style))"
        @toggle-play="playback.toggle"
      />
    </section>

    <p class="progression-own-idea">
      {{ messages.ownIdea }}
      <a href="progression-writer.html">{{ messages.writeOwn }}</a>
    </p>
  </main>
</template>
