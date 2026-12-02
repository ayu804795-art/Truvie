const hero = document.querySelector(".hero");
const header = document.querySelector(".site-header");
const story = document.querySelector(".brand-story");
const question = story.querySelector(".perspective");
const connection = story.querySelector(".experience");
const connectionPanel = story.querySelector(".connection-panel");
const diagram = story.querySelector(".connection-diagram");
const promise = story.querySelector(".promise");
const art = story.querySelector(".story-art");
const squares = [...art.querySelectorAll(".story-square")];
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const storyViewport = window.matchMedia("(min-height: 590px) and (prefers-reduced-motion: no-preference)");
const backToTop = document.querySelector(".back-to-top");
const headerWordmark = header.querySelector(".wordmark");

const clamp = value => Math.min(1, Math.max(0, value));
function ramp(value, start, end) {
  const progress = clamp((value - start) / (end - start));
  return progress * progress * (3 - 2 * progress);
}
const mix = (from, to, amount) => from + (to - from) * amount;
const px = value => `${value.toFixed(2)}px`;


const concernButtons = [...question.querySelectorAll(".concern-choice")];
const concernAnnouncement = question.querySelector(".concern-announcement");
const concernNext = question.querySelector(".concern-next");
let clearConcernSelection;

concernButtons.forEach(button => {
  const answer = button.querySelector(".concern-answer");
  let pointerInside = false;
  let keyboardFocus = false;
  let selected = false;
  let dismissed = false;

  function setOrigin(event) {
    if (!reducedMotion.matches) {
      const currentRadius = parseFloat(getComputedStyle(answer).clipPath.slice(7));
      // Keep the same origin while reversing a reveal that is still in progress.
      if (currentRadius > 0) return;
    }
    const bounds = button.getBoundingClientRect();
    const x = event ? clamp((event.clientX - bounds.left) / bounds.width) * 100 : 50;
    const y = event ? clamp((event.clientY - bounds.top) / bounds.height) * 100 : 50;
    button.style.setProperty("--reveal-x", x + "%");
    button.style.setProperty("--reveal-y", y + "%");
  }

  function sync(announce = false) {
    const open = selected || (!dismissed && (pointerInside || keyboardFocus));
    button.setAttribute("aria-expanded", String(open));
    button.toggleAttribute("data-selected", selected);
    answer.setAttribute("aria-hidden", String(!open));
    if (!open) return;
    concernNext.hidden = false;
    if (announce) concernAnnouncement.textContent = answer.textContent.trim();
  }

  button.addEventListener("pointerenter", event => {
    if (event.pointerType !== "mouse") return;
    setOrigin(event);
    dismissed = false;
    pointerInside = true;
    sync();
  });
  button.addEventListener("pointerleave", () => {
    pointerInside = false;
    sync();
  });
  button.addEventListener("focus", () => {
    if (!button.matches(":focus-visible")) return;
    setOrigin();
    keyboardFocus = true;
    dismissed = false;
    sync(true);
  });
  button.addEventListener("blur", () => {
    keyboardFocus = false;
    sync();
  });
  button.addEventListener("click", event => {
    if (selected) return;
    clearConcernSelection?.();
    if (!pointerInside && !keyboardFocus) setOrigin(event.detail ? event : undefined);
    dismissed = false;
    selected = true;
    clearConcernSelection = () => {
      selected = false;
      sync();
    };
    sync(true);
  });
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape" || selected || button.getAttribute("aria-expanded") !== "true") return;
    dismissed = true;
    sync();
  });
});

const questionEntry = new IntersectionObserver(([entry], observer) => {
  if (!entry.isIntersecting) return;
  question.classList.add("is-entering");
  observer.disconnect();
}, { threshold: .16 });
questionEntry.observe(question);

question.querySelector(".concern-next").addEventListener("click", event => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
      event.shiftKey || event.altKey) return;

  event.preventDefault();
  if (location.hash !== event.currentTarget.hash) history.pushState(null, "", event.currentTarget.hash);
  connection.focus({ preventScroll: true });
  connection.scrollIntoView({ behavior: reducedMotion.matches ? "instant" : "smooth" });
});

function paintSharedArt(connectionProgress, connectionTop, width, height) {
  const panelBox = connectionPanel.getBoundingClientRect();
  const diagramBox = diagram.getBoundingClientRect();
  const tile = squares[0].offsetWidth;
  const step = (diagramBox.width - tile) / 2;
  const separation = ramp(connectionTop / height, 1.03, 0);
  const zoom = ramp(connectionProgress, .48, 1.29);
  const highlight = ramp(connectionProgress, .19, .64);
  const stageX = mix(width / 2, diagramBox.left - panelBox.left + tile / 2 + step, separation);
  const stageY = mix(height * .57, diagramBox.top - panelBox.top + tile / 2 + step, separation);

  art.style.setProperty("--art-x", px(stageX));
  art.style.setProperty("--art-y", px(stageY));
  squares.forEach((square, index) => {
    const offset = (index - 1) * separation * step;
    square.style.setProperty("--offset-x", px(offset));
    square.style.setProperty("--offset-y", px(offset));
    square.style.setProperty("--square-opacity", index === 1 ? ramp(connectionTop / height, .72, .10) : separation);
  });

  const overlapSize = tile - step * 2;
  const scale = Math.max(width, height) / overlapSize + .06;
  art.style.setProperty("--overlap-size", px(overlapSize));
  art.style.setProperty("--overlap-x", px(mix(stageX, width / 2, zoom)));
  art.style.setProperty("--overlap-y", px(mix(stageY, height / 2, zoom)));
  art.style.setProperty("--overlap-scale", mix(1, scale, zoom));
  art.style.setProperty("--overlap-opacity", mix(.13, .92, highlight) * separation + zoom * .08);

  const copy = ramp(separation, .52, .98) * (1 - ramp(zoom, .04, .52));
  const labels = ramp(connectionTop / height, .045, 0) * (1 - ramp(zoom, .02, .43));
  story.style.setProperty("--connection-opacity", copy);
  story.style.setProperty("--label-opacity", labels);
  return zoom;
}

let renderFrame = 0;
function render() {
  renderFrame = 0;
  const scroller = document.scrollingElement;
  const scrollTop = scroller.scrollTop;
  const scrollRange = scroller.scrollHeight - scroller.clientHeight;
  const showBackToTop = scrollTop > 85 && scrollRange > 0;
  if (!showBackToTop && document.activeElement === backToTop) {
    headerWordmark.focus({ preventScroll: true });
  }
  backToTop.disabled = !showBackToTop;
  const readProgress = scrollRange > 0 ? clamp(scrollTop / scrollRange) : 0;
  backToTop.style.setProperty("--read-progress", `${readProgress * 100}%`);
  header.classList.toggle("is-compact", scrollTop > 65);
  if (!storyViewport.matches) return;

  const width = art.clientWidth;
  const height = art.clientHeight;
  const heroBottom = hero.getBoundingClientRect().bottom;
  const connectionBox = connection.getBoundingClientRect();
  const promiseTop = promise.getBoundingClientRect().top;
  // Keep advancing the shared artwork while the promise section enters the viewport.
  const connectionProgress = -connectionBox.top / (connectionBox.height - height);
  const handoff = clamp(1 - heroBottom / height);

  hero.style.setProperty("--hero-art-offset", px(handoff * height * .16));
  hero.style.setProperty("--hero-copy-offset", px(-handoff * height * .11));
  const zoom = paintSharedArt(connectionProgress, connectionBox.top, width, height);

  const promiseArrival = 1 - promiseTop / height;
  story.style.setProperty("--slogan-opacity", ramp(zoom, .94, 1) * ramp(promiseArrival, .31, .65));
  story.style.setProperty("--promise-opacity", ramp(promiseArrival, .52, .83));
}

function scheduleRender() {
  if (!renderFrame) renderFrame = requestAnimationFrame(render);
}

function syncStoryMotion() {
  document.body.classList.toggle("story-motion", storyViewport.matches);
  if (!storyViewport.matches) {
    hero.style.removeProperty("--hero-art-offset");
    hero.style.removeProperty("--hero-copy-offset");
  }
  render();
}

window.addEventListener("scroll", scheduleRender, { passive: true });
window.addEventListener("resize", scheduleRender);
window.addEventListener("pageshow", scheduleRender);
new ResizeObserver(scheduleRender).observe(document.body);
backToTop.addEventListener("click", () => {
  window.scrollTo({ top: 0, behavior: reducedMotion.matches ? "instant" : "smooth" });
});
storyViewport.addEventListener("change", syncStoryMotion);
document.fonts.ready.then(scheduleRender);
syncStoryMotion();

const loader = document.querySelector(".site-loader");
const ringPointer = window.matchMedia("(any-hover: hover) and (any-pointer: fine)");
const heroCursorRing = document.createElement("span");
heroCursorRing.className = "hero-cursor-ring";
heroCursorRing.setAttribute("aria-hidden", "true");
heroCursorRing.hidden = true;
document.body.append(heroCursorRing);

function hideHeroCursorRing() {
  document.body.classList.remove("has-ring-cursor");
  heroCursorRing.hidden = true;
}

document.addEventListener("pointermove", event => {
  if (event.pointerType !== "mouse" || !ringPointer.matches || reducedMotion.matches ||
      !loader.hidden || event.target.closest("a, button, input, textarea, select, summary, [contenteditable]")) {
    hideHeroCursorRing();
    return;
  }

  heroCursorRing.style.left = `${event.clientX}px`;
  heroCursorRing.style.top = `${event.clientY}px`;
  heroCursorRing.hidden = false;
  document.body.classList.add("has-ring-cursor");
});
document.documentElement.addEventListener("pointerleave", hideHeroCursorRing);
window.addEventListener("scroll", hideHeroCursorRing, { passive: true });
window.addEventListener("blur", hideHeroCursorRing);
ringPointer.addEventListener("change", hideHeroCursorRing);
reducedMotion.addEventListener("change", hideHeroCursorRing);

document.addEventListener("pointerdown", event => {
  if (event.button !== 0 || event.pointerType === "touch" ||
      reducedMotion.matches || !loader.hidden) return;

  const droplet = document.createElement("span");
  droplet.className = "cursor-droplet";
  droplet.setAttribute("aria-hidden", "true");
  const diameter = 10 + Math.floor(Math.random() * 51);
  droplet.style.setProperty("--droplet-size", `${diameter}px`);
  droplet.style.left = `${event.clientX}px`;
  droplet.style.top = `${event.clientY}px`;
  droplet.addEventListener("animationend", () => droplet.remove(), { once: true });
  droplet.addEventListener("animationcancel", () => droplet.remove(), { once: true });
  document.body.append(droplet);
});
const progress = loader.querySelector(".loader-progress");
let progressFrame = 0;
let closeTimer = 0;
const introSessionKey = "truvie-intro-seen";

function closeLoader() {
  cancelAnimationFrame(progressFrame);
  window.clearTimeout(closeTimer);
  if (!loader.hidden) {
    try {
      sessionStorage.setItem(introSessionKey, "1");
    } catch {
      // The intro still runs when browser storage is unavailable.
    }
  }
  loader.hidden = true;
  document.body.classList.remove("is-revealing", "is-quick-intro");
  hero.classList.toggle("is-presented", !reducedMotion.matches);
  window.removeEventListener("scroll", closeLoader);
  document.removeEventListener("focusin", closeLoader);
}

function startLoader() {
  if (reducedMotion.matches || window.location.hash || window.scrollY > 0) {
    closeLoader();
    return;
  }

  let returning = false;
  try {
    returning = sessionStorage.getItem(introSessionKey) === "1";
  } catch {
    // Use the first-visit timing when browser storage is unavailable.
  }
  const minimumIntro = returning ? 1350 : 1650;
  const maximumIntro = returning ? 1900 : 2200;
  const revealTimeout = returning ? 1570 : 1790;
  document.body.classList.toggle("is-quick-intro", returning);
  const startedAt = performance.now();
  const preload = document.querySelector('link[rel="preload"][as="image"]');
  const image = new Image();
  let imageSettled = false;
  image.src = preload.href;
  const settleImage = () => { imageSettled = true; };
  image.decode().then(settleImage, settleImage);

  loader.hidden = false;
  window.addEventListener("scroll", closeLoader, { once: true, passive: true });
  document.addEventListener("focusin", closeLoader, { once: true });

  function paintLoaderProgress(percent) {
    progress.textContent = String(Math.floor(percent));
    loader.style.setProperty("--loader-content-reveal", ramp(percent, 0, 34));
  }

  function updateProgress(now) {
    const elapsed = now - startedAt;
    if ((imageSettled && elapsed >= minimumIntro) || elapsed >= maximumIntro) {
      paintLoaderProgress(100);
      hero.classList.add("is-presented");
      document.body.classList.add("is-revealing");
      closeTimer = window.setTimeout(closeLoader, revealTimeout);
      return;
    }

    paintLoaderProgress(Math.min(99, elapsed / minimumIntro * 100));
    progressFrame = requestAnimationFrame(updateProgress);
  }

  progressFrame = requestAnimationFrame(updateProgress);
}

loader.addEventListener("transitionend", event => {
  if (event.target === loader && event.propertyName === "--loader-edge") closeLoader();
});
reducedMotion.addEventListener("change", closeLoader);
startLoader();

const heroCta = document.querySelector(".hero-cta");
let cancelCtaScroll;

heroCta.addEventListener("click", event => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey ||
      event.ctrlKey || event.shiftKey || event.altKey || reducedMotion.matches) return;

  event.preventDefault();
  cancelCtaScroll?.();
  const startY = window.scrollY;
  const destination = question.getBoundingClientRect().top + startY -
    (parseFloat(getComputedStyle(question).scrollMarginTop) || 0);
  const startedAt = performance.now();
  const feedback = heroCta.animate([
    { transform: "scale(1)", offset: 0 },
    { transform: "scale(.98)", offset: .29 },
    { transform: "scale(1.012)", offset: .69 },
    { transform: "scale(1)", offset: 1 },
  ], { duration: 360, easing: "ease-out" });
  const interruption = new AbortController();
  const { signal } = interruption;
  let animationFrame;

  function stop() {
    cancelAnimationFrame(animationFrame);
    feedback.cancel();
    interruption.abort();
    cancelCtaScroll = undefined;
  }

  cancelCtaScroll = stop;
  for (const type of ["wheel", "touchstart", "pointerdown", "popstate"]) {
    window.addEventListener(type, stop, { passive: true, signal });
  }
  window.addEventListener("keydown", input => {
    if (["Tab", "Escape", "PageUp", "PageDown", "Home", "End", "ArrowUp", "ArrowDown", " "].includes(input.key)) stop();
  }, { signal });
  reducedMotion.addEventListener("change", () => {
    stop();
    question.scrollIntoView({ behavior: "instant" });
    question.focus({ preventScroll: true });
  }, { signal });

  function advance(now) {
    const progress = clamp((now - startedAt - 160) / 1550);
    if (progress > 0) {
      if (location.hash !== heroCta.hash) history.pushState(null, "", heroCta.hash);
      const eased = progress ** 3 * (10 + progress * (-15 + progress * 6));
      window.scrollTo({ top: mix(startY, destination, eased), behavior: "instant" });
    }
    if (progress < 1) {
      animationFrame = requestAnimationFrame(advance);
      return;
    }
    stop();
    question.focus({ preventScroll: true });
  }

  animationFrame = requestAnimationFrame(advance);
});
