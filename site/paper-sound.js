// The sound of a page turning, made in the browser from filtered noise: no audio file to load.
// Its shape is measured from a recording of a real page flip. A flip has three parts:
// a breathy swish as the page lifts, two loud flaps as it whips over the top, and a short, darker fade as it
// settles. The flaps are 15 dB louder than the swish, and most of their sound is between 1 and 5 kHz.
// The reader turns it off with the strip button, and the choice is kept for the next visit.
(() => {
  "use strict";

  const STORE_KEY = "standard-output:page-sound";
  const VOLUME = 0.9;
  // A longer or shorter turn stretches the sound, within these limits.
  const STRETCH = Object.freeze({ min: 0.6, max: 1.2 });
  // The sound ends at this share of the turn, as the page comes down.
  const SOUND_SHARE = 0.7;
  // The shortest gap between two spikes of a flap, in seconds. Closer spikes blur into hiss.
  const SPIKE_GAP = 0.0025;

  // Times in seconds from the start of the sound, at a stretch of 1. Levels are gains before VOLUME.
  const FLIP = Object.freeze({
    end: 0.57,
    swish: Object.freeze({ start: 0, end: 0.25, level: 0.075 }),
    flaps: Object.freeze([
      Object.freeze({ at: 0.245, span: 0.035, spikes: 10, level: 1.3 }),
      Object.freeze({ at: 0.355, span: 0.07, spikes: 22, level: 1.8 }),
    ]),
    // The rustle under the flaps: the page keeps moving the air between the two snaps.
    bed: Object.freeze([
      [0.235, 0], [0.25, 0.32], [0.3, 0.2], [0.35, 0.36], [0.41, 0.28], [0.43, 0],
    ]),
    tail: Object.freeze({ start: 0.41, length: 0.16, hold: 0.07, level: 0.12 }),
  });
  // A page that the reader lifted already made its swish. Its sound starts here, just before the first flap.
  const LIFTED_FROM = 0.19;

  let context = null;
  const noises = new WeakMap();

  function readChoice() {
    try {
      return localStorage.getItem(STORE_KEY) !== "off";
    } catch {
      return true;
    }
  }

  function saveChoice(on) {
    try {
      localStorage.setItem(STORE_KEY, on ? "on" : "off");
    } catch {
      // A private window can refuse storage. The choice then lasts for this visit only.
    }
  }

  let enabled = readChoice();

  // The browser allows sound only after the reader acts, so the context starts on the first turn.
  function audio() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return null;
    context = context || new Context();
    // A refused resume only means this turn is silent. The next turn tries again.
    if (context.state === "suspended") context.resume().catch(() => {});
    return context;
  }

  // Two seconds of white noise for each audio context. A sound starts at a random point in the first 0.4 seconds,
  // so each turn sounds a little different.
  function noiseBuffer(ac) {
    const kept = noises.get(ac);
    if (kept) return kept;
    const length = ac.sampleRate * 2;
    const buffer = ac.createBuffer(1, length, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    noises.set(ac, buffer);
    return buffer;
  }

  function source(ac, start, length) {
    const node = ac.createBufferSource();
    node.buffer = noiseBuffer(ac);
    node.start(start, Math.random() * 0.4, length);
    return node;
  }

  function filter(ac, type, frequency, q = 0.7, gain = 0) {
    const node = ac.createBiquadFilter();
    node.type = type;
    node.frequency.value = frequency;
    node.Q.value = q;
    node.gain.value = gain;
    return node;
  }

  function chain(...nodes) {
    nodes.reduce((from, to) => from.connect(to));
    return nodes[nodes.length - 1];
  }

  const vary = (share) => 1 + (Math.random() * 2 - 1) * share;

  // A noise voice: noise through a gain, then through the filters of its part.
  function voice(ac, out, at, seconds, filters) {
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0, at.start);
    chain(source(ac, at.start, seconds + 0.05), gain, ...filters, out);
    return gain.gain;
  }

  // The swish is bright: most of its sound is from 1 to 6 kHz, highest at 4 kHz.
  const swishFilters = (ac, tone) => [
    filter(ac, "highpass", 800 * tone),
    filter(ac, "peaking", 4000 * tone, 1, 3),
    filter(ac, "lowpass", 6500),
  ];

  // The swish: the air the page moves as it lifts.
  function swish(ac, out, plan) {
    const { swish: part } = FLIP;
    const start = plan.time(Math.max(part.start, plan.from));
    const end = plan.time(part.end);
    if (end <= start) return;
    const level = part.level * plan.level;
    const g = voice(ac, out, { start }, end - start, swishFilters(ac, plan.tone));
    g.linearRampToValueAtTime(level * 0.6, start + 0.02);
    g.linearRampToValueAtTime(level, Math.max(start + 0.03, plan.time(0.12)));
    g.setValueAtTime(level, Math.max(start + 0.03, end - 0.04));
    g.linearRampToValueAtTime(0, end);
  }

  // count random times in [from, from + span], at least SPIKE_GAP apart.
  function spikeTimes(count, from, span) {
    const raw = Array.from({ length: count }, () => from + span * Math.random()).sort((a, b) => a - b);
    return raw.reduce((kept, t) => (kept.length && t - kept.at(-1) < SPIKE_GAP ? kept : [...kept, t]), []);
  }

  // The filters of the flaps: most of the sound from 1 to 4 kHz, with some body down to 200 Hz.
  const flapFilters = (ac, plan) => [
    filter(ac, "highpass", 180),
    filter(ac, "bandpass", 2000 * plan.tone, 0.7),
    filter(ac, "lowpass", 4500),
  ];

  // A flap: a cluster of loud spikes, as the sheet snaps taut and slack while it whips over.
  // Each spike rises in a millisecond and dies away in a few, which makes it a crackle and not a click.
  function spikes(gain, plan) {
    FLIP.flaps.forEach((flap) => {
      const from = plan.time(flap.at);
      const span = plan.time(flap.at + flap.span) - from;
      spikeTimes(flap.spikes, from, span).forEach((t) => {
        gain.setValueAtTime(0, t);
        gain.linearRampToValueAtTime(flap.level * plan.level * (0.4 + Math.random() * 0.6), t + 0.001);
        gain.setTargetAtTime(0, t + 0.001, 0.003 + Math.random() * 0.005);
      });
    });
  }

  function flaps(ac, out, plan) {
    const start = plan.time(FLIP.bed[0][0]);
    const seconds = plan.time(FLIP.bed.at(-1)[0]) - start;
    const shape = flapFilters(ac, plan);
    const into = shape[0];
    chain(...shape, out);
    const bed = voice(ac, into, { start }, seconds, []);
    FLIP.bed.forEach(([t, level]) => bed.linearRampToValueAtTime(level * plan.level, plan.time(t)));
    spikes(voice(ac, into, { start }, seconds, []), plan);
  }

  // The fade as the page settles: darker, highest at 2 kHz, with little above 3 kHz. It holds, then dies away.
  function tail(ac, out, plan) {
    const { tail: part } = FLIP;
    const start = plan.time(part.start);
    const held = plan.time(part.start + part.hold);
    const end = plan.time(part.start + part.length);
    const g = voice(ac, out, { start }, end - start, [
      filter(ac, "highpass", 200),
      filter(ac, "peaking", 2000 * plan.tone, 1.2, 4),
      filter(ac, "lowpass", 2200 * plan.tone, 0.8),
    ]);
    g.linearRampToValueAtTime(part.level * plan.level, start + 0.01);
    g.setValueAtTime(part.level * plan.level, held);
    g.setTargetAtTime(0, held, (end - held) / 4);
  }

  // When each part of the flip sounds. from: where in the flip the sound starts. seconds: how long the turn takes.
  // The sound is stretched to end at SOUND_SHARE of the turn, and varies a little each time.
  function planFlip(t0, seconds, from) {
    const fit = (SOUND_SHARE * seconds) / (FLIP.end - from);
    const stretch = Math.min(STRETCH.max, Math.max(STRETCH.min, fit)) * vary(0.05);
    return {
      from,
      level: vary(0.12),
      tone: vary(0.08),
      time: (t) => t0 + (Math.max(t, from) - from) * stretch,
    };
  }

  // Schedules one flip on any audio context, at its current time. An offline context can render it to a buffer.
  function render(ac, out, ms, { lifted = false } = {}) {
    const plan = planFlip(ac.currentTime + 0.01, ms / 1000, lifted ? LIFTED_FROM : 0);
    swish(ac, out, plan);
    flaps(ac, out, plan);
    tail(ac, out, plan);
  }

  // A new output for one sound, a little louder or softer each time, as no two turns are the same.
  function output() {
    if (!enabled) return null;
    const ac = audio();
    if (!ac) return null;
    const out = ac.createGain();
    out.gain.value = VOLUME * vary(0.15);
    out.connect(ac.destination);
    return { ac, out };
  }

  // A turn of ms milliseconds. A page that the reader lifted already made its swish, so lifted starts at the flaps.
  function play(ms, options) {
    const s = output();
    if (s) render(s.ac, s.out, ms, options);
  }

  // The swish alone, softer and shorter, as the reader takes hold of a page.
  function lift() {
    const s = output();
    if (!s) return;
    const start = s.ac.currentTime + 0.01;
    const g = voice(s.ac, s.out, { start }, 0.22, swishFilters(s.ac, 1));
    g.linearRampToValueAtTime(FLIP.swish.level * 0.6, start + 0.02);
    g.setTargetAtTime(0, start + 0.08, 0.04);
  }

  function setEnabled(on) {
    enabled = Boolean(on);
    saveChoice(enabled);
  }

  window.paperSound = Object.freeze({ play, lift, render, setEnabled, isEnabled: () => enabled });
})();
