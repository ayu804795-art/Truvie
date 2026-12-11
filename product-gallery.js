(() => {
  const section = document.querySelector(".product-gallery");
  const comparison = section.querySelector(".gallery-product-comparison");
  const purposePanel = section.querySelector(".gallery-purpose-results");
  const purposeItems = purposePanel.querySelector(".gallery-purpose-items");
  const summaryButton = section.querySelector(".gallery-heading .gallery-summary-open");
  const emptySummaryButton = section.querySelector(".gallery-summary-empty");
  const summaryDialog = section.querySelector(".gallery-summary-dialog");
  const summaryGlass = summaryDialog.querySelector(".gallery-summary-glass");
  for (const button of [summaryButton, emptySummaryButton]) {
    button.addEventListener("click", () => summaryDialog.showModal());
  }
  summaryDialog.addEventListener("click", event => {
    if (event.target === summaryDialog || event.target.closest('a[href="#section-04"]')) summaryDialog.close();
  });
  const stack = section.querySelector(".gallery-stack");
  const results = section.querySelector(".gallery-results");
  const context = section.querySelector(".gallery-context");
  const reason = section.querySelector(".gallery-recommendation-reason");
  const recommendationFit = section.querySelector(".gallery-recommendation-fit");

  function showIngredientGraph(graph, ingredients, supporting = [], cautions = []) {
    const labels = { caution: "주의", support: "고민 관련", neutral: "근거 미확인" };
    const findings = new Map();
    const add = (ingredient, reason, status) => {
      const key = truvieCatalog.ingredientKey(ingredient);
      if (ingredient && !findings.has(key)) findings.set(key, { ingredient, reason, status });
    };
    for (const item of cautions) add(item.ingredient, item.reason, "caution");
    for (const item of supporting) add(item.ingredient, item.reason, "support");
    for (const ingredient of ingredients) add(ingredient, "현재 확인한 정보에서 이 성분과 입력한 피부 고민의 연결 근거를 찾지 못했어요.", "neutral");

    const list = graph.querySelector("ul");
    const detail = graph.querySelector(".gallery-ingredient-detail");
    const axes = [...findings.values()].slice(0, 6);
    const point = (index, radius) => {
      const angle = index * 2 * Math.PI / axes.length - Math.PI / 2;
      return [50 + radius * Math.cos(angle), 50 + radius * Math.sin(angle)];
    };
    const svgNode = (tag, attributes) => {
      const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
      for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
      return node;
    };
    const chart = svgNode("svg", { viewBox: "0 0 100 100", "aria-hidden": "true", class: "gallery-radar-grid" });
    const points = radius => axes.map((_, index) => point(index, radius).join(",")).join(" ");
    if (axes.length >= 3) {
      for (const radius of [13, 26]) chart.append(svgNode("polygon", { points: points(radius), class: "radar-ring" }));
      chart.append(svgNode("polygon", {
        points: axes.map(({ status }, index) => point(index, status === "neutral" ? 13 : 26).join(",")).join(" "),
        class: "radar-evidence",
      }));
    } else if (axes.length) {
      for (const radius of [13, 26]) chart.append(svgNode("circle", { cx: 50, cy: 50, r: radius, class: "radar-ring" }));
    }
    const tiles = axes.map(({ ingredient, reason, status }, index) => {
      const item = document.createElement("li");
      const button = document.createElement("button");
      const category = document.createElement("small");
      const [x, y] = point(index, 38);
      const [x2, y2] = point(index, 26);
      const [cx, cy] = point(index, status === "neutral" ? 13 : 26);
      chart.append(svgNode("line", { x1: 50, y1: 50, x2, y2, class: "radar-spoke" }));
      const dot = svgNode("circle", { cx, cy, r: status === "support" ? 2 : 1.6, class: "radar-point", "data-ingredient-status": status });
      item.style.setProperty("--axis-x", x + "%");
      item.style.setProperty("--axis-y", y + "%");
      button.type = "button";
      button.dataset.ingredientStatus = status;
      button.setAttribute("aria-pressed", "false");
      category.textContent = labels[status];
      button.append(ingredient, category);
      button.addEventListener("click", () => {
        for (const tile of list.children) tile.firstElementChild.setAttribute("aria-pressed", String(tile === item));
        detail.textContent = ingredient + " · " + reason;
      });
      if (status === "support") {
        const hitArea = svgNode("circle", { cx, cy, r: 4, class: "radar-point-hit" });
        hitArea.addEventListener("click", () => button.click());
        chart.append(hitArea);
      }
      chart.append(dot);
      item.append(button);
      return item;
    });
    graph.querySelector(".gallery-radar-grid")?.remove();
    list.before(chart);
    list.replaceChildren(...tiles);
    list.parentElement.hidden = !tiles.length;
    detail.textContent = tiles.length ? "성분이나 빛나는 점을 선택하면 피부 고민과의 관계를 볼 수 있어요." : "표시할 성분 정보가 없어요.";
    graph.hidden = false;
    if (!graph.closest(".gallery-product-comparison")) tiles[0]?.firstElementChild.click();
  }
  const selectedProduct = section.querySelector(".gallery-selected-product");
  const selectedBrand = section.querySelector(".gallery-selected-brand");
  const selectedIngredients = section.querySelector(".gallery-selected-ingredients");
  const description = section.querySelector(".gallery-description");
  const selectedRank = section.querySelector(".gallery-selected-rank");
  const purchaseLink = section.querySelector(".gallery-purchase");
  const linkNote = section.querySelector(".gallery-link-note");
  const sourceLink = section.querySelector(".gallery-source");
  const criterionPanel = section.querySelector(".gallery-criterion");
  const galleryIntro = section.querySelector(".gallery-intro");
  const introHeading = galleryIntro.querySelector("h2");
  const introCopy = galleryIntro.querySelector(".gallery-intro-copy");
  const initialIntroHeading = introHeading.textContent;
  const initialIntroCopy = introCopy.textContent;
  const galleryReturn = section.querySelector(".gallery-return");
  const disclosure = section.querySelector(".gallery-disclosure");
  const exampleDisclosure = disclosure.textContent;
  const heading = section.querySelector("#promise-title");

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
    const product = cards[index].product;
    const evidence = product.evidence;
    const reasons = (evidence?.ingredients ?? []).slice(0, 2)
      .map(({ ingredient, reason }) => ingredient + " · " + reason);
    reason.textContent = [...reasons, product.reason].filter(Boolean).join(" ");
    reason.hidden = !reason.textContent;
    recommendationFit.hidden = !reason.textContent;
    recommendationFit.querySelector(".gallery-recommendation-status").textContent = evidence?.ingredients?.length || evidence?.concern
      ? "입력한 피부 고민에 맞춰 고려할 수 있는 제품이에요."
      : evidence?.texture || evidence?.finish
        ? "원하는 사용감에는 맞지만, 피부 고민과의 적합성은 확인하기 어려워요."
        : "확인된 정보만으로 피부 적합성을 판단하기 어려워요.";
    selectedProduct.hidden = section.dataset.showcase !== "verified";
    selectedProduct.textContent = product.name;
    selectedBrand.textContent = product.brand ?? "";
    selectedBrand.hidden = selectedProduct.hidden || !selectedBrand.textContent;
    description.textContent = cards[index].product.role ?? "";
    description.hidden = Boolean(evidence) || section.dataset.showcase !== "verified" || !description.textContent;
    const { priority, keyIngredients, fullIngredients, detailUrl, source, purchaseUrl, ingredientScope } = cards[index].product;
    selectedRank.textContent = priority ?? "";
    showIngredientGraph(results.querySelector(".gallery-evidence"), keyIngredients?.length ? keyIngredients : fullIngredients ?? [], evidence?.ingredients);
    selectedIngredients.textContent = keyIngredients?.length ? "주요 성분 · " + keyIngredients.join(", ") : "";
    selectedIngredients.hidden = !selectedIngredients.textContent;
    for (const [link, url] of [[sourceLink, detailUrl ?? source], [purchaseLink, purchaseUrl]]) {
      link.hidden = !isOfficialLink(url);
      if (link.hidden) link.removeAttribute("href");
      else link.href = url;
    }
    const notes = [];
    if (purchaseLink.hidden) notes.push("확인된 구매처가 없어요.");
    if (sourceLink.hidden) notes.push("확인된 공식 상세 페이지가 없어요.");
    if (ingredientScope === "variant") notes.push("호수에 따라 성분표가 달라요.");
    if (ingredientScope === "key") notes.push("공개된 주요 성분만 검토했어요.");
    else if (ingredientScope === "unknown") notes.push("성분표가 없어 공식 제품 분류와 제형을 기준으로 비교했어요.");
    linkNote.hidden = !notes.length;
    linkNote.textContent = notes.join(" ");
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

  async function prepareProducts(criteria, signal, acceptAlternative) {
    let response;
    const detail = { criteria, signal, purpose: acceptAlternative ? "alternative" : "recommendation", respondWith(value) { response ??= Promise.resolve(value); } };
    section.dispatchEvent(new CustomEvent("truvie:recommendation-request", { bubbles: true, detail }));
    if (!response) section.dispatchEvent(new CustomEvent("truvie:catalog-fallback", { bubbles: true, detail }));
    const records = await response;
    if (!Array.isArray(records) || signal.aborted) return [];
    const candidates = records.filter(product => product && levels.includes(product.priority)
      && ["name", "reason"].every(key => typeof product[key] === "string" && product[key].trim())
      && (product.image || isOfficialLink(product.detailUrl ?? product.source))
      && (!acceptAlternative || isOfficialLink(product.detailUrl ?? product.source) && acceptAlternative(product)))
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
        return { ...product, image: undefined };
      }
    }));
    return checked.filter(Boolean);
  }

  function mountShowcase(products, criteria) {
    const layered = products.length === 3;
    const arrangement = layered ? [products[2], products[0], products[1]] : products;
    const center = layered ? 1 : 0;
    section.dataset.showcase = "verified";
    section.dataset.analysisState = "recommended";
    results.dataset.presentation = "curation";
    stack.dataset.count = products.length;
    cards = arrangement.map((product, index) => {
      const card = makeCard(product, levels.indexOf(product.priority), index);
      card.button.dataset.offset = index - center;
      card.button.style.setProperty("--showcase-order", index);
      return card;
    });
    stack.replaceChildren(...cards.map(card => card.button));
    context.textContent = "피부 고민과 성분 정보를 바탕으로 제안합니다.";
    disclosure.textContent = "제조사가 공개한 제품 특성을 선택 기준과 비교했어요. 실제 사용감과 효과는 개인마다 다를 수 있어요.";
    disclosure.hidden = true;
    const labels = criteria.productSelectionCriteria.selected.map(item => item.label);
    criterionPanel.querySelector("p").textContent = labels.join(" · ");
    criterionPanel.hidden = true;
    section.querySelector(".gallery-return").hidden = true;
    results.classList.remove("gallery-reveal");
    select(center);
    results.hidden = false;
    section.setAttribute("aria-labelledby", heading.id);
  }

  section.addEventListener("truvie:prepare-products", event => {
    pending?.abort();
    const controller = new AbortController();
    pending = controller;
    const timeout = setTimeout(() => controller.abort(), 7000);
    const stopped = new Promise(resolve => controller.signal.addEventListener("abort", () => resolve(null), { once: true }));
    const products = Promise.race([prepareProducts(event.detail.criteria, controller.signal, event.detail.acceptAlternative), stopped])
      .catch(() => null)
      .finally(() => {
        clearTimeout(timeout);
        if (pending === controller) pending = undefined;
      });
    event.detail.respondWith(products);
  });

  section.addEventListener("truvie:discovery-reset", () => {
    pending?.abort();
    comparison.hidden = true;
    purposePanel.hidden = true;
    summaryButton.hidden = true;
    emptySummaryButton.hidden = true;
    if (summaryDialog.open) summaryDialog.close();
    purposeItems.replaceChildren();
    section.classList.remove("is-entering-showcase", "is-reentering-gallery", "is-curating-entry");
    results.hidden = true;
    galleryIntro.hidden = false;
    introHeading.textContent = initialIntroHeading;
    introCopy.textContent = initialIntroCopy;
    galleryReturn.hidden = false;
    section.setAttribute("aria-labelledby", "gallery-intro-title");
    delete section.dataset.showcase;
    cards = [];
    stack.replaceChildren();
  });

  section.addEventListener("truvie:show-recommendations", event => {
    const { products, analysis, message } = event.detail;
    const summaries = analysis.productComparison ? [] : (analysis.purposeResults ?? []);
    purposeItems.replaceChildren(...summaries.map(({ id, label, summary }) => {
      const item = document.createElement("article");
      const title = document.createElement("h3");
      const copy = document.createElement("p");
      title.textContent = label;
      copy.textContent = id === "products" && !products?.length && !analysis.recommendationRequested ? message || summary : summary;
      item.append(title, copy);
      return item;
    }));
    purposePanel.hidden = !summaries.length;
    summaryButton.hidden = !products?.length || !summaries.length || Boolean(analysis.productComparison);
    emptySummaryButton.hidden = !analysis.recommendationRequested || Boolean(products?.length) || !summaries.length;
    if (summaryDialog.open) summaryDialog.close();
    if (summaryButton.hidden && emptySummaryButton.hidden) summaryDialog.before(purposePanel);
    else summaryGlass.append(purposePanel);
    if (analysis.productComparison) {
      const { id, name, status, match, note, ingredients, image, usage, supporting, cautions, scopeLabel, ingredientScope, featuredProduct, sourceUrl, market } = analysis.productComparison;
      comparison.dataset.featured = featuredProduct ? id : "";
      const formulaSource = comparison.querySelector(".gallery-formula-source");
      formulaSource.hidden = !isOfficialLink(sourceUrl);
      if (formulaSource.hidden) formulaSource.removeAttribute("href");
      else formulaSource.href = sourceUrl;
      const photo = comparison.querySelector("img");
      photo.hidden = !image;
      comparison.querySelector("figcaption").hidden = Boolean(image);
      if (image) {
        photo.src = image;
        photo.alt = name;
      } else photo.removeAttribute("src");
      const fields = {
        "#gallery-comparison-title": name,
        ".gallery-comparison-status": status,
        ".gallery-comparison-usage": usage === "using" ? "사용 중인 제품" : usage === "considering" ? "구매 고민 중인 제품" : "",
        ".gallery-comparison-scope": market ? scopeLabel + " · " + market : scopeLabel,
        ".gallery-comparison-match": match,
        ".gallery-comparison-note": note,
        ".gallery-comparison-ingredients": ingredients,
      };
      for (const [selector, value] of Object.entries(fields)) comparison.querySelector(selector).textContent = value;
      const formula = ingredients ? ingredients.split(", ") : [];
      const formulaKeys = new Set(formula.map(truvieCatalog.ingredientKey));
      const isIngredient = item => formulaKeys.has(truvieCatalog.ingredientKey(item.ingredient));
      showIngredientGraph(comparison.querySelector(".gallery-evidence"), formula, supporting, cautions.filter(isIngredient));
      const details = comparison.querySelector("details");
      details.open = false;
      details.querySelector("summary").textContent = ingredientScope === "full" ? "검토한 전성분 보기" : "검토한 주요 성분 보기";
      details.hidden = !ingredients;
      comparison.hidden = false;
      galleryIntro.hidden = true;
      results.hidden = true;
      galleryReturn.hidden = true;
      section.dataset.analysisState = "compared";
      section.setAttribute("aria-labelledby", "gallery-comparison-title");
    } else if (products?.length) {
      galleryIntro.hidden = true;
      mountShowcase(products, analysis);

    } else if (analysis.recommendationRequested) {
      section.dataset.analysisState = "unavailable";
      section.setAttribute("aria-labelledby", introHeading.id);
      introHeading.textContent = "맞춤 추천 결과";
      introCopy.textContent = message;
      galleryIntro.hidden = false;
      results.hidden = true;
      galleryReturn.hidden = true;
    } else if (summaries.length) {
      galleryIntro.hidden = true;
      results.hidden = true;
      galleryReturn.hidden = true;
      section.dataset.analysisState = "reviewed";
      if (!summaries.some(item => item.id === "products") && message) {
        const availability = document.createElement("p");
        availability.className = "gallery-curation-unavailable";
        availability.textContent = message;
        purposeItems.append(availability);
      }
      section.setAttribute("aria-labelledby", "gallery-purpose-title");
    } else {
      section.dataset.analysisState = "unavailable";
      section.setAttribute("aria-labelledby", introHeading.id);
      delete section.dataset.showcase;
      introHeading.textContent = "피부 분석을 다시 확인해 주세요.";
      introCopy.textContent = message;
      galleryIntro.hidden = false;
      results.hidden = true;
      galleryReturn.hidden = true;
    }
  });

  stack.addEventListener("keydown", event => {
    const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[event.key];
    if (step && select(active + step, true)) event.preventDefault();
  });
  stack.addEventListener("wheel", event => {
    if (event.ctrlKey || results.dataset.presentation === "curation") return;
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
