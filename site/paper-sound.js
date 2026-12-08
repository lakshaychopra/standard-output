// The sound of a page turning, made in the browser from filtered noise: no audio file to load.
// A turn has three parts: the crackle as the paper lifts and bends, the swish of air as it crosses,
// and the snap as it lands. Paper is bright: almost all of its sound is above 2 kHz. Energy lower
// than that makes a turn sound like a block sliding over a table.
// The reader turns it off with the strip button, and the choice is kept for the next visit.
(() => {
  "use strict";

  const STORE_KEY = "standard-output:page-sound";
  const VOLUME = 0.9;
  const NOISE_LEVEL = 0.25;
  // The shortest gap between two ticks of the crackle, in seconds. Closer ticks blur into hiss.
  const TICK_GAP = 0.011;
  let context = null;
  let noise = null;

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

  // Two seconds of quiet white noise. A sound starts at a random point in the first 0.4 seconds,
  // so each turn sounds a little different. NOISE_LEVEL keeps a turn as loud as the reader expects.
  function noiseBuffer(ac) {
    if (noise) return noise;
    const length = ac.sampleRate * 2;
    const buffer = ac.createBuffer(1, length, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * NOISE_LEVEL;
    noise = buffer;
    return buffer;
  }

  function source(ac, start, length) {
    const node = ac.createBufferSource();
    node.buffer = noiseBuffer(ac);
    node.start(start, Math.random() * 0.4, length);
    return node;
  }

  function filter(ac, type, frequency, q = 0.7) {
    const node = ac.createBiquadFilter();
    node.type = type;
    node.frequency.value = frequency;
    node.Q.value = q;
    return node;
  }

  function chain(...nodes) {
    nodes.reduce((from, to) => from.connect(to));
    return nodes[nodes.length - 1];
  }

  // The air the sheet moves: a breathy band that rises in pitch as the page speeds up.
  function swish(ac, out, t0, seconds) {
    const band = filter(ac, "bandpass", 1800, 0.6);
    band.frequency.setValueAtTime(1800, t0);
    band.frequency.linearRampToValueAtTime(4200, t0 + seconds * 0.5);
    band.frequency.linearRampToValueAtTime(2200, t0 + seconds);
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(0.1, t0 + seconds * 0.25);
    gain.gain.linearRampToValueAtTime(0.16, t0 + seconds * 0.5);
    gain.gain.linearRampToValueAtTime(0.05, t0 + seconds * 0.85);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    chain(source(ac, t0, seconds), filter(ac, "highpass", 900), band, gain, out);
  }

  // count random times in [from, from + span], skewed toward the start by skew > 1, and at least TICK_GAP apart.
  function tickTimes(count, from, span, skew) {
    const raw = Array.from({ length: count }, () => from + span * Math.random() ** skew).sort((a, b) => a - b);
    return raw.reduce((kept, t) => (kept.length && t - kept.at(-1) < TICK_GAP ? kept : [...kept, t]), []);
  }

  // The crackle: short, sharp ticks of bright noise, as the fibres of a bending sheet flex.
  // Each tick rises in 1.5 ms and dies away in a few ms, which is what makes it crisp rather than a hiss.
  function crackle(ac, out, t0, seconds, { count, level, skew }) {
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0, t0);
    tickTimes(count, t0, seconds, skew).forEach((t) => {
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(level * (0.35 + Math.random() * 0.65), t + 0.0015);
      gain.gain.setTargetAtTime(0, t + 0.0015, 0.003 + Math.random() * 0.005);
    });
    const crisp = filter(ac, "peaking", 5200, 1.1);
    crisp.gain.value = 6;
    chain(source(ac, t0, seconds + 0.05), filter(ac, "highpass", 2400), crisp, gain, out);
  }

  // The landing: a quick, airy snap as the sheet meets the page under it. No low thump: paper has no weight to knock with.
  function snap(ac, out, landing) {
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0, landing);
    gain.gain.linearRampToValueAtTime(0.22, landing + 0.003);
    gain.gain.setTargetAtTime(0, landing + 0.003, 0.018);
    chain(source(ac, landing, 0.12), filter(ac, "bandpass", 2600, 0.8), gain, out);
  }

  const LIFT = Object.freeze({ count: 9, level: 0.5, skew: 1.6 });

  // A turn rustles all the way across: more ticks while the sheet bends, in the first half.
  const rustle = (seconds) => ({ count: Math.round(seconds * 34), level: 0.3, skew: 1.4 });

  // A new output for one sound, a little louder or softer each time, as no two turns are the same.
  function begin() {
    if (!enabled) return null;
    const ac = audio();
    if (!ac) return null;
    const out = ac.createGain();
    out.gain.value = VOLUME * (0.85 + Math.random() * 0.3);
    out.connect(ac.destination);
    return { ac, out, t0: ac.currentTime + 0.01 };
  }

  // A turn of ms milliseconds. A page that the reader lifted already made its lift crackle, so lifted skips it.
  function play(ms, { lifted = false } = {}) {
    const s = begin();
    if (!s) return;
    const seconds = ms / 1000;
    swish(s.ac, s.out, s.t0, seconds);
    if (!lifted) crackle(s.ac, s.out, s.t0, 0.16, LIFT);
    crackle(s.ac, s.out, s.t0, seconds * 0.85, rustle(seconds));
    snap(s.ac, s.out, s.t0 + seconds * 0.92);
  }

  // The crackle alone, as the reader takes hold of a page.
  function lift() {
    const s = begin();
    if (s) crackle(s.ac, s.out, s.t0, 0.16, LIFT);
  }

  function setEnabled(on) {
    enabled = Boolean(on);
    saveChoice(enabled);
  }

  window.paperSound = Object.freeze({ play, lift, setEnabled, isEnabled: () => enabled });
})();
