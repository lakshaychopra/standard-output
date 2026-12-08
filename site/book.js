// Opens an issue as a book: two pages at a time, turned with the keys, the strip, a swipe or the page edges.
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

  const TURN_MS = 300;
  const SWIPE_PX = 50;
  const FIT_STEP = 0.04;
  const FIT_MIN = 0.7;
  const KEYS = Object.freeze({ ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 });

  // current: the spread on screen. target: where the reader asked to go, which runs ahead of current during a turn.
  const state = { current: 0, target: 0, busy: false, flight: null, queued: null, edges: [], touch: null };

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

  // A page turns on its spine: a right-hand page on its left edge, a left-hand page on its right edge.
  function turn(page, fromDeg, toDeg, easing) {
    const lifted = fromDeg === 0;
    page.style.transformOrigin = page.dataset.side === "recto" ? "left center" : "right center";
    page.classList.add("is-turning");
    return page.animate(
      [
        { transform: `rotateY(${fromDeg}deg)`, filter: `brightness(${lifted ? 1 : 0.8})` },
        { transform: `rotateY(${toDeg}deg)`, filter: `brightness(${lifted ? 0.8 : 1})` },
      ],
      { duration: TURN_MS, easing, fill: "forwards" },
    );
  }

  function release(page, animation) {
    page.classList.remove("is-turning");
    page.style.removeProperty("transform-origin");
    animation.cancel();
  }

  // A half-turn is cancelled when the book closes during it. Then the step after it must not run.
  async function half(page, fromDeg, toDeg, easing, after = () => {}) {
    if (!page) return;
    const animation = turn(page, fromDeg, toDeg, easing);
    const finished = await animation.finished.then(() => true, () => false);
    if (finished) after();
    release(page, animation);
  }

  // Forward: the right-hand page lifts and falls to the left, uncovering the next spread.
  // Backward is the mirror image. One turn covers any distance, as when a reader leafs through.
  async function flip(to) {
    const forward = to > state.current;
    const leaving = pageAt(forward ? 2 * state.current + 1 : 2 * state.current);
    const arriving = pageAt(forward ? 2 * to : 2 * to + 1);
    const under = pageAt(forward ? 2 * to + 1 : 2 * to);
    const sign = forward ? 1 : -1;
    book.dataset.single = single(to);
    under?.classList.add("is-under");
    await half(leaving, 0, -90 * sign, "cubic-bezier(0.5, 0, 0.9, 0.6)", () => leaving.classList.remove("is-open"));
    if (!isBook()) return;
    await half(arriving, 90 * sign, 0, "cubic-bezier(0.1, 0.4, 0.5, 1)", () => settle(to));
    under?.classList.remove("is-under");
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

  function onTouchStart(event) {
    const touch = event.changedTouches[0];
    state.touch = touch ? { x: touch.clientX, y: touch.clientY } : null;
  }

  function onTouchEnd(event) {
    const touch = event.changedTouches[0];
    const start = state.touch;
    state.touch = null;
    if (!isBook() || !start || !touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < Math.abs(dy)) return;
    step(dx < 0 ? 1 : -1);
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
    const page = event.target.tagName === "IMG" ? event.target.closest(".book-page") : null;
    if (page && isBook()) requestAnimationFrame(() => fit(page));
  }

  let resizeTimer = 0;
  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(fitAll, 150);
  }

  // Opening and closing the book

  function open() {
    root.classList.add("is-book");
    strip.hidden = false;
    state.edges = [makeEdge(-1), makeEdge(1)];
    book.append(...state.edges);
    settle(spreadFromHash());
    fitAll();
  }

  function resetPage(page) {
    page.getAnimations().forEach((animation) => animation.cancel());
    page.inert = false;
    page.classList.remove("is-open", "is-under", "is-turning");
    page.style.removeProperty("transform-origin");
    page.querySelector(".page-inner")?.style.removeProperty("--fit");
  }

  function close() {
    const page = pagesOf(state.current)[0];
    root.classList.remove("is-book");
    strip.hidden = true;
    state.edges.forEach((edge) => edge.remove());
    state.edges = [];
    pages.forEach(resetPage);
    delete book.dataset.spread;
    delete book.dataset.single;
    page?.scrollIntoView({ block: "start" });
  }

  function sync() {
    if (wide.matches && !isBook()) open();
    else if (!wide.matches && isBook()) close();
  }

  document.addEventListener("keydown", onKey);
  document.addEventListener("click", onClick);
  window.addEventListener("hashchange", onHashChange);
  window.addEventListener("resize", onResize);
  book.addEventListener("touchstart", onTouchStart, { passive: true });
  book.addEventListener("touchend", onTouchEnd, { passive: true });
  book.addEventListener("load", onMedia, true);
  book.addEventListener("error", onMedia, true);
  strip.addEventListener("click", onStripClick);
  scrub.addEventListener("input", () => go(Number(scrub.value), { animate: false }));
  wide.addEventListener("change", sync);

  sync();
  document.fonts?.ready.then(fitAll);
})();
