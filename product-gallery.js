(() => {
  const section = document.querySelector(".product-gallery");
  const stack = section.querySelector(".gallery-stack");
  const results = section.querySelector(".gallery-results");
  const context = section.querySelector(".gallery-context");
  const reason = section.querySelector(".gallery-reason p");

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

  function select(index, focus = false) {
    if (index < 0 || index >= cards.length) return false;
    active = index;
    cards.forEach(({ button }, position) => {
      button.dataset.offset = position - active;
      button.setAttribute("aria-pressed", String(position === active));
      button.tabIndex = position === active ? 0 : -1;
    });
    reason.textContent = cards[index].product.reason;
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
    } else {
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

  stack.addEventListener("keydown", event => {
    const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[event.key];
    if (step && select(active + step, true)) event.preventDefault();
  });
  stack.addEventListener("wheel", event => {
    if (event.ctrlKey) return;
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
