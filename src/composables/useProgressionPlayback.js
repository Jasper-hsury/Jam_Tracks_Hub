import { readonly, ref } from "vue";
import { TUNING_MIDI } from "../music/chordDictionary.mjs";
import { rootPositionShape } from "../music/chordProgressions.mjs";
import { createProgressionPlayer } from "../services/progressionAudio.mjs";

export const TEMPO = Object.freeze({ min: 50, max: 180, step: 5, start: 90 });

// Plays the progressions on screen. `progressions` is read at every bar, so a new key is heard at once.
export function useProgressionPlayback(progressions, { player = createProgressionPlayer({ tuningMidi: TUNING_MIDI }) } = {}) {
  const bpm = ref(TEMPO.start);
  const loop = ref(true);
  // The bar that sounds: { progression, bar, single }. single: one bar was pressed, nothing follows it.
  const playing = ref(null);

  const barsOf = progression => progressions.value[progression].bars;
  const fretsOf = ({ chord }) => rootPositionShape(chord).voicing.frets;
  const clear = () => { playing.value = null; };

  function report(error) {
    clear();
    console.error("Progression playback failed:", error);
  }

  function start(progression, bar = 0) {
    return player.play({
      fretsAt: index => fretsOf(barsOf(progression)[index]),
      nextBar: index => index + 1 < barsOf(progression).length ? index + 1 : loop.value ? 0 : -1,
      bpm: () => bpm.value,
      onBar: index => { playing.value = { progression, bar: index, single: false }; },
      onEnd: clear
    }, bar).catch(report);
  }

  function toggle(progression) {
    const active = playing.value && !playing.value.single && playing.value.progression === progression;
    return active ? player.stop() : start(progression);
  }

  function hearBar(progression, bar) {
    return player.playOnce(fretsOf(barsOf(progression)[bar]), {
      onStart: () => { playing.value = { progression, bar, single: true }; },
      onEnd: clear
    }).catch(report);
  }

  // Call after the chords changed: the same bar starts again with its new chord.
  function restart() {
    if (!playing.value) return;
    const { progression, bar, single } = playing.value;
    if (single) player.stop();
    else start(progression, bar);
  }

  function changeTempo(direction) {
    bpm.value = Math.min(TEMPO.max, Math.max(TEMPO.min, bpm.value + direction * TEMPO.step));
    player.refresh();
  }

  function toggleLoop() {
    loop.value = !loop.value;
    player.refresh();
  }

  return {
    bpm: readonly(bpm),
    changeTempo,
    hearBar,
    loop: readonly(loop),
    playing: readonly(playing),
    restart,
    stop: () => player.stop(),
    toggle,
    toggleLoop
  };
}
