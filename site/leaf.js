// The turning leaf. A page bends as it turns, the way paper does when a thumb lifts it at the outer edge.
// The leaf is a copy of the page cut into vertical strips. Each strip hinges on the one before it, so
// small angles at each joint add up to a curl. The front of the leaf is the page that leaves, and the
// back is the page that arrives. book.js shows the real pages again when the leaf lands.
(() => {
  "use strict";

  const TURN_MS = 820;
  const STRIPS = 8;
  const FRAMES = 30;
  const BEND = 62;
  const SHADE = 0.34;
  const SEAM = 1;
  // "both": a leaf that falls back plays in reverse, and must hold its first frame when it gets there.
  const TIMING = Object.freeze({ duration: TURN_MS, easing: "linear", fill: "both" });

  // The page starts slowly as it lifts, crosses fast, and settles softly.
  const ease = (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);
  const clamp = (x, low, high) => Math.min(high, Math.max(low, x));

  // Each joint bends a little more than the one before it, so the curl is tightest at the free edge.
  const WEIGHTS = (() => {
    const raw = Array.from({ length: STRIPS - 1 }, (_, i) => i + 1);
    const total = raw.reduce((sum, w) => sum + w, 0);
    return Object.freeze(raw.map((w) => w / total));
  })();

  // The angle of each strip against the one before it. The first strip hinges on the spine.
  // The curl is largest mid-turn and shrinks to nothing as the page lands flat.
  function joints(p) {
    const base = 180 * ease(p);
    const bend = Math.min(BEND * Math.sin(Math.PI * p), 0.8 * (180 - base));
    return [base, ...WEIGHTS.map((w) => bend * w)];
  }

  const absolute = (relative) => relative.reduce((angles, a) => [...angles, (angles.at(-1) ?? 0) + a], []);
  const darkness = (deg) => SHADE * (1 - Math.abs(Math.cos((deg * Math.PI) / 180)));

  // Where a point of the leaf is at point p of the turn, seen from above, as a share of the page width from the spine.
  // held: how far out the point is, from 0 at the spine to 1 at the free edge. Below 0 is over the other side.
  function reachAt(p, held = 1) {
    const span = held * STRIPS;
    const across = (sum, a, j) => sum + Math.cos((a * Math.PI) / 180) * clamp(span - j, 0, 1);
    return absolute(joints(p)).reduce(across, 0) / STRIPS;
  }

  // The first p in [low, high] where test holds, found by halving. test must hold from that point to the end.
  const firstWhere = (test, low, high, steps = 24) => {
    if (steps === 0) return high;
    const mid = (low + high) / 2;
    return test(mid) ? firstWhere(test, low, mid, steps - 1) : firstWhere(test, mid, high, steps - 1);
  };

  // The point where the free edge crosses the spine. The curl carries it there before the hinge stands upright,
  // so from here on the reader sees more of the page over the other side, and a page let go lands.
  const TIPPING = firstWhere((p) => reachAt(p) <= 0, 0, 1);

  // The point in the turn that puts the held point of the leaf at reach, so the page stays under the reader's hand.
  // reachAt falls as the turn goes on, so halving finds it.
  const progressFor = (reach, held = 1) => firstWhere((p) => reachAt(p, held) <= clamp(reach, -held, held), 0, 1);

  // The shade at both edges of a strip is the mean of the strips that meet there, so it runs smoothly across the joints.
  function edgeShades(angles) {
    const last = angles.length - 1;
    return angles.map((a, j) => ({
      inner: darkness(j === 0 ? a : (angles[j - 1] + a) / 2),
      outer: darkness(j === last ? a : (a + angles[j + 1]) / 2),
    }));
  }

  const FRAME_TABLE = Object.freeze(
    Array.from({ length: FRAMES + 1 }, (_, f) => {
      const p = f / FRAMES;
      const relative = joints(p);
      return Object.freeze({ p, relative, shades: edgeShades(absolute(relative)) });
    }),
  );

  // The shadow the leaf casts: on the page it uncovers as it lifts, and on the page it covers as it lands.
  const UNDER_SHADOW = Object.freeze([
    { offset: 0, opacity: 0 },
    { offset: 0.12, opacity: 1 },
    { offset: 0.45, opacity: 0.4 },
    { offset: 0.75, opacity: 0 },
    { offset: 1, opacity: 0 },
  ]);
  const LANDING_SHADOW = Object.freeze([
    { offset: 0, opacity: 0 },
    { offset: 0.55, opacity: 0 },
    { offset: 0.92, opacity: 1 },
    { offset: 1, opacity: 1 },
  ]);

  function layer(className) {
    const el = document.createElement("div");
    el.className = className;
    return el;
  }

  // A copy of the page carries no ids, so links and the address still find the real page.
  function copyOf(page, offset) {
    const copy = page.cloneNode(true);
    copy.removeAttribute("id");
    copy.querySelectorAll("[id]").forEach((node) => node.removeAttribute("id"));
    copy.classList.remove("is-open", "is-under");
    copy.classList.add("leaf-page");
    copy.style.left = `${SEAM - offset}px`;
    return copy;
  }

  // One face of a strip: a slice of a page under two shade layers, one dark at each edge.
  function face(page, offset, back) {
    const el = layer(back ? "leaf-face leaf-back" : "leaf-face");
    const left = layer("leaf-shade leaf-shade-left");
    const right = layer("leaf-shade leaf-shade-right");
    el.append(copyOf(page, offset), left, right);
    return { el, left, right };
  }

  // Strip j covers the slice j slices out from the spine. Turned over, that slice lands
  // the same distance out on the other side, so the back shows the matching slice of the arriving page.
  function strip(j, plan) {
    const { width, slice, forward, leaving, arriving } = plan;
    const near = j * slice;
    const far = width - (j + 1) * slice;
    const el = layer("leaf-strip");
    el.style.width = `${slice}px`;
    const front = face(leaving, forward ? near : far, false);
    const back = face(arriving, forward ? far : near, true);
    el.append(front.el, back.el);
    return { el, front, back };
  }

  function build(plan) {
    const leaf = layer(`leaf ${plan.forward ? "leaf-forward" : "leaf-backward"}`);
    leaf.setAttribute("aria-hidden", "true");
    leaf.inert = true;
    leaf.style.setProperty("--leaf-w", `${plan.width}px`);
    const strips = Array.from({ length: STRIPS }, (_, j) => strip(j, plan));
    strips.reduce((parent, s) => {
      parent.append(s.el);
      return s.el;
    }, leaf);
    return { leaf, strips };
  }

  const shadeFrames = (j, edge) => FRAME_TABLE.map((f) => ({ offset: f.p, opacity: f.shades[j][edge] }));

  // The spine is on the left of a forward leaf. The back face is turned over, so its left edge is the outer one.
  function shadeAnimations({ front, back }, j, forward) {
    return [
      [front, forward],
      [back, !forward],
    ].flatMap(([f, innerOnLeft]) => [
      f.left.animate(shadeFrames(j, innerOnLeft ? "inner" : "outer"), TIMING),
      f.right.animate(shadeFrames(j, innerOnLeft ? "outer" : "inner"), TIMING),
    ]);
  }

  function stripAnimations(strips, forward) {
    const sign = forward ? -1 : 1;
    return strips.flatMap((s, j) => [
      s.el.animate(FRAME_TABLE.map((f) => ({ offset: f.p, transform: `rotateY(${sign * f.relative[j]}deg)` })), TIMING),
      ...shadeAnimations(s, j, forward),
    ]);
  }

  // spineSide: the side of the page that touches the spine, where the shadow is darkest.
  function castShadow(page, spineSide, frames) {
    if (!page) return [];
    const el = layer(`turn-shade turn-shade-${spineSide}`);
    page.append(el);
    return [el.animate(frames, TIMING)];
  }

  function start({ book, leaving, arriving, under, beside, forward }) {
    const width = leaving.offsetWidth;
    const { leaf, strips } = build({ width, slice: width / STRIPS, forward, leaving, arriving });
    book.append(leaf);
    const animations = [
      ...stripAnimations(strips, forward),
      ...castShadow(under, forward ? "left" : "right", UNDER_SHADOW),
      ...castShadow(beside, forward ? "right" : "left", LANDING_SHADOW),
    ];
    return { leaf, animations };
  }

  // Resolves true when every animation ends, and false when one is cut short because the book closed.
  async function settled(animations) {
    const results = await Promise.all(animations.map((a) => a.finished.then(() => true, () => false)));
    return results.every(Boolean);
  }

  // A whole turn on its own. Resolves as settled does.
  function turn(plan) {
    return settled(start(plan).animations);
  }

  // A turn the reader holds at held, as reachAt measures it: the leaf stays where follow puts it. On release it plays
  // on to land, or plays back to where it started. play() on an animation at its end starts it again, so one at the end finishes.
  function hold(plan, held = 1) {
    const { leaf, animations } = start(plan);
    animations.forEach((a) => a.pause());
    let progress = 0;
    const follow = (reach) => {
      progress = progressFor(reach, held);
      animations.forEach((a) => { a.currentTime = progress * TURN_MS; });
      return progress;
    };
    const release = (land) => {
      if (!leaf.isConnected) return Promise.resolve(false);
      const there = land ? progress >= 1 : progress <= 0;
      animations.forEach((a) => {
        a.playbackRate = land ? 1 : -1;
        if (there) a.finish();
        else a.play();
      });
      return settled(animations);
    };
    return Object.freeze({ follow, release });
  }

  // Removes the leaf and its shadows. A turn still running ends as cut short.
  function drop(book) {
    book.querySelectorAll(".leaf, .turn-shade").forEach((el) => {
      el.getAnimations({ subtree: true }).forEach((animation) => animation.cancel());
      el.remove();
    });
  }

  window.bookLeaf = Object.freeze({ TURN_MS, TIPPING, reachAt, progressFor, turn, hold, drop });
})();
