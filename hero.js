const hero = document.querySelector(".hero");
const heroReveal = hero.closest(".hero-reveal");
const heroRevealStage = hero.parentElement;
const heroProductMedia = heroRevealStage.querySelector(".hero-product-media");
const heroProductVideos = [...heroProductMedia.querySelectorAll("video")];
const heroPullbackEnd = .96;
const heroExteriorStop = .768;
const skinPreviewHold = 2400;
const skinReadingHold = 2200;
let creamTransitionAvailableAt = 0;
let playingProduct = null;
const heroProduct = heroProductMedia.closest(".hero-product");
const productSkip = heroRevealStage.querySelector(".hero-product-skip");
const productQRs = [...heroProductMedia.querySelectorAll(".hero-product-qr")];
const productInfo = heroProduct.querySelector(".hero-product-info");
const closeProductInfo = productInfo.querySelector(".hero-product-info-close");
const productDetails = [...productInfo.querySelectorAll("article")];
const productNext = productInfo.querySelector(".hero-product-next");
const essenceNext = productInfo.querySelector(".hero-essence-next");
let productLabelsVisible = [false, false];
let openProductQR;
let essenceTimer;
let showingEssence = false;

function closeProductPanel(restoreFocus = false) {
  productInfo.hidden = true;
  heroProduct.classList.remove("is-info-open");
  openProductQR?.setAttribute("aria-expanded", "false");
  if (restoreFocus) openProductQR?.focus({ preventScroll: true });
  openProductQR = undefined;
  scheduleRender();
}

function syncProductQR() {
  productQRs.forEach((button, index) => {
    const show = productLabelsVisible[index] && (index === 0 || heroProductVideos[index].ended);
    if (!show && openProductQR === button) closeProductPanel();
    button.hidden = !show;
  });
}

heroProductVideos[1].addEventListener("ended", scheduleRender);
heroProduct.addEventListener("focusin", scheduleRender);
heroProduct.addEventListener("focusout", scheduleRender);
productQRs.forEach((button, index) => {
  button.addEventListener("click", () => {
    if (openProductQR === button) {
      closeProductPanel(true);
      return;
    }
    closeProductPanel();
    if (index === 0 && !reducedMotion.matches) {
      cancelQueuedCream();
      creamTransitionAvailableAt = Math.max(creamTransitionAvailableAt, performance.now() + skinReadingHold);
    }
    openProductQR = button;
    button.setAttribute("aria-expanded", "true");
    productDetails.forEach((details, item) => { details.hidden = index !== item; });
    productNext.hidden = index !== 0;
    essenceNext.hidden = index !== 1;
    productInfo.querySelector(".hero-product-analysis").dataset.product = productDetails[index].id;
    productInfo.hidden = false;
    heroProduct.classList.add("is-info-open");
    closeProductInfo.focus({ preventScroll: true });
    scheduleRender();
  });
});
closeProductInfo.addEventListener("click", () => closeProductPanel(true));
heroProduct.addEventListener("keydown", event => {
  if (event.key === "Escape" && !productInfo.hidden) {
    event.preventDefault();
    closeProductPanel(true);
  }
});

const essence = document.querySelector(".hero-essence");
const essenceQR = essence.querySelector(".hero-product-qr");
const essenceInfo = essence.querySelector(".hero-product-info");
const closeEssenceInfo = essenceInfo.querySelector(".hero-product-info-close");
function showEssence() {
  const focusWasOnCream = productQRs[1].contains(document.activeElement);
  showingEssence = true;
  heroRevealStage.classList.add("is-showing-essence");
  essence.inert = false;
  if (focusWasOnCream) essence.focus({ preventScroll: true });
  scheduleRender();
}
essenceNext.addEventListener("click", event => {
  closeProductPanel();
  if (reducedMotion.matches) return;
  event.preventDefault();
  showEssence();
  essence.focus({ preventScroll: true });
});
function setEssenceInfo(open) {
  essenceInfo.hidden = !open;
  essence.classList.toggle("is-info-open", open);
  essenceQR.setAttribute("aria-expanded", String(open));
  (open ? closeEssenceInfo : essenceQR).focus({ preventScroll: true });
}
essenceQR.addEventListener("click", () => setEssenceInfo(essenceInfo.hidden));
closeEssenceInfo.addEventListener("click", () => setEssenceInfo(false));
essence.addEventListener("keydown", event => {
  if (event.key === "Escape" && !essenceInfo.hidden) {
    event.preventDefault();
    setEssenceInfo(false);
  }
});

function syncHeroProductPlayback(progress) {
  const viewportHeight = window.innerHeight;
  const stage = heroRevealStage.getBoundingClientRect();
  const secondScene = reducedMotion.matches
    ? heroProductVideos[1].getBoundingClientRect().top < viewportHeight * .6
    : progress >= .79;
  const visible = progress >= .05 && stage.bottom > 0 && stage.top < viewportHeight && !document.hidden;
  if (progress < .90 || reducedMotion.matches) {
    showingEssence = false;
    heroRevealStage.classList.remove("is-showing-essence");
  }
  const creamReady = () => {
    const currentStage = heroRevealStage.getBoundingClientRect();
    return !reducedMotion.matches && !document.hidden && !showingEssence && productInfo.hidden
      && heroProductVideos[1].ended
      && -heroReveal.getBoundingClientRect().top >= heroProductTravel() * .94
      && currentStage.top < window.innerHeight && currentStage.bottom > window.innerHeight * .5;
  };
  if (!creamReady()) {
    clearTimeout(essenceTimer);
    essenceTimer = undefined;
  } else if (essenceTimer === undefined) {
    essenceTimer = setTimeout(() => {
      essenceTimer = undefined;
      if (creamReady()) showEssence();
    }, 2600);
  }
  productSkip.hidden = !visible || progress < .10;
  const firstLabel = heroProductVideos[0].getBoundingClientRect();
  productLabelsVisible = reducedMotion.matches
    ? [visible && firstLabel.top < viewportHeight && firstLabel.bottom > 0, visible && secondScene]
    : [visible && progress >= .75 && progress < .81, visible && progress >= .94 && !showingEssence];
  syncProductQR();
  const essenceVisible = reducedMotion.matches || (visible && showingEssence);
  essence.inert = !essenceVisible;
  if (!essenceVisible && !essenceInfo.hidden) setEssenceInfo(false);
  const next = visible && (reducedMotion.matches || !showingEssence) ? heroProductVideos[Number(secondScene)] : null;
  if (next === playingProduct) return;
  playingProduct?.pause();
  playingProduct = next;
  if (next && !next.ended) next.play().catch(() => {});
}

const header = document.querySelector(".site-header");
const story = document.querySelector(".brand-story");
const connection = story.querySelector(".experience");
const promise = story.querySelector("#section-05");
const art = story.querySelector(".story-art");
const squares = [...art.querySelectorAll(".story-square")];
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const storyViewport = window.matchMedia("(min-height: 590px) and (prefers-reduced-motion: no-preference)");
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


hero.addEventListener("truvie:section-enter", event => {
  if (event.detail.from && !reducedMotion.matches && !hero.classList.contains("is-portal-active")) {
    hero.classList.add("is-reentering");
  }
});
hero.addEventListener("truvie:section-leave", () => hero.classList.remove("is-reentering"));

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

function heroProductTravel() {
  return (heroReveal.offsetHeight - heroRevealStage.offsetHeight) * (100 / 150);
}

function paintHeroReveal() {
  if (reducedMotion.matches) return 1;

  const width = heroRevealStage.clientWidth;
  const height = heroRevealStage.clientHeight;
  const travel = heroProductTravel();
  const sceneProgress = Math.max(0, -heroReveal.getBoundingClientRect().top / Math.max(1, travel));
  const progress = clamp(sceneProgress / heroExteriorStop);
  const pullback = ramp(progress, .06, .96);
  const interiorReveal = ramp(progress, .20, .75);
  const exteriorReveal = ramp(progress, .75, .98);
  const mediaHeight = heroProductMedia.clientHeight;
  const safeTop = headerWordmark.parentElement.getBoundingClientRect().bottom + 8;
  const safeBottom = height - 12;
  const finalScale = Math.min(1.3, (safeBottom - safeTop) / Math.max(1, mediaHeight));
  const openingScale = Math.max(finalScale, Math.min(1.55 * finalScale, 1280 / Math.max(1, mediaHeight)));
  const mediaScale = mix(openingScale, finalScale, pullback);
  const skinCentering = ramp(sceneProgress, .66, heroExteriorStop) * (1 - ramp(sceneProgress, .79, .96));
  const centerShift = (safeTop + safeBottom - height) * .5 * pullback * (1 - skinCentering);
  const focalOffset = -.19 * mediaHeight;
  const waterlineY = focalOffset * mediaScale * pullback + centerShift;
  const style = heroRevealStage.style;

  style.setProperty("--hero-media-scale", mediaScale);
  style.setProperty("--hero-reference-media-height", px(mediaHeight));
  style.setProperty("--hero-media-y", px(-focalOffset * mediaScale * (1 - pullback) + centerShift));
  style.setProperty("--hero-field-x", px(mix(width * 1.3, width * .15, pullback)));
  style.setProperty("--hero-field-y", px(mix(height * 1.55, height * .12, pullback)));
  style.setProperty("--hero-field-center", px(height / 2 + waterlineY));
  style.setProperty("--hero-copy-visibility", 1 - ramp(progress, .035, .23));
  style.setProperty("--hero-interior-opacity", 1 - ramp(progress, .07, .65));
  style.setProperty("--hero-interior-scale", mix(1, .37, pullback));
  style.setProperty("--hero-zoom-visibility", progress >= .65 ? "hidden" : "visible");
  style.setProperty("--hero-scene-opacity", ramp(progress, .015, .28));
  style.setProperty("--hero-waterline-opacity", ramp(progress, .03, .19) * (1 - ramp(progress, .37, .76)));
  style.setProperty("--hero-waterline-y", px(waterlineY));
  style.setProperty("--hero-waterline-scale", mix(1.55, .25, pullback));
  style.setProperty("--hero-product-opacity", ramp(progress, .10, .73));
  style.setProperty("--hero-media-top", mix(mix(28, 24, interiorReveal), 0, exteriorReveal) + "%");
  style.setProperty("--hero-media-bottom", mix(mix(40, 76, interiorReveal), 100, exteriorReveal) + "%");
  style.setProperty("--hero-media-feather", mix(3, 0, exteriorReveal) + "%");
  style.setProperty("--hero-type-reveal", ramp(progress, .83, .99));
  style.setProperty("--hero-second-scene", ramp(sceneProgress, .79, .96));
  return sceneProgress;
}

let renderFrame = 0;
function render() {
  renderFrame = 0;
  updateCurrentHeaderLink();
  const sceneProgress = paintHeroReveal();
  const headerBottom = headerWordmark.parentElement.getBoundingClientRect().bottom;
  const overHero = reducedMotion.matches
    ? hero.getBoundingClientRect().bottom > headerBottom
    : sceneProgress < heroExteriorStop * .12 && hero.getBoundingClientRect().bottom > headerBottom;
  header.classList.toggle("is-over-hero", overHero);
  syncHeroProductPlayback(sceneProgress);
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

const heroWheelGap = 165;
let heroPullbackFrame = 0;
let openingProducts = false;
let heroTouchStart = null;
let lastHeroWheelTime = -Infinity;
let lastHeroWheelDirection = 0;
let capturedHeroWheel = false;
let creamRequested = false;
let creamTimer;

function cancelQueuedCream() {
  clearTimeout(creamTimer);
  creamTimer = undefined;
  creamRequested = false;
}

function atSkinReveal() {
  const travel = heroProductTravel();
  if (travel <= 0) return false;
  const progress = -heroReveal.getBoundingClientRect().top / travel;
  return progress >= .75 && progress < .79;
}

function queueCreamTransition() {
  creamRequested = true;
  if (heroPullbackFrame || creamTimer !== undefined) return;
  const remaining = Math.max(0, creamTransitionAvailableAt - performance.now());
  creamTimer = setTimeout(() => {
    cancelQueuedCream();
    if (!document.hidden && atSkinReveal()) playHeroPullbackStep();
  }, Math.ceil(remaining));
}

function cancelHeroPullback() {
  cancelQueuedCream();
  cancelAnimationFrame(heroPullbackFrame);
  heroPullbackFrame = 0;
  openingProducts = false;
  capturedHeroWheel = false;
}

productSkip.addEventListener("click", event => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  cancelHeroPullback();
  closeProductPanel();
});

hero.querySelector(".hero-cta").addEventListener("click", event => {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || reducedMotion.matches) return;
  event.preventDefault();
  playHeroPullbackStep(true);
});

productNext.addEventListener("click", () => {
  closeProductPanel(true);
  if (reducedMotion.matches) {
    heroProductVideos[1].scrollIntoView({ block: "center" });
    return;
  }
  creamTransitionAvailableAt = 0;
  playHeroPullbackStep(true, true);
});

function playHeroPullbackStep(focusProduct = false, skipHold = false) {
  if (reducedMotion.matches) return false;
  if (heroPullbackFrame) {
    if (!skipHold && openingProducts && atSkinReveal()) queueCreamTransition();
    return true;
  }

  const scene = heroReveal.getBoundingClientRect();
  const travel = heroProductTravel();
  const start = -scene.top;
  const finish = travel * heroPullbackEnd;
  if (travel <= 0 || start < -1 || start >= finish - 2) return false;

  const skinStop = travel * heroExteriorStop;
  const switchingProduct = start >= skinStop - 2;
  if (switchingProduct) {
    if (performance.now() < creamTransitionAvailableAt) {
      queueCreamTransition();
      return true;
    }
    cancelQueuedCream();
  }

  openingProducts = !switchingProduct;
  const duration = switchingProduct ? 1120 : 1150;
  const distance = (switchingProduct ? finish : skinStop) - start;
  const scrollStart = window.scrollY;
  let lastFrame = performance.now();
  let elapsed = 0;

  function advance(now) {
    elapsed += Math.min(100, Math.max(0, now - lastFrame));
    lastFrame = now;
    const progress = clamp(elapsed / duration);
    const eased = progress * progress * (3 - 2 * progress);
    window.scrollTo({ top: scrollStart + distance * eased, behavior: "instant" });
    paintHeroReveal();

    if (progress < 1) {
      heroPullbackFrame = requestAnimationFrame(advance);
      return;
    }

    heroPullbackFrame = 0;
    openingProducts = false;
    if (!switchingProduct) {
      creamTransitionAvailableAt = performance.now() + skinPreviewHold;
      if (creamRequested) queueCreamTransition();
    }
    if (focusProduct) heroProduct.focus({ preventScroll: true });
  }

  heroPullbackFrame = requestAnimationFrame(advance);
  return true;
}

function advanceProductShowcase(target) {
  if (!reducedMotion.matches && !showingEssence && !heroPullbackFrame) {
    const stage = heroRevealStage.getBoundingClientRect();
    const progress = -heroReveal.getBoundingClientRect().top / Math.max(1, heroProductTravel());
    if (progress >= .94 && stage.top < innerHeight && stage.bottom > innerHeight * .5) {
      if (target instanceof Element && productInfo.contains(target)
          && productInfo.scrollHeight - productInfo.scrollTop > productInfo.clientHeight + 1) return false;
      closeProductPanel();
      showEssence();
      return true;
    }
  }
  return playHeroPullbackStep();
}

window.addEventListener("wheel", event => {
  if (event.defaultPrevented || event.ctrlKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
  const now = performance.now();
  const direction = Math.sign(event.deltaY);
  if (direction < 0) cancelQueuedCream();
  if (now - lastHeroWheelTime > heroWheelGap || direction !== lastHeroWheelDirection) {
    capturedHeroWheel = direction > 0 && advanceProductShowcase(event.target);
  }
  lastHeroWheelTime = now;
  lastHeroWheelDirection = direction;
  if (capturedHeroWheel || heroPullbackFrame) event.preventDefault();
}, { passive: false });

window.addEventListener("touchstart", event => {
  const touch = event.touches[0];
  heroTouchStart = event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY, captured: false } : null;
}, { passive: true });

window.addEventListener("touchmove", event => {
  if (!heroTouchStart || event.touches.length !== 1 || !event.cancelable) return;
  if (heroTouchStart.captured) {
    event.preventDefault();
    return;
  }

  const touch = event.touches[0];
  const dx = touch.clientX - heroTouchStart.x;
  const dy = heroTouchStart.y - touch.clientY;
  if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
    heroTouchStart = null;
    return;
  }
  if (dy < -8) cancelQueuedCream();
  if (dy > 8 && advanceProductShowcase(event.target)) {
    heroTouchStart.captured = true;
    event.preventDefault();
  }
}, { passive: false });

function clearHeroTouch() { heroTouchStart = null; }
window.addEventListener("touchend", clearHeroTouch, { passive: true });
window.addEventListener("touchcancel", clearHeroTouch, { passive: true });

window.addEventListener("keydown", event => {
  if (["ArrowUp", "PageUp", "Home"].includes(event.key)) cancelQueuedCream();
  if (event.key === "Escape" && (heroPullbackFrame || creamRequested)) {
    cancelHeroPullback();
    return;
  }
  if (event.defaultPrevented || event.shiftKey || event.ctrlKey || event.metaKey || event.altKey ||
      event.target instanceof Element && event.target.closest("button, a, input, textarea, select, [contenteditable]")) return;
  if (!["ArrowDown", "PageDown", " "].includes(event.key)) return;
  if (event.repeat ? heroPullbackFrame || !reducedMotion.matches && atSkinReveal() : advanceProductShowcase(event.target)) event.preventDefault();
});

window.addEventListener("scroll", scheduleRender, { passive: true });
window.addEventListener("resize", scheduleRender);
window.addEventListener("pageshow", scheduleRender);
document.addEventListener("visibilitychange", scheduleRender);
new ResizeObserver(scheduleRender).observe(document.body);
storyViewport.addEventListener("change", syncStoryMotion);
reducedMotion.addEventListener("change", scheduleRender);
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
  if (target.closest(".button, .skip-link")) return true;
  if (target.closest(".site-header .header-inner")) return false;
  if (target.closest(".site-header")) {
    target = document.elementsFromPoint(x, y).find(element => !element.closest(".site-header")) ?? document.body;
  }
  if (target.closest(".hero, .perspective, .survey-analysis, .product-gallery")) return false;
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
  const analysisDelay = lineDuration + 300 + stepSequenceDuration;
  const minimumIntro = analysisDelay + (returning ? 250 : 450);
  const maximumIntro = minimumIntro + 550;
  const revealTimeout = 1600;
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

