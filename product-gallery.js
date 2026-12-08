(() => {
  const section = document.querySelector(".product-gallery");
  const stack = section.querySelector(".gallery-stack");
  const results = section.querySelector(".gallery-results");
  const context = section.querySelector(".gallery-context");
  const reason = section.querySelector(".gallery-reason p");
  const selectedProduct = section.querySelector(".gallery-selected-product");
  const description = section.querySelector(".gallery-description");
  const sourceLink = section.querySelector(".gallery-source");
  const criterionPanel = section.querySelector(".gallery-criterion");
  const reviewCriterion = section.querySelector(".gallery-review-criterion");
  const disclosure = section.querySelector(".gallery-disclosure");
  const exampleDisclosure = disclosure.textContent;
  const perspective = section.querySelector(".gallery-perspective");
  const discover = perspective.querySelector(".gallery-perspective-next");
  const statusMessage = perspective.querySelector(".discovery-gallery-status");
  const heading = section.querySelector("#promise-title");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  // Product types are comparison examples. Verified catalog records can supply their own imagery.
  const samples = {
    fit: { name: "가벼운 보습 로션", vessel: "tall", role: "사용 전후의 느낌 비교", reason: "새 제품을 하나씩 바꾸며 바른 직후와 시간이 지난 뒤의 사용감을 비교해 보세요." },
    ingredients: { name: "보습 세럼", vessel: "slim", role: "전성분표 나란히 보기", reason: "기존에 편하게 쓴 제품과 전성분표를 비교해 눈여겨볼 성분을 정리해 보세요." },
    traits: { name: "보습 크림", vessel: "wide", role: "시간과 부위에 따른 사용감 비교", reason: "볼과 이마의 느낌이 다르다면 같은 제품이라도 부위별 사용감을 따로 살펴보세요." },
    products: { name: "젤 보습제", vessel: "wide", role: "일상에 맞는 제형 비교", reason: "평소 사용하는 시간에 발림성과 마무리감을 비교해 꾸준히 쓰기 편한 제형을 찾아보세요." },
    other: { name: "보습 에센스", vessel: "slim", role: "피부 변화가 반복되는 상황 기록", reason: "사용한 부위와 상황을 짧게 기록해 비슷한 환경에서 같은 변화가 반복되는지 살펴보세요." },
  };
  const levels = ["가장 추천", "추천", "고려"];
  let cards = [];
  let active = 0;
  let wheelTime = -Infinity;
  let touchStart;
  let lastSwipe = -Infinity;
  let pending;

  function select(index, focus = false) {
    if (index < 0 || index >= cards.length) return false;
    active = index;
    cards.forEach(({ button }, position) => {
      if (section.dataset.showcase !== "verified") button.dataset.offset = position - active;
      button.setAttribute("aria-pressed", String(position === active));
      button.tabIndex = position === active ? 0 : -1;
    });
    reason.textContent = cards[index].product.reason;
    selectedProduct.hidden = section.dataset.showcase !== "verified";
    selectedProduct.textContent = [cards[index].product.brand, cards[index].product.name].filter(Boolean).join(" · ");
    description.textContent = cards[index].product.role ?? "";
    description.hidden = section.dataset.showcase !== "verified" || !description.textContent;
    const source = cards[index].product.source;
    sourceLink.hidden = section.dataset.showcase !== "verified" || !isOfficialLink(source);
    if (!sourceLink.hidden) sourceLink.href = source;
    else sourceLink.removeAttribute("href");
    if (focus) cards[index].button.focus({ preventScroll: true });
    return true;
  }

  function makeCard(product, priority, index) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "gallery-card";
    button.dataset.priority = priority;
    button.innerHTML = '<span class="gallery-visual" aria-hidden="true"></span><span class="gallery-tier"></span><strong class="gallery-product-name"></strong>';
    button.querySelector(".gallery-tier").textContent = levels[priority];
    button.querySelector(".gallery-product-name").textContent = [product.brand, product.name].filter(Boolean).join(" · ");
    const visual = button.querySelector(".gallery-visual");
    if (product.image) {
      const image = document.createElement("img");
      image.src = product.image;
      image.alt = "";
      visual.append(image);
    } else if (product.vessel && !product.source) {
      const vessel = document.createElement("span");
      vessel.className = "gallery-vessel";
      vessel.dataset.shape = product.vessel;
      const inscription = document.createElement("span");
      inscription.textContent = product.name;
      vessel.append(inscription);
      visual.append(vessel);
    }
    button.addEventListener("click", () => {
      if (performance.now() - lastSwipe > 400) select(index, true);
    });
    return { product, button };
  }

  section.addEventListener("truvie:criteria-ready", event => {
    delete section.dataset.showcase;
    delete stack.dataset.count;
    delete results.dataset.presentation;
    criterionPanel.hidden = true;
    disclosure.textContent = exampleDisclosure;
    disclosure.hidden = false;
    const { status, productSelectionCriteria, interestCategories, confirmedExperiences } = event.detail;
    const criteria = [...productSelectionCriteria.selected, ...confirmedExperiences, ...interestCategories];
    const order = [...new Set([...criteria.map(item => item.sampleId ?? item.id), ...Object.keys(samples)])]
      .filter(id => Object.hasOwn(samples, id)).slice(0, 3);
    const discoveryCriterion = productSelectionCriteria.selected.find(item => item.sampleId);
    const spatialOrder = [2, 0, 1];
    cards = spatialOrder.map((priority, index) => {
      const id = order[priority];
      const product = samples[id];
      const example = id === discoveryCriterion?.sampleId ? { ...product, reason: discoveryCriterion.label } : product;
      return makeCard(example, priority, index);
    });
    stack.replaceChildren(...cards.map(card => card.button));
    context.textContent = criteria.length && status !== "comparison-example"
      ? "탐색에서 남긴 기준과 관련된 세 가지 제품 유형을 살펴보세요."
      : "제품을 비교할 때 살펴볼 세 가지 예시입니다.";
    select(1);
    results.hidden = false;
    section.querySelector(".gallery-return").hidden = true;
    results.classList.remove("gallery-reveal");
    requestAnimationFrame(() => results.classList.add("gallery-reveal"));
  });

  function isOfficialLink(source) {
    if (typeof source !== "string") return false;
    try { return new URL(source).protocol === "https:"; }
    catch { return false; }
  }

  async function prepareProducts(criteria, signal) {
    let response;
    const detail = { criteria, signal, respondWith(value) { response ??= Promise.resolve(value); } };
    section.dispatchEvent(new CustomEvent("truvie:recommendation-request", { bubbles: true, detail }));
    if (!response) section.dispatchEvent(new CustomEvent("truvie:catalog-fallback", { bubbles: true, detail }));
    const records = await response;
    if (!Array.isArray(records) || signal.aborted) return [];
    const candidates = records.filter(product => product && levels.includes(product.priority)
      && ["name", "reason"].every(key => typeof product[key] === "string" && product[key].trim())
      && (product.image || isOfficialLink(product.source)))
      .sort((a, b) => levels.indexOf(a.priority) - levels.indexOf(b.priority))
      .slice(0, 3);
    const checked = await Promise.all(candidates.map(async product => {
      if (!product.image) return product;
      const image = new Image();
      image.src = product.image;
      try {
        await image.decode();
        return product;
      } catch {
        return null;
      }
    }));
    return checked.filter(Boolean);
  }

  function mountShowcase(products, criteria) {
    const illustrated = products.every(product => product.image);
    const layered = illustrated && products.length === 3;
    const arrangement = layered ? [products[2], products[0], products[1]] : products;
    const center = layered ? 1 : 0;
    section.dataset.showcase = "verified";
    section.dataset.analysisState = "recommended";
    results.dataset.presentation = illustrated ? "visual" : "catalog";
    stack.dataset.count = products.length;
    cards = arrangement.map((product, index) => {
      const card = makeCard(product, levels.indexOf(product.priority), index);
      card.button.dataset.offset = index - center;
      card.button.style.setProperty("--showcase-order", index);
      return card;
    });
    stack.replaceChildren(...cards.map(card => card.button));
    context.textContent = "화장품을 선택해 추천 이유를 살펴보세요.";
    disclosure.textContent = "제조사가 공개한 제품 특성을 선택 기준과 비교했어요. 실제 사용감과 효과는 개인마다 다를 수 있어요.";
    disclosure.hidden = false;
    const labels = criteria.productSelectionCriteria.selected.map(item => item.label);
    criterionPanel.querySelector("p").textContent = labels.join(" · ");
    criterionPanel.hidden = !labels.length;
    section.querySelector(".gallery-return").hidden = true;
    results.classList.remove("gallery-reveal");
    select(center);
    perspective.hidden = true;
    results.hidden = false;
    section.setAttribute("aria-labelledby", heading.id);
  }

  section.addEventListener("truvie:discovery-reset", () => {
    pending?.abort();
    results.hidden = true;
    delete section.dataset.showcase;
    cards = [];
    stack.replaceChildren();
    statusMessage.hidden = true;
  });
  section.addEventListener("truvie:discover-products", async event => {
    if (pending || perspective.hidden) return;
    const request = new AbortController();
    pending = request;
    const startingHash = location.hash;
    const hadFocus = perspective.contains(document.activeElement);
    discover.setAttribute("aria-disabled", "true");
    discover.classList.add("is-focusing");
    statusMessage.hidden = true;
    let timeout;
    const stop = new Promise(resolve => {
      request.signal.addEventListener("abort", () => resolve([]), { once: true });
      timeout = setTimeout(() => resolve(null), 7000);
    });
    const animations = [];
    try {
      const products = await Promise.race([prepareProducts(event.detail, request.signal), stop]);
      clearTimeout(timeout);
      if (request.signal.aborted || perspective.hidden || location.hash !== startingHash) return;
      if (products === null) throw new Error("Recommendation request timed out");
      if (!products.length) {
        statusMessage.textContent = "현재 표시할 수 있는 추천 제품이 없어요. 확인한 선택 기준은 이 화면에 남아 있어요.";
        statusMessage.hidden = false;
        return;
      }
      if (!reducedMotion.matches) {
        section.classList.add("is-darkening-room");
        const easing = "cubic-bezier(.22, 1, .36, 1)";
        animations.push(perspective.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing, fill: "forwards" }));
        const backdrop = section.animate([
          { backgroundColor: "#d1dfe8" }, { backgroundColor: "#101e2b" },
        ], { delay: 250, duration: 650, easing, fill: "both" });
        animations.push(backdrop);
        await backdrop.finished;
      }
      if (request.signal.aborted || perspective.hidden || location.hash !== startingHash) return;
      section.classList.add("is-entering-showcase");
      stack.inert = true;
      mountShowcase(products, event.detail);
      if (hadFocus && (document.activeElement === discover || document.activeElement === document.body)) {
        heading.focus({ preventScroll: true });
      }
      const entrance = section.getAnimations({ subtree: true }).filter(animation => animation.animationName?.startsWith("showcase-"));
      await Promise.allSettled(entrance.map(animation => animation.finished));
    } catch {
      if (!request.signal.aborted && !perspective.hidden) {
        statusMessage.textContent = "추천 제품을 불러오지 못했어요. 확인한 선택 기준은 이 화면에 남아 있어요.";
        statusMessage.hidden = false;
      }
    } finally {
      request.abort();
      clearTimeout(timeout);
      animations.forEach(animation => animation.cancel());
      discover.removeAttribute("aria-disabled");
      discover.classList.remove("is-focusing");
      section.classList.remove("is-entering-showcase");
      section.classList.remove("is-darkening-room");
      stack.inert = false;
      pending = null;
    }
  });

  reviewCriterion.addEventListener("click", () => {
    if (pending) return;
    delete section.dataset.showcase;
    section.dataset.analysisState = "success";
    results.hidden = true;
    perspective.hidden = false;
    section.setAttribute("aria-labelledby", "gallery-perspective-title");
    section.scrollIntoView({ behavior: reducedMotion.matches ? "instant" : "smooth" });
    discover.focus({ preventScroll: true });
  });

  stack.addEventListener("keydown", event => {
    const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[event.key];
    if (step && select(active + step, true)) event.preventDefault();
  });
  stack.addEventListener("wheel", event => {
    if (event.ctrlKey || results.dataset.presentation === "catalog") return;
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    if (!delta) return;
    const next = active + Math.sign(delta);
    if (next < 0 || next >= cards.length || !event.cancelable) return;
    event.preventDefault();
    const now = performance.now();
    if (now - wheelTime > 320) {
      const focusWithin = stack.contains(document.activeElement);
      select(next, focusWithin);
    }
    wheelTime = now;
  }, { passive: false });
  stack.addEventListener("touchstart", event => {
    touchStart = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  stack.addEventListener("touchend", event => {
    if (!touchStart) return;
    const touch = event.changedTouches[0];
    const x = touch.clientX - touchStart.clientX;
    const y = touch.clientY - touchStart.clientY;
    touchStart = null;
    if (Math.abs(x) > 36 && Math.abs(x) > Math.abs(y) * 1.25 && select(active - Math.sign(x))) {
      lastSwipe = performance.now();
    }
  }, { passive: true });
  stack.addEventListener("touchcancel", () => { touchStart = null; });
})();
