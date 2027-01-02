const FADE_OUT_SECONDS = 0.04;

export function createChordDictionaryAudioPlayer({
  createContext = () => {
    const AudioContextConstructor = globalThis.AudioContext || globalThis.webkitAudioContext;
    return new AudioContextConstructor();
  },
  setTimeoutFn = globalThis.setTimeout,
  clearTimeoutFn = globalThis.clearTimeout
} = {}) {
  let audioContext = null;
  let playing = false;
  let completionTimer = 0;
  let output = null;
  let notifyStopped = null;
  let latestRequest = 0;
  const activeOscillators = new Set();

  function context() {
    if (!audioContext) audioContext = createContext();
    return audioContext;
  }

  function finish(onStateChange) {
    playing = false;
    completionTimer = 0;
    notifyStopped = null;
    onStateChange?.(false);
  }

  // Fades the sounding chord out quickly, without a click, so the next one can start.
  function stopCurrent(audio) {
    if (!playing) return;
    clearTimeoutFn(completionTimer);
    const now = audio.currentTime;
    output.gain.setValueAtTime(1, now);
    output.gain.exponentialRampToValueAtTime(0.0001, now + FADE_OUT_SECONDS);
    activeOscillators.forEach(oscillator => oscillator.stop(now + FADE_OUT_SECONDS));
    activeOscillators.clear();
    finish(notifyStopped);
  }

  async function play({ frets, tuningMidi, onStateChange }) {
    if (!Array.isArray(frets) || !frets.some(fret => fret >= 0)) return false;
    const request = latestRequest += 1;
    const audio = context();
    if (audio.state === "suspended") await audio.resume();
    // A later click, or leaving the page, while the browser was starting audio wins.
    if (request !== latestRequest) return false;
    stopCurrent(audio);
    playing = true;
    notifyStopped = onStateChange;
    onStateChange?.(true);
    output = audio.createGain();
    output.gain.setValueAtTime(1, audio.currentTime);
    output.connect(audio.destination);
    const startTime = audio.currentTime + 0.04;
    frets.forEach((fret, stringIndex) => {
      if (fret < 0) return;
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      const noteStart = startTime + stringIndex * 0.035;
      const midi = tuningMidi[stringIndex] + fret;
      const frequency = 440 * Math.pow(2, (midi - 69) / 12);
      oscillator.type = "triangle";
      oscillator.frequency.setValueAtTime(frequency, noteStart);
      gain.gain.setValueAtTime(0.0001, noteStart);
      gain.gain.exponentialRampToValueAtTime(0.11, noteStart + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + 1.05);
      oscillator.connect(gain);
      gain.connect(output);
      activeOscillators.add(oscillator);
      oscillator.onended = () => activeOscillators.delete(oscillator);
      oscillator.start(noteStart);
      oscillator.stop(noteStart + 1.1);
    });
    completionTimer = setTimeoutFn(() => finish(onStateChange), 1400);
    return true;
  }

  function dispose(onStateChange) {
    latestRequest += 1;
    if (completionTimer) clearTimeoutFn(completionTimer);
    activeOscillators.forEach(oscillator => {
      try { oscillator.stop(); } catch (error) { /* Oscillator may already have ended. */ }
    });
    activeOscillators.clear();
    if (playing) onStateChange?.(false);
    playing = false;
    completionTimer = 0;
    notifyStopped = null;
  }

  return {
    dispose,
    get isPlaying() { return playing; },
    play
  };
}
