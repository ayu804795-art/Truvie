(() => {
  const studio = document.querySelector(".skin-studio");
  const find = selector => studio.querySelector(selector);
  const entry = document.querySelector(".concern-next");
  const intake = find(".studio-intake");
  const concern = find(".studio-concern");
  const start = find(".studio-focus");
  const lens = find(".studio-lens");
  const explore = find(".studio-explore");
  const processing = find(".studio-processing");
  const processingTitle = find("#studio-processing-title");
  const topicList = find(".studio-topics");
  const observation = find(".studio-observation");
  const save = find(".studio-save");
  const productSection = document.querySelector("#brand-promise");
  const perspective = productSection.querySelector(".gallery-perspective");
  const perspectiveTitle = perspective.querySelector("h2");
  const discoveryButtons = [...perspective.querySelectorAll(".discovery-lenses button")];
  const discoverProducts = perspective.querySelector(".gallery-perspective-next");
  const deeperDiscovery = perspective.querySelector(".discovery-deeper");
  const startPersonalDiscovery = perspective.querySelector(".discovery-start");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const categories = [...find(".studio-categories").querySelectorAll("button")];
  const defaultPlaceholder = concern.placeholder;
  const broadPlaceholder = "선택한 항목과 관련된 피부 고민이나 화장품 사용 경험을 자유롭게 이야기해 주세요.";
  const categoryPlaceholders = {
    fit: "사용 중인 화장품이 내 피부에 잘 맞는지 궁금했던 경험을 남겨보세요.",
    ingredients: "궁금했던 화장품 성분이나 성분에 대한 고민을 남겨보세요.",
    traits: "평소 느끼는 피부의 특징이나 변화에 대해 자유롭게 이야기해 주세요.",
    products: "화장품을 선택하면서 어려웠던 점을 자유롭게 남겨보세요.",
    other: "피부와 화장품에 대해 궁금했던 것을 자유롭게 이야기해 주세요.",
    "fit+ingredients": "화장품 성분이 내 피부에 잘 맞는지 궁금했던 점을 남겨보세요.",
    "fit+traits": "평소 느끼는 피부 특성과 화장품 사용 경험에 대해 이야기해 주세요.",
    "fit+products": "내 피부에 맞는 화장품을 선택하면서 고민했던 점을 남겨보세요.",
    "fit+other": "화장품이 내 피부에 잘 맞는지 또는 그 밖에 궁금했던 점을 남겨보세요.",
    "ingredients+traits": "내 피부의 특징과 화장품 성분의 관계에서 궁금했던 점을 남겨보세요.",
    "ingredients+products": "화장품 성분을 확인하거나 제품을 선택하면서 어려웠던 점을 남겨보세요.",
    "ingredients+other": "화장품 성분을 비롯해 평소 궁금했던 것을 자유롭게 남겨보세요.",
    "products+traits": "평소 느끼는 피부 특성과 화장품 선택에 관한 고민을 이야기해 주세요.",
    "other+traits": "평소 느끼는 피부의 특징이나 그 밖의 피부 고민을 자유롭게 남겨보세요.",
    "other+products": "화장품 선택에 관한 고민이나 평소 궁금했던 것을 자유롭게 남겨보세요.",
  };
  const experiences = new Set();
  const criteria = new Set();
  let activeTopic;
  let composing = false;
  let entering = false;
  let studioEntrySeen = false;
  let starting = false;
  let finishing = false;
  let discovery;
  let discoveryLens;
  let exampleDiscovery = false;
  let nearCategory;

  const topics = {
    fit: {
      label: "사용 전후 비교", keywords: /따갑|따가|가렵|붉|자극|트러블|뒤집|화끈|발진|민감/,
      text: "제품을 바꾼 뒤 불편함이 생겼다면 사용을 쉬고, 어느 부위에서 언제부터 변화가 있었는지 살펴보세요.",
      experience: "제품을 바꾼 뒤 피부가 불편했던 적이 있어요.",
      criterion: "새 제품은 한 번에 하나씩 바꾸고 사용 전후를 비교하기",
    },
    ingredients: {
      label: "성분표 비교", keywords: /성분|향료|향수|알레르기|레티놀|향이|전성분/,
      text: "사용감이 비슷한 제품도 성분 구성이 다를 수 있어요. 전에 잘 써 온 제품과 불편했던 제품의 전성분표를 나란히 살펴보세요.",
      experience: "특정 성분이 든 제품을 쓴 뒤 불편함을 느낀 적이 있어요.",
      criterion: "전에 불편했던 제품을 참고해 전성분을 비교하기",
    },
    traits: {
      label: "시간과 부위에 따른 변화", keywords: /건조|당김|당겨|땅겨|유분|번들|각질|피지|세안|복합|지성|수분/,
      text: "세안 직후와 오후의 느낌을 비교해 보세요. 볼의 당김과 이마의 번들거림처럼 부위별 변화가 서로 다를 수 있어요.",
      experience: "시간이나 부위에 따라 피부 느낌이 달라져요.",
      criterion: "세안 후와 오후의 느낌을 부위별로 비교하기",
    },
    products: {
      label: "제품을 고르는 기준", keywords: /제품|크림|화장품|선크림|클렌저|로션|추천|세럼|토너/,
      text: "평소 자주 손이 가는 제품을 떠올리고, 사용감이나 사용 시간처럼 자주 쓰게 만든 요소를 제품 선택 기준으로 삼아보세요.",
      experience: "꾸준히 사용하기 편했던 제품이 있어요.",
      criterion: "평소 꾸준히 사용할 수 있는 사용감과 제형을 우선하기",
    },
    other: {
      label: "반복되는 상황 살피기",
      text: "변화가 느껴진 날의 부위와 상황을 짧게 남겨보세요. 바로 원인을 정하기 어려울 때는 비슷한 상황에서 반복되는지를 살펴볼 수 있어요.",
      experience: "비슷한 상황에서 피부 변화가 반복된 적이 있어요.",
      criterion: "피부 변화가 생긴 부위와 상황을 기록하기",
    },
  };

  // Curated comparisons matched on pairs of clues. These do not infer a skin type.
  const discoveries = [
    {
      id: "wear-and-comfort", sampleId: "products",
      clues: [/시간.*(당|건조)|다시\s*(당|건조)|오후.*(당|건조)|지속/, /무겁|무거|답답|끈적|제형/],
      title: "보습이 남는 시간과 바를 때의 무게감은 따로 비교할 수 있어요.",
      lenses: [
        ["보습이 남는 시간", "두 제품을 같은 시간에 발랐다면 몇 시간 뒤의 당김을 비교해 보세요.", "몇 시간 뒤 피부의 편안함을 기준으로 비교하기"],
        ["바를 때의 무게감", "마무리감이 가벼운 후보를 먼저 골라 두고, 그 안에서 시간이 지난 뒤의 느낌을 비교해 보세요.", "가벼운 마무리감을 유지하면서 보습 지속성 비교하기"],
      ],
    },
    {
      id: "zones-and-time", sampleId: "traits",
      clues: [/당김|당겨|당기|건조|땅겨/, /유분|번들|피지|기름/],
      title: "당김과 번들거림은 서로 다른 부위나 시간에 나타날 수 있어요.",
      lenses: [
        ["같은 시간, 다른 부위", "같은 시각에 볼과 이마를 비교하면 한 제품을 얼굴 전체에 똑같이 쓸지 판단하기 쉬워요.", "같은 시각에 볼과 이마의 사용감을 나눠 비교하기"],
        ["같은 부위, 다른 시간", "한 부위만 정해 바른 직후와 오후를 비교하면 시간에 따라 달라지는 느낌이 드러나요.", "같은 부위의 직후와 몇 시간 뒤 사용감을 비교하기"],
      ],
    },
    {
      id: "formula-and-routine", sampleId: "fit",
      clues: [/바꿨|바꾸|새\s*제품|처음\s*써/, /따갑|따가|가렵|붉|자극|불편|트러블/],
      title: "제품을 바꾼 시점과 피부가 불편했던 시점을 나눠 살펴볼 수 있어요.",
      lenses: [
        ["바뀐 제품", "여러 제품을 함께 바꿨다면 어떤 제품을 언제 바꿨는지부터 적어보세요.", "새 제품은 한 번에 하나씩 추가해 사용 경험을 비교하기"],
        ["바뀐 사용 방식", "제품이 같아도 횟수나 함께 바른 제품이 달라졌는지 확인해 보세요.", "사용 횟수와 함께 쓴 제품을 포함해 비교하기"],
      ],
    },
    {
      id: "texture-and-ingredients", sampleId: "ingredients",
      clues: [/성분|향료|전성분/, /비슷|사용감|발림|제형|향/],
      title: "사용감이 비슷한 제품도 성분표를 보면 비교 기준이 달라져요.",
      lenses: [
        ["공통 성분", "두 후보의 전성분표에서 겹치는 성분은 표시해 두면 차이를 보기 쉬워요.", "후보 제품끼리 전성분표의 공통점과 차이 비교하기"],
        ["이전에 쓴 제품", "편하게 사용했던 제품의 전성분표를 비교의 출발점으로 삼아보세요.", "편하게 사용한 제품의 전성분표를 기준으로 비교하기"],
      ],
    },
  ];
  const startingPoint = {
    id: "comparison-start", sampleId: "other",
    title: "한 가지 조건을 고정하면 제품 사이의 차이를 비교하기 쉬워요.",
    lenses: [
      ["바른 뒤의 시간", "같은 부위에 사용했을 때 바른 직후와 몇 시간 뒤의 느낌을 비교해 보세요.", "같은 부위에서 시간에 따른 사용감 비교하기"],
      ["바르는 부위", "같은 시각에 얼굴의 서로 다른 부위를 비교해 보세요.", "같은 시각에 부위별 사용감 비교하기"],
    ],
  };

  function prepareDiscovery(isExample = false) {
    exampleDiscovery = isExample;
    const match = isExample ? null : discoveries.find(item => item.clues.every(clue => clue.test(concern.value)));
    const category = isExample ? null : selectedCategories().find(button => button.dataset.topic !== "other")?.dataset.topic;
    discovery = match ?? discoveries.find(item => item.sampleId === category) ?? startingPoint;
    discoveryLens = null;
    perspective.dataset.mode = isExample ? "preview" : "report";
    perspective.querySelector(".discovery-kicker").textContent = isExample ? "SECTION 04 · 리포트 미리보기" : "SECTION 04 · 피부 탐색 리포트";
    perspectiveTitle.textContent = isExample ? "내 피부를 이해하면 화장품을 고르는 기준이 생겨요." : discovery.title;
    let source = "선택한 관심 주제에서 출발한 탐색 관점이에요.";
    if (isExample) source = "피부 고민을 남기면 그 고민에서 살펴볼 관점과 제품 비교 기준을 찾아볼 수 있어요.";
    else if (match) source = "입력한 고민에서 찾은 단서를 바탕으로, 다음 두 방법 중 하나로 이 관점을 살펴보세요.";
    else if (discovery === startingPoint) source = "입력에서 구체적인 단서의 관계를 찾기 어려워, 직접 비교해 볼 방법을 준비했어요.";
    perspective.querySelector(".discovery-source").textContent = source;
    perspective.querySelector(".discovery-study-title").textContent = isExample ? "예시로 둘러보기" : "내 피부에 대입해 보기";
    const previewObservation = perspective.querySelector(".discovery-preview-observation");
    previewObservation.textContent = isExample ? discovery.title : "";
    previewObservation.hidden = !isExample;
    discoveryButtons.forEach((button, index) => {
      button.textContent = discovery.lenses[index][0];
      button.setAttribute("aria-pressed", "false");
    });
    perspective.querySelector(".discovery-example").textContent = "비교 방법을 하나 골라 어떻게 살펴볼지 확인해 보세요.";
    perspective.querySelector(".discovery-criterion").textContent = "비교 방법을 고르면 화장품을 살펴볼 기준이 정해져요.";
    perspective.querySelector(".discovery-result").classList.remove("has-criterion");
    discoverProducts.disabled = true;
    deeperDiscovery.hidden = true;
    startPersonalDiscovery.hidden = !isExample;
  }

  function showDiscovery() {
    perspective.hidden = false;
    productSection.setAttribute("aria-labelledby", perspectiveTitle.id);
  }

  function selectedCategories() {
    return categories.filter(button => button.getAttribute("aria-pressed") === "true");
  }

  function syncStart() {
    start.disabled = !concern.value.trim() && !selectedCategories().some(button => button.dataset.topic !== "other");
  }

  function syncPlaceholder() {
    const ids = selectedCategories().map(button => button.dataset.topic).sort();
    concern.placeholder = ids.length >= 3
      ? broadPlaceholder
      : categoryPlaceholders[ids.join("+")] ?? defaultPlaceholder;
  }

  function flip(button) {
    const pressed = button.getAttribute("aria-pressed") !== "true";
    button.setAttribute("aria-pressed", String(pressed));
    return pressed;
  }

  function show(view, heading) {
    intake.hidden = view !== intake;
    explore.hidden = view !== explore;
    processing.hidden = view !== processing;
    studio.setAttribute("aria-labelledby", heading.id);
    heading.focus({ preventScroll: true });
    const top = studio.getBoundingClientRect().top;
    if (top < -2 || top > 2) studio.scrollIntoView({ behavior: "instant" });
  }

  function setTopic(id) {
    activeTopic = id;
    const topic = topics[id];
    for (const button of topicList.children) button.setAttribute("aria-pressed", String(button.dataset.topic === id));
    find(".studio-topic h3").textContent = topic.label;
    find(".studio-topic p").textContent = topic.text;
    observation.textContent = topic.experience;
    observation.setAttribute("aria-pressed", String(experiences.has(id)));
    save.setAttribute("aria-pressed", String(criteria.has(id)));
  }

  function prepareTopics() {
    const matched = Object.keys(topics).filter(id => topics[id].keywords?.test(concern.value));
    const chosen = selectedCategories().map(button => button.dataset.topic);
    const priority = new Set([...matched, ...chosen]);
    if (!priority.size) priority.add("other");
    const order = [...new Set([...priority, ...Object.keys(topics)])];
    topicList.replaceChildren(...order.map(id => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.topic = id;
      button.textContent = topics[id].label;
      button.addEventListener("click", () => setTopic(id));
      return button;
    }));
    setTopic(order[0]);
  }

  function visit(target, behavior) {
    if (location.hash !== "#" + target.id) history.pushState(null, "", "#" + target.id);
    target.scrollIntoView({ behavior });
    target.focus({ preventScroll: true });
  }

  entry.addEventListener("click", async event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (entering) return;
    intake.hidden = false;
    explore.hidden = true;
    processing.hidden = true;
    studio.setAttribute("aria-labelledby", "studio-title");
    syncStart();
    if (reducedMotion.matches || studioEntrySeen) {
      visit(studio, "instant");
      return;
    }

    const source = entry.closest(".perspective").querySelector(".concern-frame");
    const sourceLayers = [source, ...source.querySelectorAll(".concern-frame-layer")];
    const sourceContent = [...source.querySelectorAll(".concern-details, .concern-process")];
    entering = true;
    const shell = document.createElement("div");
    shell.className = "studio-expansion";
    shell.setAttribute("aria-hidden", "true");
    const curtain = document.createElement("div");
    curtain.className = "studio-expansion-curtain";
    curtain.style.backgroundColor = getComputedStyle(studio).backgroundColor;
    shell.append(curtain);
    document.body.append(shell);
    studio.inert = true;
    studio.classList.add("studio-content-pending");
    const fromScroll = window.scrollY;
    const toScroll = fromScroll + studio.getBoundingClientRect().top;
    const viewport = document.documentElement;
    const easing = "cubic-bezier(.3, .68, .32, 1)";
    const sourceAnimations = [];
    let frame;
    try {
      sourceLayers.forEach((layer, index) => {
        const rect = layer.getBoundingClientRect();
        const appearance = getComputedStyle(layer);
        const clone = document.createElement("div");
        clone.className = "studio-expansion-frame";
        Object.assign(clone.style, {
          border: appearance.border,
          borderRadius: appearance.borderRadius,
          boxShadow: appearance.boxShadow,
          background: appearance.background,
        });
        shell.append(clone);
        const scale = Math.max(viewport.clientWidth / rect.width, viewport.clientHeight / rect.height) * (1.38 - index * .08);
        const width = rect.width * scale;
        const height = rect.height * scale;
        clone.animate([
          { left: rect.left + "px", top: rect.top + "px", width: rect.width + "px", height: rect.height + "px", opacity: 0 },
          { opacity: 1, offset: .19 },
          { opacity: .92, offset: .7 },
          { left: (viewport.clientWidth - width) / 2 + "px", top: (viewport.clientHeight - height) / 2 + "px", width: width + "px", height: height + "px", opacity: 0 },
        ], { duration: 960, delay: 150 + index * 64, easing, fill: "both" });
      });
      for (const node of sourceContent) {
        sourceAnimations.push(node.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, easing, fill: "forwards" }));
      }
      sourceAnimations.push(source.animate([{ opacity: 1 }, { opacity: 0 }], { delay: 160, duration: 205, fill: "forwards" }));
      const duration = 1300;
      const expansion = curtain.animate([
        { opacity: 0 },
        { opacity: 0, offset: .66 },
        { opacity: 1, offset: .81 },
        { opacity: 1, offset: .86 },
        { opacity: 0 },
      ], { duration, fill: "both" });
      const followExpansion = () => {
        const time = Math.min(1, Number(expansion.currentTime ?? 0) / duration);
        const travel = Math.min(1, Math.max(0, (time - .59) / .22));
        const eased = travel * travel * (3 - 2 * travel);
        window.scrollTo({ top: fromScroll + (toScroll - fromScroll) * eased, behavior: "instant" });
        if (time < 1) frame = requestAnimationFrame(followExpansion);
      };
      frame = requestAnimationFrame(followExpansion);
      await expansion.finished;
      cancelAnimationFrame(frame);
      studio.scrollIntoView({ behavior: "instant" });
      const [titleFirst, titleSecond] = find("#studio-title").querySelectorAll("span");
      const reveals = [
        [find(".studio-kicker"), 50, 28],
        [titleFirst, 280, 28],
        [titleSecond, 505, 28],
        [find(".studio-category-hint"), 785, 20],
        ...categories.map((button, index) => [button, 1015 + index * 55]),
        [concern, 1350],
        [find(".studio-actions"), 1600],
      ].map(([node, delay, distance]) => node.animate([
        distance
          ? { opacity: 0, transform: `translateX(-${distance}px)` }
          : { opacity: 0 },
        distance
          ? { opacity: 1, transform: "translateX(0)" }
          : { opacity: 1 },
      ], { delay, duration: distance ? 580 : 540, easing, fill: "backwards" }));
      studio.classList.remove("studio-content-pending");
      shell.remove();
      await Promise.allSettled(reveals.map(animation => animation.finished));
      studioEntrySeen = true;
    } finally {
      cancelAnimationFrame(frame);
      shell.remove();
      for (const animation of sourceAnimations) animation.cancel();
      studio.classList.remove("studio-content-pending");
      studio.inert = false;
      entering = false;
      visit(studio, "instant");
    }
  });

  studio.addEventListener("pointermove", event => {
    if (event.pointerType !== "mouse" || intake.hidden) return;
    const bounds = lens.getBoundingClientRect();
    const distance = Math.hypot(
      event.clientX - (bounds.left + bounds.width / 2),
      event.clientY - (bounds.top + bounds.height / 2),
    );
    lens.classList.toggle("is-near", distance <= bounds.width / 2 + 30);
    let closest;
    let nearestDistance = 18;
    for (const button of categories) {
      const rect = button.getBoundingClientRect();
      const dx = Math.max(rect.left - event.clientX, event.clientX - rect.right, 0);
      const dy = Math.max(rect.top - event.clientY, event.clientY - rect.bottom, 0);
      const distanceToButton = Math.hypot(dx, dy);
      if (distanceToButton < nearestDistance) {
        nearestDistance = distanceToButton;
        closest = button;
      }
    }
    setNearCategory(closest);
  }, { capture: true, passive: true });
  function setNearCategory(button) {
    if (nearCategory === button) return;
    nearCategory?.classList.remove("is-near");
    nearCategory = button;
    nearCategory?.classList.add("is-near");
  }

  function clearProximity() {
    lens.classList.remove("is-near");
    setNearCategory();
  }

  studio.addEventListener("pointerleave", clearProximity);
  window.addEventListener("blur", clearProximity);

  for (const button of categories) {
    button.insertAdjacentHTML("beforeend", '<svg class="studio-category-trace" aria-hidden="true" focusable="false" viewBox="0 0 106 44" preserveAspectRatio="none"><rect x="1" y="1" width="104" height="42" rx="6" pathLength="100" /></svg>');
    button.addEventListener("click", () => {
      flip(button);
      syncPlaceholder();
      syncStart();
    });
  }
  concern.addEventListener("input", syncStart);
  concern.addEventListener("compositionstart", () => { composing = true; });
  concern.addEventListener("compositionend", () => {
    composing = false;
    syncStart();
  });
  intake.addEventListener("submit", async event => {
    event.preventDefault();
    if (composing || start.disabled || starting) return;
    starting = true;
    clearProximity();
    try {
      perspective.hidden = true;
      productSection.querySelector(".gallery-results").hidden = true;
      productSection.setAttribute("aria-labelledby", "promise-title");
      prepareTopics();
      prepareDiscovery();
      find(".studio-criteria-layers").replaceChildren();
      if (!reducedMotion.matches) {
        start.classList.add("is-focusing");
        const settle = intake.animate([
          { opacity: 1, transform: "translateY(0)", offset: .35 },
          { opacity: 0, transform: "translateY(-8px)" },
        ], { duration: 420, easing: "ease-in-out" });
        await settle.finished;
      }

      processingTitle.textContent = "입력한 피부 고민을 살펴보고 있어요.";
      if (!concern.value.trim()) processingTitle.textContent = "선택한 관심 주제를 살펴보고 있어요.";
      processing.classList.add("studio-review");
      show(processing, processingTitle);
      const optics = processing.querySelector(".studio-optics");
      const animations = optics.getAnimations({ subtree: true });
      const scan = optics.querySelector("b").getAnimations()[0];
      if (scan) {
        await Promise.allSettled([scan.finished]);
        processingTitle.textContent = "제품을 비교할 관점을 정리하고 있어요.";
      }
      await Promise.allSettled(animations.map(animation => animation.finished));

      showDiscovery();
      visit(productSection, reducedMotion.matches ? "instant" : "smooth");
      perspectiveTitle.focus({ preventScroll: true });
    } finally {
      start.classList.remove("is-focusing");
      processing.classList.remove("studio-review");
      processing.hidden = true;
      intake.hidden = false;
      studio.setAttribute("aria-labelledby", "studio-title");
      starting = false;
    }
  });
  discoveryButtons.forEach((button, index) => button.addEventListener("click", () => {
    discoveryLens = index;
    discoveryButtons.forEach((lens, position) => lens.setAttribute("aria-pressed", String(index === position)));
    const [, example, criterion] = discovery.lenses[index];
    perspective.querySelector(".discovery-example").textContent = example;
    perspective.querySelector(".discovery-criterion").textContent = criterion;
    perspective.querySelector(".discovery-result").classList.add("has-criterion");
    discoverProducts.disabled = false;
    deeperDiscovery.hidden = exampleDiscovery;
  }));
  discoverProducts.addEventListener("click", () => {
    if (discoveryLens === null) return;
    const [lens, , label] = discovery.lenses[discoveryLens];
    const selection = { id: discovery.id, sampleId: discovery.sampleId, label };
    const discoveredPerspective = { id: discovery.id, title: discovery.title, lens, criterion: label };
    presentResults(buildResults([selection], discoveredPerspective, exampleDiscovery));
    productSection.querySelector("#promise-title").focus({ preventScroll: true });
  });
  deeperDiscovery.addEventListener("click", () => {
    if (starting || discoveryLens === null) return;
    visit(studio, reducedMotion.matches ? "instant" : "smooth");
    show(explore, find("#studio-explore-title"));
  });
  find(".studio-back").addEventListener("click", () => show(intake, find("#studio-title")));
  observation.addEventListener("click", () => {
    if (flip(observation)) experiences.add(activeTopic);
    else experiences.delete(activeTopic);
  });
  save.addEventListener("click", () => {
    if (flip(save)) criteria.add(activeTopic);
    else criteria.delete(activeTopic);
  });
  function buildResults(selected, discoveredPerspective = null, isExample = false) {
    return {
      version: 4,
      status: isExample ? "comparison-example" : "criteria-summary",
      interestCategories: isExample ? [] : selectedCategories().map(button => ({ id: button.dataset.topic, label: button.textContent })),
      concern: isExample ? "" : concern.value.trim(),
      confirmedExperiences: isExample ? [] : [...experiences].map(id => ({ id, label: topics[id].experience })),
      discoveredPerspective,
      productSelectionCriteria: {
        mode: selected.length ? "criterion-guided" : "general-browsing",
        selected,
      },
    };
  }

  function presentResults(result) {
    window.truvieSkinAnalysis = result;
    perspective.hidden = true;
    productSection.setAttribute("aria-labelledby", "promise-title");
    productSection.dispatchEvent(new CustomEvent("truvie:criteria-ready", { detail: result }));
    visit(productSection, reducedMotion.matches ? "instant" : "smooth");
  }

  find(".studio-finish").addEventListener("click", async () => {
    if (finishing) return;
    finishing = true;
    const selected = [...criteria].map(id => ({ id, label: topics[id].criterion }));
    const result = buildResults(selected);
    if (!reducedMotion.matches) {
      const exit = explore.animate([{ opacity: 1 }, { opacity: 0, transform: "translateY(-6px)" }], 180);
      await exit.finished;
    }
    const fragments = selected.length ? selected.map(item => item.label) : result.interestCategories.map(item => item.label);
    find(".studio-criteria-layers").replaceChildren(...fragments.map(label => {
      const fragment = document.createElement("span");
      fragment.textContent = label;
      return fragment;
    }));
    processingTitle.textContent = "탐색 기준을 정리하고 있어요.";
    show(processing, processingTitle);
    if (!reducedMotion.matches) await new Promise(resolve => setTimeout(resolve, 900));
    processing.hidden = true;
    explore.hidden = false;
    studio.setAttribute("aria-labelledby", "studio-explore-title");
    presentResults(result);
    finishing = false;
  });
  prepareDiscovery(true);
  showDiscovery();
  syncPlaceholder();
  syncStart();
})();
