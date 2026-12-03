const hero = document.querySelector(".hero");
const header = document.querySelector(".site-header");
const story = document.querySelector(".brand-story");
const question = story.querySelector(".perspective");
const connection = story.querySelector(".experience");
const promise = story.querySelector(".promise");
const art = story.querySelector(".story-art");
const squares = [...art.querySelectorAll(".story-square")];
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const storyViewport = window.matchMedia("(min-height: 590px) and (prefers-reduced-motion: no-preference)");
const backToTop = document.querySelector(".back-to-top");
const headerWordmark = header.querySelector(".wordmark");
const headerLinks = [...header.querySelectorAll("nav a")];
const headerSections = headerLinks.map(link => document.getElementById(link.hash.slice(1)));
let currentHeaderLink;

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
const concernAction = question.querySelector(".concern-action");
const narrowConcernLayout = window.matchMedia("(max-width: 767px)");
let selectedConcern;

function placeConcernAction() {
  const answer = narrowConcernLayout.matches && question.querySelector(".concern-answer:not([hidden])");
  const target = answer ? answer.parentElement : concernAction;
  if (concernNext.parentElement === target) return;

  const focused = document.activeElement === concernNext;
  target.append(concernNext);
  if (focused) concernNext.focus({ preventScroll: true });
}

narrowConcernLayout.addEventListener("change", placeConcernAction);

concernButtons.forEach(button => {
  const answer = document.getElementById(button.getAttribute("aria-controls"));
  button.addEventListener("click", event => {
    const opening = selectedConcern !== button;
    selectedConcern?.setAttribute("aria-expanded", "false");
    question.querySelector(".concern-answer:not([hidden])")?.setAttribute("hidden", "");
    selectedConcern = opening ? button : undefined;
    concernAnnouncement.textContent = "";
    if (!opening) {
      placeConcernAction();
      return;
    }

    button.setAttribute("aria-expanded", "true");
    answer.hidden = false;
    concernAnnouncement.textContent = answer.textContent.trim();
    placeConcernAction();
    if (event.detail && narrowConcernLayout.matches) {
      concernNext.scrollIntoView({ block: "nearest", behavior: reducedMotion.matches ? "instant" : "smooth" });
    }
  });
});

if (!reducedMotion.matches) {
  const questionHeading = question.querySelector(".question-heading");
  question.classList.add("is-awaiting-entry");
  const questionEntry = new IntersectionObserver(([entry], observer) => {
    if (!question.classList.contains("is-awaiting-entry")) {
      observer.disconnect();
      return;
    }
    if (hero.classList.contains("is-portal-active")) return;
    const headingPassed = entry.boundingClientRect.bottom <= 0;
    if (entry.intersectionRatio < .35 && !headingPassed) return;

    question.classList.replace("is-awaiting-entry", "is-entering");
    observer.disconnect();
  }, { threshold: .35 });
  questionEntry.observe(questionHeading);
}

function navigateToSection(event) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
      event.shiftKey || event.altKey) return;

  event.preventDefault();
  if (location.hash !== event.currentTarget.hash) history.pushState(null, "", event.currentTarget.hash);
  const section = document.getElementById(event.currentTarget.hash.slice(1));
  section.focus({ preventScroll: true });
  section.scrollIntoView({ behavior: reducedMotion.matches ? "instant" : "smooth" });
}

[...headerLinks, concernNext].forEach(link => link.addEventListener("click", navigateToSection));

function updateCurrentHeaderLink() {
  const readingLine = Math.min(90, window.innerHeight / 2);
  const sectionIndex = headerSections.findIndex(section => {
    const { top, bottom } = section.getBoundingClientRect();
    return top <= readingLine && bottom > readingLine;
  });
  const activeLink = headerLinks[sectionIndex];
  if (activeLink === currentHeaderLink) return;

  currentHeaderLink?.removeAttribute("aria-current");
  activeLink?.setAttribute("aria-current", "location");
  currentHeaderLink = activeLink;
}

function paintSharedArt(connectionProgress, connectionTop, width, height) {
  const tile = squares[0].offsetWidth;
  const step = tile * (window.innerWidth <= 767 ? .2 : .24);
  const separation = ramp(connectionTop / height, 1.03, 0);
  const zoom = ramp(connectionProgress, .48, 1.29);
  const highlight = ramp(connectionProgress, .19, .64);
  const stageX = width / 2;
  const stageY = height * .57;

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
  updateCurrentHeaderLink();
  if (!storyViewport.matches) return;

  const width = art.clientWidth;
  const height = art.clientHeight;
  const heroBottom = hero.getBoundingClientRect().bottom;
  const connectionBox = connection.getBoundingClientRect();
  const promiseTop = promise.getBoundingClientRect().top;
  // Keep advancing the shared artwork while the promise section enters the viewport.
  const connectionProgress = -connectionBox.top / Math.max(1, connectionBox.height - height);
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
const ringPointer = window.matchMedia("(hover: hover) and (pointer: fine)");
const cursorRing = document.createElement("span");
cursorRing.className = "site-cursor-ring";
cursorRing.setAttribute("aria-hidden", "true");
cursorRing.hidden = true;
document.body.append(cursorRing);

const storyOverlap = art.querySelector(".story-overlap");
const cursorControls = "a[href], button, input, textarea, select, summary, [contenteditable]:not([contenteditable='false']), [role='button'], [role='link']";
let cursorPoint;
let cursorFrame = 0;
let cursorPress;

function hideCursorRing() {
  cursorPoint = undefined;
  cancelAnimationFrame(cursorFrame);
  cursorFrame = 0;
  cursorPress?.cancel();
  document.body.classList.remove("has-ring-cursor");
  cursorRing.hidden = true;
}

function isLightCursorSurface(target, x, y) {
  if (target.closest(".button, .concern-answer, .skip-link, .concern-next:is(:hover, :focus-visible, :active)")) return true;
  if (target.closest(".site-header.is-compact .header-inner, .back-to-top")) return false;
  if (target.closest(".site-header")) {
    target = document.elementsFromPoint(x, y).find(element => !element.closest(".site-header")) ?? document.body;
  }
  if (target.closest(".hero, .perspective, .site-footer")) return false;
  if (!storyViewport.matches) return !target.closest(".promise");
  if (!target.closest(".promise")) return true;

  const { left, right, top, bottom } = storyOverlap.getBoundingClientRect();
  const overOverlap = x >= left && x <= right && y >= top && y <= bottom;
  return !overOverlap || Number(getComputedStyle(storyOverlap).opacity) < .6;
}

function updateCursorRing(event) {
  if (event.pointerType !== "mouse" || !ringPointer.matches || reducedMotion.matches ||
      !loader.hidden) {
    hideCursorRing();
    return false;
  }

  const { clientX, clientY } = event;
  const target = document.elementFromPoint(clientX, clientY);
  if (!target) {
    hideCursorRing();
    return false;
  }

  cursorPoint = { pointerType: "mouse", clientX, clientY };
  const control = target.closest(cursorControls);
  cursorRing.classList.toggle("is-interactive", Boolean(control && !control.matches(":disabled, [aria-disabled='true']")));
  cursorRing.classList.toggle("is-on-light", isLightCursorSurface(target, clientX, clientY));
  cursorRing.style.left = `${clientX}px`;
  cursorRing.style.top = `${clientY}px`;
  cursorRing.hidden = false;
  document.body.classList.add("has-ring-cursor");
  return true;
}

function scheduleCursorUpdate() {
  if (!cursorPoint || cursorFrame) return;
  cursorFrame = requestAnimationFrame(() => {
    cursorFrame = 0;
    updateCursorRing(cursorPoint);
  });
}

document.addEventListener("pointermove", updateCursorRing);
document.documentElement.addEventListener("pointerleave", hideCursorRing);
window.addEventListener("scroll", scheduleCursorUpdate, { passive: true });
window.addEventListener("resize", scheduleCursorUpdate);
window.addEventListener("blur", hideCursorRing);
ringPointer.addEventListener("change", hideCursorRing);
reducedMotion.addEventListener("change", hideCursorRing);

document.addEventListener("pointerdown", event => {
  const ringVisible = updateCursorRing(event);
  if (event.button !== 0 || event.pointerType === "touch" ||
      reducedMotion.matches || !loader.hidden) return;

  if (ringVisible) {
    cursorPress?.cancel();
    cursorPress = cursorRing.animate(
      [{ transform: "scale(.76)" }, { transform: "scale(1)" }],
      { duration: 180, easing: "ease-out" },
    );
  }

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
  const loaderStyle = getComputedStyle(loader);
  const lineDuration = parseFloat(loaderStyle.getPropertyValue("--loader-line-duration"));
  const stepDuration = parseFloat(loaderStyle.getPropertyValue("--loader-step-duration"));
  const stepSequenceDuration = stepDuration * 3;
  const analysisDelay = lineDuration * 2 + stepSequenceDuration;
  const minimumIntro = (returning ? 1350 : 1650) + stepSequenceDuration;
  const maximumIntro = (returning ? 1900 : 2200) + stepSequenceDuration;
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
    loader.style.setProperty("--loader-analysis-progress", percent / 100);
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

    const analysisElapsed = Math.max(0, elapsed - analysisDelay);
    const analysisDuration = minimumIntro - analysisDelay;
    paintLoaderProgress(Math.min(99, analysisElapsed / analysisDuration * 100));
    progressFrame = requestAnimationFrame(updateProgress);
  }

  progressFrame = requestAnimationFrame(updateProgress);
}

loader.addEventListener("transitionend", event => {
  if (event.target === loader && event.propertyName === "--loader-edge") closeLoader();
});
reducedMotion.addEventListener("change", closeLoader);
startLoader();

