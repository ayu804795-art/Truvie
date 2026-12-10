(() => {
  for (const image of document.querySelectorAll(".wordmark .brand-logo")) {
    const showWordmark = () => {
      image.hidden = !image.naturalWidth;
      image.nextElementSibling.hidden = !image.hidden;
    };
    image.addEventListener("load", showWordmark);
    image.addEventListener("error", () => {
      showWordmark();
      if (!image.hasAttribute("data-tried-origin")) {
        image.setAttribute("data-tried-origin", "");
        image.src = "https://raw.githubusercontent.com/ayu804795-art/Truvie/main/assets/truvie-wordmark-portfolio.png";
      }
    });
    if (image.complete && !image.naturalWidth) image.dispatchEvent(new Event("error"));
    showWordmark();
  }

  const sections = [...document.querySelectorAll("main .hero, main section[id^='section-0']")];
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let active;
  let destination;
  let previousY = scrollY;
  let frame;
  let settled;
  let candidate;

  function update() {
    frame = 0;
    if (destination) return;
    const direction = Math.sign(scrollY - previousY);
    previousY = scrollY;
    const line = innerHeight * .5;
    const margin = Math.min(42, innerHeight * .06);
    const current = active?.getBoundingClientRect();
    const target = candidate || (current && current.top < line + margin && current.bottom > line - margin
      ? active : sections.find(section => {
        const bounds = section.getBoundingClientRect();
        return bounds.top <= line && bounds.bottom > line;
      }));
    candidate = undefined;
    if (target === active || !target) return;
    const from = active;
    active = target;
    const detail = { from, to: target, direction: from
      ? Math.sign(sections.indexOf(target) - sections.indexOf(from)) : direction };
    from?.dispatchEvent(new CustomEvent("truvie:section-leave", { detail }));
    target.dispatchEvent(new CustomEvent("truvie:section-enter", { detail }));
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  function finishNavigation() {
    clearTimeout(settled);
    if (destination) {
      const bounds = destination.getBoundingClientRect();
      if (bounds.bottom > 0 && bounds.top < innerHeight) candidate = destination;
      destination = undefined;
    }
    schedule();
  }

  function watchNavigation(target) {
    destination = target;
    clearTimeout(settled);
    settled = setTimeout(finishNavigation, motion.matches ? 0 : 160);
  }

  // Explicit navigation skips incidental reveals along the smooth-scroll path.
  document.addEventListener("truvie:navigate", event => watchNavigation(event.detail));
  let sceneTransition;
  window.truvieVisitSection = function visitSection(target, { animate = true, focus = target, hash = "#" + target.id } = {}) {
    const previous = sceneTransition;
    sceneTransition = undefined;
    previous?.skipTransition();
    const root = document.documentElement;
    function land() {
      if (focus === target && !target.hasAttribute("tabindex")) target.tabIndex = -1;
      if (location.hash !== hash) history.pushState(null, "", hash);
      watchNavigation(target);
      target.scrollIntoView({ behavior: "instant" });
      focus.focus({ preventScroll: true });
      finishNavigation();
    }

    if (!animate || motion.matches || !document.startViewTransition ||
        Math.abs(target.getBoundingClientRect().top) < 2) {
      root.classList.remove("is-truvie-scene-change");
      land();
      return Promise.resolve();
    }

    root.classList.add("is-truvie-scene-change");
    const transition = document.startViewTransition(() => {
      if (sceneTransition === transition) land();
    });
    sceneTransition = transition;
    const controls = new AbortController();
    const cancel = () => transition.skipTransition();
    for (const type of ["wheel", "touchstart", "popstate"]) {
      window.addEventListener(type, cancel, { passive: true, signal: controls.signal });
    }
    motion.addEventListener("change", cancel, { signal: controls.signal });
    return transition.finished.finally(() => {
      controls.abort();
      if (sceneTransition !== transition) return;
      sceneTransition = undefined;
      root.classList.remove("is-truvie-scene-change");
    });
  };

  document.addEventListener("click", event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest("a[href^='#']");
    const target = link?.hash === "#top" ? sections[0] : sections.find(section => section.id && "#" + section.id === link?.hash);
    if (!target) return;
    event.preventDefault();
    window.truvieVisitSection(target, { hash: link.hash });
  });
  for (const type of ["wheel", "touchstart"]) window.addEventListener(type, () => {
    if (destination) {
      destination = undefined;
      clearTimeout(settled);
      schedule();
    }
  }, { passive: true });
  window.addEventListener("scroll", () => {
    if (destination) watchNavigation(destination);
    else schedule();
  }, { passive: true });
  window.addEventListener("scrollend", finishNavigation);
  window.addEventListener("resize", schedule);
  window.addEventListener("pageshow", schedule);
  schedule();
})();
