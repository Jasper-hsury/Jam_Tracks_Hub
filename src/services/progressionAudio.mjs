const BEATS_PER_BAR = 4;
const START_DELAY_SECONDS = 0.05;
const FADE_OUT_SECONDS = 0.05;

// Strums one guitar chord per bar on the audio clock. The next bar is always
// queued while the current one sounds, so a busy or hidden page keeps time.
export function createProgressionPlayer({
  tuningMidi,
  createContext = () => {
    const AudioContextConstructor = globalThis.AudioContext || globalThis.webkitAudioContext;
    return new AudioContextConstructor();
  },
  setTimeoutFn = globalThis.setTimeout,
  clearTimeoutFn = globalThis.clearTimeout
}) {
  let audio = null;
  let latestRequest = 0;
  let timer = 0;
  let source = null;
  let current = null;
  let queued = null;

  function strum(frets, time, peak, length, spread, output) {
    return frets.flatMap((fret, string) => {
      if (fret < 0) return [];
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      const start = time + string * spread;
      oscillator.type = "triangle";
      oscillator.frequency.setValueAtTime(440 * 2 ** ((tuningMidi[string] + fret - 69) / 12), start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
      oscillator.connect(gain);
      gain.connect(output);
      oscillator.start(start);
      oscillator.stop(start + length + 0.05);
      return [oscillator];
    });
  }

  function createBar(index, frets, start, beats, beat) {
    const output = audio.createGain();
    output.gain.setValueAtTime(1, audio.currentTime);
    output.connect(audio.destination);
    const length = Math.min(beat * 1.3, 1.1);
    const oscillators = Array.from({ length: beats }, (_, step) =>
      strum(frets, start + step * beat, step ? 0.045 : 0.09, length, step ? 0.012 : 0.022, output)).flat();
    return { index, start, end: start + beats * beat, output, oscillators };
  }

  // Ends a bar early: a short fade keeps the cut from clicking.
  function silence(bar) {
    if (!bar) return;
    const now = audio.currentTime;
    bar.output.gain.setValueAtTime(1, now);
    bar.output.gain.linearRampToValueAtTime(0, now + FADE_OUT_SECONDS);
    bar.oscillators.forEach(oscillator => oscillator.stop(now + FADE_OUT_SECONDS));
  }

  function halt() {
    clearTimeoutFn(timer);
    timer = 0;
    silence(current);
    silence(queued);
    current = null;
    queued = null;
  }

  function finish() {
    const ended = source;
    halt();
    source = null;
    ended?.onEnd();
  }

  function scheduleBar(index, start) {
    return createBar(index, source.fretsAt(index), start, BEATS_PER_BAR, 60 / source.bpm());
  }

  function queueNext() {
    const index = source.nextBar(current.index);
    queued = index < 0 ? null : scheduleBar(index, Math.max(current.end, audio.currentTime + START_DELAY_SECONDS));
    clearTimeoutFn(timer);
    timer = setTimeoutFn(advance, Math.max(0, ((queued?.start ?? current.end) - audio.currentTime) * 1000));
  }

  function advance() {
    if (!queued) return finish();
    current = queued;
    source.onBar(current.index);
    queueNext();
  }

  async function begin(nextSource, build) {
    const request = latestRequest += 1;
    if (!audio) audio = createContext();
    if (audio.state !== "running") await audio.resume();
    // A later click, or leaving the page, while the browser was starting audio wins.
    if (request !== latestRequest) return;
    if (source !== nextSource) finish();
    halt();
    source = nextSource;
    build();
  }

  return {
    // source: { fretsAt(bar), nextBar(bar) or -1 to end, bpm(), onBar(bar), onEnd() }
    play: (nextSource, bar = 0) => begin(nextSource, () => {
      current = scheduleBar(bar, audio.currentTime + START_DELAY_SECONDS);
      nextSource.onBar(bar);
      queueNext();
    }),
    playOnce: (frets, { onStart, onEnd }) => begin({ onEnd }, () => {
      current = createBar(0, frets, audio.currentTime + START_DELAY_SECONDS, 1, 1);
      onStart();
      timer = setTimeoutFn(finish, (current.end - audio.currentTime) * 1000);
    }),
    // The tempo or the loop setting changed: the bar that sounds plays on, the next one follows the new setting.
    refresh() {
      if (!source?.nextBar) return;
      silence(queued);
      queueNext();
    },
    stop() {
      latestRequest += 1;
      if (audio) finish();
    }
  };
}
