// Opens an issue as a book: two pages at a time, turned with the keys, the strip, the page edges, or by hand.
// Without this script, or on a small screen, the pages stack and read top to bottom.
(() => {
  "use strict";

  const root = document.documentElement;
  const book = document.querySelector(".book");
  const strip = document.querySelector(".book-strip");
  if (!book || !strip) return;

  const pages = Array.from(book.querySelectorAll(".book-page"));
  const last = pages.length;
  const lastSpread = Math.floor(last / 2);
  const where = strip.querySelector(".book-where");
  const scrub = strip.querySelector(".book-scrub");
  const backButton = strip.querySelector(".turn-back");
  const nextButton = strip.querySelector(".turn-next");
  const wide = matchMedia("(min-width: 900px) and (min-height: 620px)");
  const still = matchMedia("(prefers-reduced-motion: reduce)");

  // Both come from the scripts loaded before this one. Without them, a turn shows the next pages at once.
  const leaf = window.bookLeaf || null;
  const sound = window.paperSound || null;
  const soundButton = strip.querySelector(".sound-toggle");

  const TURN_MS = leaf ? leaf.TURN_MS : 0;
  const TIPPING = leaf ? leaf.TIPPING : 0.5;
  const SWIPE_PX = 50;
  const DRAG_PX = 10;
  const FLICK_PX_PER_MS = 0.35;
  const FIT_STEP = 0.04;
  const FIT_MIN = 0.7;
  const KEYS = Object.freeze({ ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 });

  // current: the spread on screen. target: where the reader asked to go, which runs ahead of current during a turn.
  // edges and desks: the page edges and the shadows the pages cast on the desk. They exist only while the book is open.
  // press: a pointer down on a page that can still become a drag. drag: a page the reader holds.
  const state = {
    current: 0, target: 0, busy: false, flight: null, queued: null,
    edges: [], desks: [], press: null, drag: null, swallow: false,
  };

  const isBook = () => root.classList.contains("is-book");
  const pageAt = (n) => pages[n - 1] || null;
  const spreadOf = (n) => Math.floor(n / 2);
  const pagesOf = (k) => [pageAt(2 * k), pageAt(2 * k + 1)].filter(Boolean);
  const clampSpread = (k) => Math.min(lastSpread, Math.max(0, k));

  // Spread k shows page 2k on the left and page 2k + 1 on the right. The cover has no left page.
  function label(k) {
    const shown = pagesOf(k).map((page) => Number(page.dataset.page));
    if (shown[0] === 1) return "Cover";
    if (shown.length === 1 && shown[0] === last) return "Back cover";
    return shown.length === 1 ? `Page ${shown[0]} of ${last}` : `Pages ${shown[0]}–${shown[1]} of ${last}`;
  }

  function single(k) {
    if (!pageAt(2 * k)) return "recto";
    if (!pageAt(2 * k + 1)) return "verso";
    return "";
  }

  function markOpen(k) {
    const open = new Set(pagesOf(k));
    pages.forEach((page) => {
      page.classList.toggle("is-open", open.has(page));
      page.inert = !open.has(page);
    });
  }

  function updateStrip(k) {
    const text = label(k);
    where.textContent = text;
    scrub.value = String(k);
    scrub.setAttribute("aria-valuetext", text);
    backButton.disabled = k === 0;
    nextButton.disabled = k === lastSpread;
    keepFocus();
    state.edges.forEach((edge) => {
      edge.hidden = Number(edge.dataset.turn) < 0 ? k === 0 : k === lastSpread;
    });
  }

  // A button that becomes disabled drops its focus to the page, so the focus moves to the other button.
  function keepFocus() {
    const focused = document.activeElement;
    if (focused === nextButton && nextButton.disabled) backButton.focus();
    if (focused === backButton && backButton.disabled) nextButton.focus();
  }

  function updateAddress(k) {
    const url = k === 0 ? location.pathname + location.search : `#${pagesOf(k)[0].id}`;
    history.replaceState(history.state, "", url);
  }

  // Shows spread k at once.
  function settle(k) {
    state.current = k;
    if (!state.busy) state.target = k;
    book.dataset.spread = String(k);
    book.dataset.single = single(k);
    markOpen(k);
    updateStrip(k);
    updateAddress(k);
  }

  // The pages that take part in a turn. Forward: the right-hand page lifts and falls to the left.
  // It uncovers the right-hand page under it and lands on the left-hand page beside it.
  // Backward is the mirror image. One turn covers any distance, as when a reader leafs through.
  function turnPlan(from, to) {
    const forward = to > from;
    return {
      forward,
      leaving: pageAt(forward ? 2 * from + 1 : 2 * from),
      arriving: pageAt(forward ? 2 * to : 2 * to + 1),
      under: pageAt(forward ? 2 * to + 1 : 2 * to),
      beside: pageAt(forward ? 2 * from : 2 * from + 1),
    };
  }

  // The leaf takes the place of the turning page, and the page under it shows.
  function liftPage(plan) {
    plan.under?.classList.add("is-under");
    plan.leaving.classList.remove("is-open");
  }

  // The real pages of spread k show again, and the leaf goes.
  function landPage(plan, k) {
    settle(k);
    leaf.drop(book);
    plan.under?.classList.remove("is-under");
  }

  // The leaf is a bending copy of the two faces of the turning page.
  async function flip(to) {
    const plan = turnPlan(state.current, to);
    if (!leaf || !plan.leaving || !plan.arriving) {
      settle(to);
      return;
    }
    book.dataset.single = single(to);
    sound?.play(TURN_MS);
    liftPage(plan);
    const landed = await leaf.turn({ book, ...plan });
    if (landed && isBook()) landPage(plan, to);
  }

  // Resolves when the book shows spread k. A request during a turn waits for it, and the last request wins.
  function go(k, { animate = true } = {}) {
    if (!isBook()) return Promise.resolve();
    const to = clampSpread(k);
    state.target = to;
    if (state.busy) {
      state.queued = { to, animate };
      return state.flight;
    }
    if (to === state.current) return Promise.resolve();
    if (!animate || still.matches) {
      settle(to);
      return Promise.resolve();
    }
    state.busy = true;
    state.flight = flip(to).then(afterFlip, afterFlip);
    return state.flight;
  }

  function afterFlip() {
    const queued = state.queued;
    state.busy = false;
    state.queued = null;
    return queued ? go(queued.to, { animate: queued.animate }) : undefined;
  }

  const step = (n) => go(state.target + n);

  // Links inside the issue

  // A hash such as "#100%" is not valid percent-encoding. It names no page.
  function idFrom(hash) {
    try {
      return decodeURIComponent(hash.replace(/^#/, ""));
    } catch {
      return "";
    }
  }

  function pageOf(id) {
    const target = id ? document.getElementById(id) : null;
    return target ? target.closest(".book-page") : null;
  }

  function spreadFromHash() {
    const page = pageOf(idFrom(location.hash));
    return page ? spreadOf(Number(page.dataset.page)) : 0;
  }

  function focusTarget(id) {
    const target = document.getElementById(id);
    if (!target || !isBook()) return;
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
  }

  function onClick(event) {
    if (!isBook() || event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href^="#"]');
    const id = link ? idFrom(link.getAttribute("href")) : "";
    const page = pageOf(id);
    if (!page) return;
    event.preventDefault();
    go(spreadOf(Number(page.dataset.page))).then(() => focusTarget(id));
  }

  function onHashChange() {
    if (isBook()) go(spreadFromHash(), { animate: false });
  }

  // Keys, swipes, the strip and the page edges

  function spreadForKey(key) {
    if (key === "Home") return 0;
    if (key === "End") return lastSpread;
    return key in KEYS ? state.target + KEYS[key] : null;
  }

  function onKey(event) {
    if (!isBook() || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable]")) return;
    const to = spreadForKey(event.key);
    if (to === null) return;
    event.preventDefault();
    go(to);
  }

  function onStripClick(event) {
    const button = event.target.closest("[data-turn]");
    if (button && !button.disabled) step(Number(button.dataset.turn));
  }

  function makeEdge(n) {
    const edge = document.createElement("button");
    edge.type = "button";
    edge.className = `edge ${n < 0 ? "edge-back" : "edge-next"}`;
    edge.tabIndex = -1;
    edge.dataset.turn = String(n);
    edge.setAttribute("aria-hidden", "true");
    edge.addEventListener("click", () => step(n));
    return edge;
  }

  // Turning by hand. A mouse takes a page by its outer edge, so text on the page can still be selected.
  // A finger or a pen takes the page anywhere. The leaf follows the pointer. On release, it lands or falls
  // back by how fast it moved or, at rest, by which side of the middle it is on. Under reduced motion,
  // or without the leaf, a drag is a swipe: the pages change at once when it ends.

  const canHold = () => Boolean(leaf) && !still.matches;

  // 1 for a page that turns forward, -1 for one that turns back, 0 for a press that turns nothing.
  function dragDirection(target, pointerType) {
    const edge = target.closest(".edge");
    if (edge) return Number(edge.dataset.turn);
    const page = pointerType === "mouse" ? null : target.closest(".book-page.is-open");
    if (!page) return 0;
    return page.dataset.side === "recto" ? 1 : -1;
  }

  function onPointerDown(event) {
    if (!isBook() || state.busy || !event.isPrimary || event.button !== 0) return;
    const dir = dragDirection(event.target, event.pointerType);
    const to = clampSpread(state.current + dir);
    state.press = dir && to !== state.current ? { id: event.pointerId, x: event.clientX, y: event.clientY, dir, to } : null;
  }

  // along: how far the pointer moved the way the page turns. across: how far it moved up or down.
  function travel(press, event) {
    return { along: (press.x - event.clientX) * press.dir, across: Math.abs(event.clientY - press.y) };
  }

  function onPointerMove(event) {
    if (state.drag?.id === event.pointerId) follow(state.drag, event);
    else if (state.press?.id === event.pointerId) weigh(state.press, event);
  }

  // A press becomes a drag when it moves the way the page turns. A move up, down or the other way is not a turn.
  function weigh(press, event) {
    const { along, across } = travel(press, event);
    if (along < -DRAG_PX || (across > DRAG_PX && across > Math.abs(along))) state.press = null;
    else if (along > DRAG_PX && canHold()) grab(press, event);
  }

  // held: how far out from the spine the reader took the page, as a share of its width. That point of the page
  // stays under the hand. It is kept off the spine, so a small move is not a big turn.
  function holdPoint(press) {
    const box = book.getBoundingClientRect();
    const half = box.width / 2;
    const held = Math.abs(press.x - (box.left + half)) / half;
    return { half, held: Math.min(1, Math.max(0.4, held)) };
  }

  function grab(press, event) {
    const plan = turnPlan(state.current, press.to);
    state.press = null;
    // A key or a link can start a turn between the press and the drag.
    if (state.busy || !plan.leaving || !plan.arriving) return;
    book.setPointerCapture(event.pointerId);
    getSelection()?.removeAllRanges();
    root.classList.add("is-dragging");
    state.busy = true;
    state.target = press.to;
    liftPage(plan);
    sound?.lift();
    let done = null;
    state.flight = new Promise((resolve) => { done = resolve; }).then(afterFlip, afterFlip);
    const point = holdPoint(press);
    const hand = leaf.hold({ book, ...plan }, point.held);
    const last = { x: event.clientX, t: event.timeStamp };
    const drag = { id: event.pointerId, dir: press.dir, to: press.to, plan, hand, done, last, progress: 0, velocity: 0 };
    follow({ ...drag, ...point, from: press.x }, event);
  }

  // The hand is measured from where it pressed, so the page starts to move where the reader took it.
  // velocity: pixels per millisecond, smoothed over the last few moves.
  function follow(drag, event) {
    const progress = drag.hand.follow(drag.held - ((drag.from - event.clientX) * drag.dir) / drag.half);
    const ms = event.timeStamp - drag.last.t;
    const now = ms > 0 ? (event.clientX - drag.last.x) / ms : drag.velocity;
    const last = { x: event.clientX, t: event.timeStamp };
    state.drag = { ...drag, progress, last, velocity: 0.6 * now + 0.4 * drag.velocity };
  }

  // A flick decides the turn. A page let go at rest lands once its free edge is over the spine.
  function lands(drag, event) {
    if (event.type !== "pointerup") return false;
    const moving = event.timeStamp - drag.last.t < 100;
    const flick = moving ? -drag.velocity * drag.dir : 0;
    if (Math.abs(flick) > FLICK_PX_PER_MS) return flick > 0;
    return drag.progress >= TIPPING;
  }

  function onPointerUp(event) {
    // A touch is captured by the element it pressed. When grab moves the capture to the book, that element
    // loses it, and the event bubbles here. Only the book losing the capture ends a drag.
    if (event.type === "lostpointercapture" && event.target !== book) return;
    if (state.drag?.id === event.pointerId) release(state.drag, event);
    else if (state.press?.id === event.pointerId) swipe(state.press, event);
  }

  // The rest of the turn plays at the speed of a whole turn, so the desk shadow and the sound take its time.
  function release(drag, event) {
    const land = lands(drag, event);
    const ms = Math.round((land ? 1 - drag.progress : drag.progress) * TURN_MS);
    state.drag = null;
    root.classList.remove("is-dragging");
    swallowNextClick();
    if (land) book.dataset.single = single(drag.to);
    else state.target = state.current;
    book.style.setProperty("--turn", `${ms}ms`);
    if (ms > 120) sound?.play(ms, { lifted: true });
    drag.hand.release(land).then((landed) => fall(drag, land, landed));
  }

  function fall(drag, land, landed) {
    if (landed && isBook()) {
      book.style.setProperty("--turn", `${TURN_MS}ms`);
      landPage(drag.plan, land ? drag.to : state.current);
    }
    drag.done();
  }

  function swipe(press, event) {
    state.press = null;
    const { along, across } = travel(press, event);
    if (event.type !== "pointerup" || state.busy || along < SWIPE_PX || across > along) return;
    swallowNextClick();
    step(press.dir);
  }

  // A drag ends with a click on what is under the pointer. That click must not turn again or follow a link.
  function swallowNextClick() {
    state.swallow = true;
    setTimeout(() => { state.swallow = false; }, 0);
  }

  function onClickCapture(event) {
    if (!state.swallow) return;
    state.swallow = false;
    event.preventDefault();
    event.stopPropagation();
  }

  // The book closed while the reader held a page. close() already took the leaf away.
  function abandonDrag() {
    const drag = state.drag;
    state.press = null;
    state.drag = null;
    root.classList.remove("is-dragging");
    drag?.done();
  }

  // Fitting: a page that holds more than it has room for sets its type a little smaller, down to a floor.

  function fit(page) {
    const inner = page.querySelector(".page-inner");
    if (!inner) return;
    inner.style.removeProperty("--fit");
    let scale = 1;
    while (inner.scrollHeight > inner.clientHeight + 1 && scale - FIT_STEP >= FIT_MIN) {
      scale = Math.round((scale - FIT_STEP) * 100) / 100;
      inner.style.setProperty("--fit", String(scale));
    }
  }

  function fitAll() {
    if (isBook()) pages.forEach(fit);
  }

  function onMedia(event) {
    // An image in a copy on the turning leaf needs no fit: the copy keeps the size of the real page.
    const page = event.target.tagName === "IMG" ? event.target.closest(".book-page:not(.leaf-page)") : null;
    if (page && isBook()) requestAnimationFrame(() => fit(page));
  }

  let resizeTimer = 0;
  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(fitAll, 150);
  }

  // Opening and closing the book

  // The shadow under each half of the spread. It fades in as a page lands on an empty half, instead of
  // appearing with the page. book.css times the fade from --turn.
  function makeDesk(side) {
    const desk = document.createElement("div");
    desk.className = `desk desk-${side}`;
    desk.setAttribute("aria-hidden", "true");
    return desk;
  }

  function open() {
    root.classList.add("is-book");
    strip.hidden = false;
    book.style.setProperty("--turn", `${TURN_MS}ms`);
    state.edges = [makeEdge(-1), makeEdge(1)];
    state.desks = [makeDesk("verso"), makeDesk("recto")];
    book.append(...state.desks, ...state.edges);
    settle(spreadFromHash());
    fitAll();
  }

  function resetPage(page) {
    page.inert = false;
    page.classList.remove("is-open", "is-under");
    page.querySelector(".page-inner")?.style.removeProperty("--fit");
  }

  function close() {
    const page = pagesOf(state.current)[0];
    root.classList.remove("is-book");
    strip.hidden = true;
    leaf?.drop(book);
    abandonDrag();
    [...state.edges, ...state.desks].forEach((el) => el.remove());
    state.edges = [];
    state.desks = [];
    book.style.removeProperty("--turn");
    pages.forEach(resetPage);
    delete book.dataset.spread;
    delete book.dataset.single;
    page?.scrollIntoView({ block: "start" });
  }

  // The page sound

  function showSound() {
    soundButton.setAttribute("aria-pressed", String(sound.isEnabled()));
  }

  function onSoundClick() {
    sound.setEnabled(!sound.isEnabled());
    showSound();
  }

  function setUpSound() {
    if (!soundButton) return;
    soundButton.hidden = !sound;
    if (!sound) return;
    showSound();
    soundButton.addEventListener("click", onSoundClick);
  }

  function sync() {
    if (wide.matches && !isBook()) open();
    else if (!wide.matches && isBook()) close();
  }

  document.addEventListener("keydown", onKey);
  document.addEventListener("click", onClick);
  window.addEventListener("hashchange", onHashChange);
  window.addEventListener("resize", onResize);
  book.addEventListener("pointerdown", onPointerDown);
  book.addEventListener("lostpointercapture", onPointerUp);
  book.addEventListener("click", onClickCapture, true);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);
  book.addEventListener("load", onMedia, true);
  book.addEventListener("error", onMedia, true);
  strip.addEventListener("click", onStripClick);
  scrub.addEventListener("input", () => go(Number(scrub.value), { animate: false }));
  wide.addEventListener("change", sync);

  setUpSound();
  sync();
  document.fonts?.ready.then(fitAll);
})();
