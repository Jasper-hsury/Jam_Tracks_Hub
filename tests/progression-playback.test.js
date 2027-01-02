const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const load = file => import(path.join(root, file));

// An audio clock and timers that only move when the test says so.
function createClock({ state = "running" } = {}) {
  const clock = { now: 0, timers: new Map(), oscillators: [], resumes: [] };
  let nextId = 1;
  const parameter = () => ({ setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const audio = {
    state,
    destination: {},
    get currentTime() { return clock.now; },
    resume: () => new Promise(resolve => clock.resumes.push(() => { audio.state = "running"; resolve(); })),
    createGain: () => ({ gain: parameter(), connect() {} }),
    createOscillator: () => {
      const oscillator = {
        frequency: { setValueAtTime: value => { oscillator.hertz = value; } },
        connect() {},
        start: time => { oscillator.startTime = time; },
        stop: time => { oscillator.stopTime = time; }
      };
      clock.oscillators.push(oscillator);
      return oscillator;
    }
  };
  clock.options = {
    tuningMidi: [40, 45, 50, 55, 59, 64],
    createContext: () => audio,
    setTimeoutFn: (run, delay) => { clock.timers.set(nextId, { run, at: clock.now + delay / 1000 }); return nextId++; },
    clearTimeoutFn: id => clock.timers.delete(id)
  };
  clock.advance = seconds => {
    const end = clock.now + seconds;
    for (let count = 0; count < 1000; count += 1) {
      const [id, timer] = [...clock.timers].sort((a, b) => a[1].at - b[1].at)[0] || [];
      if (!timer || timer.at > end) break;
      clock.timers.delete(id);
      clock.now = Math.max(clock.now, timer.at);
      timer.run();
    }
    clock.now = end;
  };
  // Start times of the notes that are heard: a cancelled bar stops before it starts.
  clock.heard = () => [...new Set(clock.oscillators
    .filter(({ startTime, stopTime }) => stopTime > startTime)
    .map(({ startTime }) => Number(startTime.toFixed(3))))];
  return clock;
}

function createSource(overrides = {}) {
  const log = [];
  return {
    log,
    fretsAt: bar => [bar, -1, -1, -1, -1, -1],
    nextBar: bar => bar < 2 ? bar + 1 : -1,
    bpm: () => 120,
    onBar: bar => log.push(bar),
    onEnd: () => log.push("end"),
    ...overrides
  };
}

async function createPlayer(clockOptions) {
  const { createProgressionPlayer } = await load("src/services/progressionAudio.mjs");
  const clock = createClock(clockOptions);
  return { clock, player: createProgressionPlayer(clock.options) };
}

test("bars follow each other on the audio clock, four strums each, then the progression ends", async () => {
  const { clock, player } = await createPlayer();
  const source = createSource();
  await player.play(source);
  assert.deepEqual(source.log, [0]);
  clock.advance(7);
  assert.deepEqual(source.log, [0, 1, 2, "end"]);
  assert.deepEqual(clock.heard(), Array.from({ length: 12 }, (_, beat) => Number((0.05 + beat * 0.5).toFixed(3))));
  assert.equal(clock.timers.size, 0);
});

test("the next bar is queued while the current one sounds, so a hidden page keeps time", async () => {
  const { clock, player } = await createPlayer();
  await player.play(createSource());
  assert.ok(clock.heard().includes(2.05), "bar two is on the clock as soon as bar one starts");
  // A hidden page runs its timers up to a second late.
  clock.timers.forEach(timer => { timer.at += 0.9; });
  clock.advance(3);
  assert.ok(clock.heard().includes(4.05));
});

test("a new tempo starts with the next bar, and the bar that sounds is not cut", async () => {
  const { clock, player } = await createPlayer();
  let bpm = 120;
  await player.play(createSource({ bpm: () => bpm }));
  clock.advance(1);
  bpm = 60;
  player.refresh();
  assert.deepEqual(clock.heard(), [0.05, 0.55, 1.05, 1.55, 2.05, 3.05, 4.05, 5.05]);
});

test("stopping, or starting another progression, ends the first one once", async () => {
  const { clock, player } = await createPlayer();
  const [first, second] = [createSource(), createSource()];
  await player.play(first);
  clock.advance(0.5);
  await player.play(second);
  assert.deepEqual([first.log, second.log], [[0, "end"], [0]]);
  player.stop();
  player.stop();
  player.refresh();
  clock.advance(10);
  assert.deepEqual([first.log, second.log], [[0, "end"], [0, "end"]]);
  assert.equal(clock.timers.size, 0);
});

test("leaving, or pressing another button, while the browser starts audio wins", async () => {
  const { clock, player } = await createPlayer({ state: "suspended" });
  const [first, second] = [createSource(), createSource()];
  const starts = [player.play(first), player.play(second)];
  clock.resumes.forEach(resume => resume());
  await Promise.all(starts);
  assert.deepEqual([first.log, second.log], [[], [0]]);

  const left = await createPlayer({ state: "suspended" });
  const source = createSource();
  const start = left.player.play(source);
  left.player.stop();
  left.clock.resumes.forEach(resume => resume());
  await start;
  assert.deepEqual([source.log, left.clock.oscillators.length], [[], 0]);
});

test("the page plays the shape it shows, follows a new key, loops, and stops", async () => {
  const { useChordProgressions } = await load("src/composables/useChordProgressions.js");
  const { TEMPO, useProgressionPlayback } = await load("src/composables/useProgressionPlayback.js");
  const { clock, player } = await createPlayer();
  const state = useChordProgressions({ search: "" });
  const playback = useProgressionPlayback(state.progressions, { player });
  const midi = ({ hertz }) => Math.round(69 + 12 * Math.log2(hertz / 440));
  const bar = 4 * 60 / TEMPO.start;

  await playback.toggle(0);
  assert.deepEqual(playback.playing.value, { progression: 0, bar: 0, single: false });
  assert.deepEqual(clock.oscillators.slice(0, 5).map(midi), [48, 52, 55, 60, 64], "C is played as x32010");

  clock.advance(bar + 0.1);
  assert.equal(playback.playing.value.bar, 1);
  clock.oscillators.length = 0;
  state.selectKey(state.keyButtons.value[2].definition);
  playback.restart();
  assert.equal(playback.playing.value.bar, 1, "a new key plays on from the same bar");
  assert.equal(midi(clock.oscillators[0]) % 12, 9, "the fifth chord of D is A");

  clock.advance(bar * 3 + 0.1);
  assert.equal(playback.playing.value.bar, 0, "the loop is on");
  playback.toggleLoop();
  clock.advance(bar * 4 + 0.1);
  assert.equal(playback.playing.value, null, "without the loop it ends after the last bar");

  await playback.hearBar(1, 2);
  assert.deepEqual(playback.playing.value, { progression: 1, bar: 2, single: true });
  clock.advance(1.2);
  assert.equal(playback.playing.value, null);

  await playback.toggle(1);
  playback.toggle(1);
  assert.equal(playback.playing.value, null, "pressing it again stops it");

  for (let press = 0; press < 40; press += 1) playback.changeTempo(1);
  assert.equal(playback.bpm.value, TEMPO.max);
  for (let press = 0; press < 40; press += 1) playback.changeTempo(-1);
  assert.equal(playback.bpm.value, TEMPO.min);
});
