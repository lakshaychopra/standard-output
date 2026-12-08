// The sound of a page turning, made in the browser from filtered noise: no audio file to load.
// A turn has three parts: the crackle as the paper lifts, the swish as it crosses, and the soft flap as it lands.
// The reader turns it off with the strip button, and the choice is kept for the next visit.
(() => {
  "use strict";

  const STORE_KEY = "standard-output:page-sound";
  const VOLUME = 0.9;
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

  // Two seconds of pink noise: softer in the highs than white noise, closer to paper. A turn starts at a
  // random point in the first 0.4 seconds, so each turn sounds a little different.
  function noiseBuffer(ac) {
    if (noise) return noise;
    const length = ac.sampleRate * 2;
    const buffer = ac.createBuffer(1, length, ac.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.2;
    }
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

  // The swish rises with the speed of the page and fades as the page slows to land.
  function swish(ac, out, t0, seconds) {
    const band = filter(ac, "bandpass", 700);
    band.frequency.setValueAtTime(700, t0);
    band.frequency.linearRampToValueAtTime(2600, t0 + seconds * 0.5);
    band.frequency.linearRampToValueAtTime(1100, t0 + seconds);
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(0.12, t0 + seconds * 0.2);
    gain.gain.linearRampToValueAtTime(0.26, t0 + seconds * 0.45);
    // A linear fade holds the swish until the flap. An exponential fade from the peak sounds cut off.
    gain.gain.linearRampToValueAtTime(0.08, t0 + seconds * 0.85);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    chain(source(ac, t0, seconds), band, gain, out);
  }

  // A few short ticks as the paper leaves the page under it.
  function crackle(ac, out, t0, seconds) {
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0, t0);
    const ticks = Array.from({ length: 5 }, () => t0 + Math.random() * seconds * 0.3).sort((a, b) => a - b);
    ticks.forEach((t) => {
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.03 + Math.random() * 0.05, t + 0.004);
      gain.gain.linearRampToValueAtTime(0, t + 0.025);
    });
    chain(source(ac, t0, seconds * 0.4), filter(ac, "highpass", 3200), gain, out);
  }

  function flap(ac, out, landing) {
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.0001, landing);
    gain.gain.linearRampToValueAtTime(0.3, landing + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, landing + 0.12);
    chain(source(ac, landing, 0.15), filter(ac, "lowpass", 520), gain, out);
  }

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

  // A turn of ms milliseconds. A page that the reader lifted already made its crackle, so lifted skips it.
  function play(ms, { lifted = false } = {}) {
    const s = begin();
    if (!s) return;
    const seconds = ms / 1000;
    swish(s.ac, s.out, s.t0, seconds);
    if (!lifted) crackle(s.ac, s.out, s.t0, seconds);
    flap(s.ac, s.out, s.t0 + seconds * 0.9);
  }

  // The crackle alone, as the reader takes hold of a page.
  function lift() {
    const s = begin();
    if (s) crackle(s.ac, s.out, s.t0, 0.6);
  }

  function setEnabled(on) {
    enabled = Boolean(on);
    saveChoice(enabled);
  }

  window.paperSound = Object.freeze({ play, lift, setEnabled, isEnabled: () => enabled });
})();
