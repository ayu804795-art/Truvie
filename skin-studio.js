(() => {
  const studio = document.querySelector(".skin-studio");
  const find = selector => studio.querySelector(selector);
  const entry = document.querySelector(".concern-next");
  const intake = find(".studio-intake");
  const concern = find(".studio-concern");
  const concernGuide = find("#studio-concern-guide");
  const concernMeasure = concern.cloneNode();
  concernMeasure.removeAttribute("aria-describedby");
  concernMeasure.removeAttribute("id");
  concernMeasure.removeAttribute("placeholder");
  concernMeasure.classList.add("studio-concern-measure");
  concernMeasure.setAttribute("aria-hidden", "true");
  concernMeasure.tabIndex = -1;
  concern.after(concernMeasure);
  const start = find(".studio-focus");
  const processing = find(".studio-processing");
  const processingTitle = find("#studio-processing-title");
  const productSection = document.querySelector("#section-05");
  const galleryIntro = productSection.querySelector(".gallery-intro");
  const recommendationHeading = productSection.querySelector("#promise-title");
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
  let composing = false;
  let entering = false;
  let starting = false;
  const reviewHold = 1800;
  const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
  let discovery;
  let evidence = [];
  let recommendationHeld = false;
  let nearCategory;

  // Curated comparisons matched on pairs of clues. These do not infer a skin type.
  const discoveries = [
    {
      id: "makeup-removal", sampleId: "products", specific: true,
      clues: [/메이크업|화장|파운데이션|쿠션|마스카라|워터프루프|선크림/, /지우|지워|제거|리무버|클렌징\s*(?:밤|오일)/],
      prompt: "잘 지워지는 느낌과 헹군 뒤의 느낌은 같을까요?",
      title: "메이크업 제거와 헹군 뒤의 사용감을 나눠 보세요.",
      concepts: ["메이크업 제거", "↔", "헹군 뒤의 느낌"],
      clue: "입력에서 메이크업이나 선크림을 지우는 상황이 확인됐어요.",
      explanation: "밤과 오일의 제형 차이를 비교하면서 녹여 펴 바를 때와 물로 헹굴 때 중 어느 단계가 더 불편한지 살펴보세요.",
      criterion: "메이크업 제거용 제형과 헹군 뒤의 사용감.",
    },
    {
      id: "cleansing-comfort", sampleId: "traits", specific: true,
      clues: [/세안|세수|클렌저|클렌징\s*(?:폼|젤)|폼\s*클렌징|헹구|헹군/, /당기|당겨|당김|건조|뻣뻣|뽀득|불편/],
      exclude: /(?:이마|코|티존|T존).*?(?:번들|유분|피지)/,
      prompt: "헹군 직후와 잠시 지난 뒤의 느낌은 같을까요?",
      title: "씻기는 느낌과 세안 뒤 편안함을 나눠 보세요.",
      concepts: ["세안 중 제형", "↔", "헹군 뒤의 느낌"],
      clue: "세안 과정이나 헹군 뒤 느낀 불편에 관한 단서가 있어요.",
      explanation: "젤과 폼의 차이를 볼 때 거품이나 발림 외에, 헹군 직후와 시간이 조금 지난 뒤의 당김을 따로 비교해 보세요.",
      criterion: "세안 제형과 헹군 뒤의 편안함을 함께 비교하기.",
    },
    {
      id: "sunscreen-finish", sampleId: "products", specific: true,
      clues: [/선크림|선케어|선스크린|자외선\s*차단제|선블록|썬크림/, /번들|끈적|밀리|밀려|밀림|무거|무겁|백탁|겹쳐|메이크업|화장|마무리/],
      prompt: "선크림만 바를 때와 그 위에 화장할 때 느낌이 같을까요?",
      title: "선크림의 단독 사용감과 겹쳐 바를 때를 나눠 보세요.",
      concepts: ["선크림 단독", "↔", "베이스를 겹친 뒤"],
      clue: "입력에서 자외선 차단제와 사용감에 관한 단서가 확인됐어요.",
      explanation: "제품마다 표시된 차단 정보와 제형을 확인하고, 평소 사용하는 베이스를 겹쳤을 때의 표현을 따로 비교해 보세요.",
      criterion: "차단 표시를 확인하고 제형과 겹쳐 바른 뒤의 마무리감을 비교하기.",
    },
    {
      id: "base-finish", sampleId: "products", specific: true,
      clues: [/쿠션|파운데이션|베이스\s*메이크업|파우더/, /번들|유분|피지|들뜨|들떠|각질|건조|당김|당겨|마무리|광택|매트/],
      prompt: "얼굴 전체에 같은 마무리가 필요할까요?",
      title: "베이스 마무리감은 신경 쓰이는 부위부터 비교해 보세요.",
      concepts: ["보이는 마무리", "↔", "부위별 표현"],
      clue: "입력에서 베이스 메이크업과 피부에 남는 표현을 함께 언급했어요.",
      explanation: "매트와 광채 마무리를 볼 때 얼굴 전체의 인상과, 볼이나 이마에서 실제로 신경 쓰이는 표현을 따로 비교해 보세요.",
      criterion: "부위별로 편하게 느껴지는 베이스 마무리감.",
    },
    {
      id: "wear-and-comfort", sampleId: "products",
      clues: [/시간.*(당|건조)|다시\s*(당|건조)|오후.*(당|건조)|지속/, /무겁|무거|답답|끈적|제형/],
      prompt: "보습이 오래가려면 무거운 크림을 써야 할까요?",
      title: "사용감과 보습 지속성은 별개의 기준이에요.",
      concepts: ["가벼운 사용감", "+", "보습 지속성"],
      clue: "바를 때와 시간이 흐른 뒤의 느낌에 서로 다른 단서가 있어요.",
      explanation: "가볍게 마무리되는 제형 안에서도, 몇 시간 뒤의 편안함을 따로 비교해 볼 수 있어요.",
      criterion: "가벼운 사용감, 지속되는 보습.",
    },
    {
      id: "zones-and-time", sampleId: "traits",
      clues: [/당김|당겨|당기|건조|땅겨/, /유분|번들|피지|기름/],
      prompt: "얼굴 전체에 같은 사용감을 기대해야 할까요?",
      title: "피부의 느낌은 부위와 시간을 나눠 볼 수 있어요.",
      concepts: ["느껴지는 부위", "×", "느껴지는 시간"],
      clue: "당김과 번들거림을 같은 기준 하나로 설명하기 어려울 수 있어요.",
      explanation: "같은 시간에 부위별 느낌을 먼저 비교하고, 같은 부위가 시간이 지나며 어떻게 달라지는지 살펴보세요.",
      criterion: "부위와 시간에 맞는 사용감.",
    },
    {
      id: "layers-and-application", sampleId: "fit", requiresObservation: true,
      clues: [/밀리|밀려|밀림|뭉치|뭉쳐|때처럼/, /겹쳐|덧바|위에|선크림|화장|메이크업|파운데이션/],
      prompt: "제품 하나를 바를 때와 겹쳐 바를 때도 같은가요?",
      title: "단독으로 쓸 때의 사용감과 겹쳐 바를 때의 사용감을 나눠 보세요.",
      concepts: ["단독 사용", "↔", "겹쳐 바르는 순서"],
      clue: "밀림이 느껴졌다면 제품 하나를 쓸 때도 같은지 비교할 수 있어요.",
      explanation: "같은 제품을 단독으로 쓸 때와 평소 순서로 겹쳐 바를 때를 비교해 보세요. 지금 제품과 함께 사용한 조건에서의 마무리감이 선택 기준이 될 수 있어요.",
      criterion: "평소 사용하는 제품과 겹쳐 발랐을 때의 마무리감.",
    },
    {
      id: "formula-and-routine", sampleId: "fit",
      requiresObservation: true,
      clues: [/바꿨|바꾸|새\s*제품|처음\s*써/, /따갑|따가|가렵|붉|자극|불편|트러블/],
      prompt: "제품을 바꿀 때, 사용 방식도 함께 달라졌을까요?",
      title: "바뀐 제품과 바뀐 사용 방식을 나눠 보세요.",
      concepts: ["제품 변경", "·", "사용 조건"],
      clue: "제품을 바꾼 시점과 불편함을 느낀 시점을 구분해 볼 수 있어요.",
      explanation: "무엇을 바꿨는지와 함께, 얼마나 자주 썼는지 또는 다른 제품과 함께 썼는지도 살펴보세요.",
      criterion: "제품과 사용 조건을 나눠 비교하기.",
    },
    {
      id: "texture-and-ingredients", sampleId: "ingredients",
      clues: [/성분|향료|전성분/, /비슷|사용감|발림|제형|향이|향은/],
      prompt: "사용감이 비슷하면 성분 구성도 비슷할까요?",
      title: "비슷한 사용감에서도 성분의 차이를 찾을 수 있어요.",
      concepts: ["바를 때의 느낌", "≠", "전성분 구성"],
      clue: "사용감과 성분표를 서로 다른 비교 기준으로 살펴볼 수 있어요.",
      explanation: "사용감이 비슷한 후보를 나란히 두고 전성분표의 공통점과 차이를 확인해 보세요.",
      criterion: "사용감과 전성분을 각각 비교하기.",
    },
    {
      id: "dryness-and-wear", sampleId: "traits",
      clues: [/당김|당겨|당기|건조|땅겨|푸석/],
      prompt: "보습제를 바른 직후의 느낌만으로 충분할까요?",
      title: "바른 직후와 시간이 지난 뒤를 나눠 보세요.",
      concepts: ["바른 직후", "→", "몇 시간 뒤"],
      clue: "당김이 신경 쓰일 때는 처음 느끼는 촉촉함과 시간이 지난 뒤의 느낌을 함께 살펴볼 수 있어요.",
      explanation: "바른 직후의 발림성과 시간이 지난 뒤의 편안함을 비교하면 원하는 제형을 더 분명하게 고를 수 있어요.",
      criterion: "몇 시간 뒤에도 편안한 사용감.",
    },
    {
      id: "shine-and-finish", sampleId: "products",
      clues: [/유분|번들|피지|기름|끈적/],
      prompt: "바른 직후와 시간이 지난 뒤, 언제 더 번들거리나요?",
      title: "처음의 마무리감과 나중의 느낌을 나눠 보세요.",
      concepts: ["초기 마무리감", "→", "시간에 따른 변화"],
      clue: "제품을 바른 직후의 느낌과 시간이 지나며 느끼는 번들거림은 따로 살펴볼 수 있어요.",
      explanation: "사용량을 비슷하게 맞춘 뒤, 가벼운 제형이 바를 때와 시간이 지난 뒤 어떻게 느껴지는지 비교해 보세요.",
      criterion: "시간이 지난 뒤에도 부담이 적은 사용감.",
    },
  ];
  function prepareDiscovery() {
    const input = concern.value.trim().replace(/\s+/g, " ");
    const observed = input.replace(/(?:당기|땅기|건조하|번들거리|끈적이)지\s*(?:않|없)[\p{L}]*/gu, "")
      .replace(/(?:당김|건조함|번들거림|유분|끈적임)(?:이|은|도)?\s*(?:없|아니)[\p{L}]*/gu, "");
    const interests = new Set(selectedCategories().map(button => button.dataset.topic));
    const relevance = item => item.clues.length * 2 + Number(interests.has(item.sampleId)) + Number(Boolean(item.specific)) * 2;
    discovery = discoveries.filter(item => !item.exclude?.test(observed) && item.clues.every(clue => clue.test(observed)))
      .sort((left, right) => relevance(right) - relevance(left))[0];
    const signals = [
      ["상황", /세안\s*(?:직)?후|샤워\s*후|마스크|운동\s*후|아침|오후|저녁|밤|시간이?\s*지나|몇\s*시간|바른\s*직후|다시|겨울|여름/g],
      ["부위", /이마|콧등|코\s*주변|볼|턱|티존|T존/g],
      ["사용한 제형", /보습제|수분크림|크림|로션|앰플|세럼|에센스|선크림|젤|오일/g],
      ["사용감", /당김|당겨|당기|건조|푸석|번들|기름|유분|끈적|무거|무겁|흡수|밀림|따갑|따가/g],
    ];
    evidence = signals.flatMap(([label, pattern]) => {
      const matches = [...new Set(observed.match(pattern) ?? [])];
      return matches.length ? [label + " · " + matches.slice(0, 3).join(", ")] : [];
    });
    recommendationHeld = /알레르기|두드러기|심하게\s*붓/.test(input);
  }

  function resetAnalysis() {
    if (!productSection.dataset.analysisState) return;
    delete productSection.dataset.analysisState;
    delete window.truvieSkinAnalysis;
    discovery = undefined;
    evidence = [];
    productSection.dispatchEvent(new Event("truvie:discovery-reset"));
  }

  function selectedCategories() {
    return categories.filter(button => button.getAttribute("aria-pressed") === "true");
  }

  function clearConcernGuide() {
    if (!concern.value.trim()) return;
    concernGuide.hidden = true;
    concern.removeAttribute("aria-invalid");
  }

  function syncPlaceholder() {
    const ids = selectedCategories().map(button => button.dataset.topic).sort();
    concern.placeholder = ids.length >= 3
      ? broadPlaceholder
      : categoryPlaceholders[ids.join("+")] ?? defaultPlaceholder;
    sizeConcern();
  }

  function sizeConcern() {
    if (!concern.clientWidth) return;
    concernMeasure.value = concern.value || concern.placeholder;
    const bounds = getComputedStyle(concern);
    const borders = parseFloat(bounds.borderTopWidth) + parseFloat(bounds.borderBottomWidth);
    concern.style.height = `${concernMeasure.scrollHeight + borders}px`;
  }

  function flip(button) {
    const pressed = button.getAttribute("aria-pressed") !== "true";
    button.setAttribute("aria-pressed", String(pressed));
    return pressed;
  }

  function show(view, heading) {
    intake.hidden = view !== intake;
    processing.hidden = view !== processing;
    studio.setAttribute("aria-labelledby", heading.id);
    heading.focus({ preventScroll: true });
  }

  async function arriveAtRecommendations() {
    const bounds = studio.getBoundingClientRect();
    if (bounds.top >= innerHeight || bounds.bottom <= 0) return;
    productSection.classList.remove("is-curating-entry");
    const heading = document.getElementById(productSection.getAttribute("aria-labelledby"));
    await window.truvieVisitSection(productSection, { focus: heading ?? productSection });
  }

  const deskEase = "cubic-bezier(.3, .68, .32, 1)";
  let deskAnimation;
  let deskFrame;

  function paintDeskEntry(progress) {
    studio.dispatchEvent(new CustomEvent("truvie:desk-approach", { detail: progress }));
  }

  function clearDeskEntry() {
    studio.classList.remove("studio-content-pending", "is-desk-arriving", "is-desk-preview");
    studio.dispatchEvent(new CustomEvent("truvie:desk-approach", { detail: null }));
  }

  function revealIntake() {
    return [
      [find("#studio-title"), 800, 20],
      [find(".studio-desk-note"), 1390, 0],
      [find(".studio-actions"), 1640, 0],
    ].map(([node, delay, distance], index) => node.animate([
      { opacity: 0, translate: `-${distance}px 0` },
      { opacity: 1, translate: "0 0" },
    ], { delay, duration: index === 0 ? 900 : 700, easing: deskEase, fill: "backwards" }));
  }

  function previewDesk() {
    if (!entering && !deskAnimation && !intake.hidden && !reducedMotion.matches && !intake.contains(document.activeElement)) {
      studio.classList.add("is-desk-preview");
    }
  }

  studio.addEventListener("truvie:section-enter", () => {
    if (entering || intake.hidden || reducedMotion.matches || intake.contains(document.activeElement)) {
      studio.classList.remove("is-desk-preview");
      return;
    }
    studio.classList.add("studio-content-pending", "is-desk-arriving");
    studio.classList.remove("is-desk-preview");
    paintDeskEntry(0);
    const duration = 1550;
    const started = performance.now();
    deskAnimation = [];
    function advance(now) {
      const progress = Math.min(1, (now - started) / duration);
      paintDeskEntry(progress);
      if (progress < 1) deskFrame = requestAnimationFrame(advance);
      else {
        const effects = revealIntake();
        deskAnimation = effects;
        studio.classList.remove("studio-content-pending");
        Promise.allSettled(effects.map(effect => effect.finished)).then(() => {
          if (deskAnimation !== effects) return;
          deskAnimation = undefined;
          clearDeskEntry();
        });
      }
    }
    deskFrame = requestAnimationFrame(advance);
  });

  function abortPassiveDesk() {
    if (!deskAnimation) return;
    deskAnimation.forEach(effect => effect.cancel());
    deskAnimation = undefined;
    cancelAnimationFrame(deskFrame);
    clearDeskEntry();
  }

  studio.addEventListener("truvie:section-leave", () => {
    abortPassiveDesk();
    previewDesk();
  });
  studio.addEventListener("focusin", event => {
    if (intake.contains(event.target)) {
      abortPassiveDesk();
      studio.classList.remove("is-desk-preview");
    }
  });
  reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches) {
      abortPassiveDesk();
      studio.classList.remove("is-desk-preview");
    }
  });
  previewDesk();

  entry.addEventListener("click", async event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (entering) return;
    intake.hidden = false;
    processing.hidden = true;
    studio.setAttribute("aria-labelledby", "studio-title");
    if (reducedMotion.matches) {
      window.truvieVisitSection(studio, { animate: false });
      return;
    }

    const source = entry.closest(".perspective").querySelector(".concern-frame");
    const sourceLayers = [source, ...source.querySelectorAll(".concern-frame-layer")];
    const sourceContent = [...source.querySelectorAll(".concern-details, .concern-process")];
    abortPassiveDesk();
    entering = true;
    studio.classList.remove("is-desk-preview");
    const shell = document.createElement("div");
    shell.className = "studio-expansion";
    shell.setAttribute("aria-hidden", "true");
    const curtain = document.createElement("div");
    curtain.className = "studio-expansion-curtain";
    curtain.style.backgroundColor = getComputedStyle(studio).backgroundColor;
    shell.append(curtain);
    document.body.append(shell);
    studio.classList.add("studio-content-pending", "is-desk-arriving");
    paintDeskEntry(0);
    let switched = false;
    const viewport = document.documentElement;
    const easing = "cubic-bezier(.3, .68, .32, 1)";
    const sourceAnimations = [];
    let frame;
    const controls = new AbortController();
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
        const scale = Math.max(viewport.clientWidth / rect.width, viewport.clientHeight / rect.height) * (1.48 - index * .08);
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        const aimX = viewport.clientWidth / 2 - centerX;
        const aimY = viewport.clientHeight * .46 - centerY;
        Object.assign(clone.style, {
          left: rect.left + "px", top: rect.top + "px", width: rect.width + "px", height: rect.height + "px",
        });
        clone.animate([
          { transform: "translate(0, 0) scale(1)", opacity: 0 },
          { transform: `translate(${aimX * .42}px, ${aimY * .42}px) scale(1.12)`, opacity: 1, offset: .23 },
          { transform: `translate(${aimX}px, ${aimY}px) scale(${scale})`, opacity: 0 },
        ], { duration: 1100, delay: 95 + index * 85, easing: "cubic-bezier(.45, .03, .34, 1)", fill: "both" });
      });
      for (const node of sourceContent) {
        sourceAnimations.push(node.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, easing, fill: "forwards" }));
      }
      sourceAnimations.push(source.animate([{ opacity: 1 }, { opacity: 0 }], { delay: 160, duration: 205, fill: "forwards" }));
      const duration = 1750;
      const expansion = curtain.animate([
        { opacity: 0 },
        { opacity: 0, offset: .29 },
        { opacity: 1, offset: .44 },
        { opacity: 1, offset: .48 },
        { opacity: 0, offset: .77 },
        { opacity: 0 },
      ], { duration, fill: "both" });
      const interrupt = () => expansion.cancel();
      for (const type of ["wheel", "touchmove", "pointerdown", "popstate"]) {
        window.addEventListener(type, interrupt, { passive: true, signal: controls.signal });
      }
      window.addEventListener("keydown", event => {
        if ([" ", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"].includes(event.key)) interrupt();
      }, { signal: controls.signal });
      const followExpansion = () => {
        const time = Math.min(1, Number(expansion.currentTime ?? 0) / duration);
        if (time >= .45 && !switched) {
          switched = true;
          window.truvieVisitSection(studio, { animate: false });
        }
        if (switched) paintDeskEntry(Math.min(1, (time - .45) / .55));
        if (time < 1) frame = requestAnimationFrame(followExpansion);
      };
      frame = requestAnimationFrame(followExpansion);
      const completed = await expansion.finished.then(() => true, () => false);
      if (!completed) return;
      cancelAnimationFrame(frame);
      if (!switched) window.truvieVisitSection(studio, { animate: false });
      paintDeskEntry(1);
      studio.inert = false;
      const reveals = revealIntake();
      studio.classList.remove("studio-content-pending");
      shell.remove();
      await Promise.allSettled(reveals.map(animation => animation.finished));
    } finally {
      controls.abort();
      cancelAnimationFrame(frame);
      shell.remove();
      for (const animation of sourceAnimations) animation.cancel();
      clearDeskEntry();
      studio.inert = false;
      entering = false;
    }
  });

  studio.addEventListener("pointermove", event => {
    if (event.pointerType !== "mouse" || intake.hidden) return;
    const bounds = start.getBoundingClientRect();
    const x = Math.max(bounds.left - event.clientX, event.clientX - bounds.right, 0);
    const y = Math.max(bounds.top - event.clientY, event.clientY - bounds.bottom, 0);
    start.classList.toggle("is-near", Math.hypot(x, y) <= 30);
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
    start.classList.remove("is-near");
    setNearCategory();
  }

  studio.addEventListener("pointerleave", clearProximity);
  window.addEventListener("blur", clearProximity);

  for (const button of categories) {
    button.insertAdjacentHTML("beforeend", '<svg class="studio-category-trace" aria-hidden="true" focusable="false" viewBox="0 0 106 44" preserveAspectRatio="none"><rect x="1" y="1" width="104" height="42" pathLength="100" /></svg>');
    button.addEventListener("click", () => {
      flip(button);
      resetAnalysis();
      syncPlaceholder();
    });
  }
  concern.addEventListener("input", clearConcernGuide);
  concern.addEventListener("input", resetAnalysis);
  concern.addEventListener("input", sizeConcern);
  let concernWidth = 0;
  new ResizeObserver(([entry]) => {
    if (entry.contentRect.width === concernWidth) return;
    concernWidth = entry.contentRect.width;
    sizeConcern();
  }).observe(concern);
  concern.addEventListener("compositionstart", () => { composing = true; });
  concern.addEventListener("compositionend", () => {
    composing = false;
    clearConcernGuide();
  });
  intake.addEventListener("submit", async event => {
    event.preventDefault();
    if (composing || starting) return;
    if (!concern.value.trim()) {
      concernGuide.hidden = false;
      concern.setAttribute("aria-invalid", "true");
      concern.focus({ preventScroll: true });
      return;
    }
    starting = true;
    clearProximity();
    resetAnalysis();
    productSection.dataset.analysisState = "processing";
    studio.classList.add("is-reviewing");
    try {
      find(".studio-criteria-layers").replaceChildren();
      start.classList.add("is-focusing");

      processingTitle.textContent = concern.value.trim()
        ? "입력한 피부 고민을 살펴보고 있어요."
        : "선택한 관심 주제를 살펴보고 있어요.";
      processing.classList.add("studio-review");
      show(processing, processingTitle);

      const readConcern = reducedMotion.matches
        ? Promise.resolve()
        : Promise.allSettled([processingTitle.animate([{ opacity: 0 }, { opacity: 1 }],
          { duration: 600, easing: "ease-out" }).finished, pause(600 + reviewHold)]);
      prepareDiscovery();
      await readConcern;
      if (productSection.dataset.analysisState !== "processing") return;
      const analysis = discoveryCriteria();
      let products = [];

      if (discovery && !recommendationHeld && !discovery.requiresObservation) {
        let selection;
        const detail = { criteria: analysis, respondWith(work) { selection = work; } };
        if (!reducedMotion.matches) {
          const fadeOut = processingTitle.animate([{ opacity: 1 }, { opacity: 0 }],
            { duration: 250, easing: "ease-in", fill: "forwards" });
          await fadeOut.finished;
          processingTitle.textContent = "나에게 맞는 화장품을 찾고 있어요.";
          fadeOut.cancel();
        }
        productSection.dispatchEvent(new CustomEvent("truvie:prepare-products", { detail }));
        const readProducts = reducedMotion.matches
          ? Promise.resolve()
          : Promise.allSettled([processingTitle.animate([{ opacity: 0 }, { opacity: 1 }],
            { duration: 250, easing: "ease-out" }).finished, pause(250 + reviewHold)]);
        [products] = await Promise.all([selection, readProducts]);
      }

      if (productSection.dataset.analysisState !== "processing") return;
      window.truvieSkinAnalysis = analysis;
      const message = recommendationHeld
        ? "입력한 알레르기나 피부 반응을 고려해 화장품 추천을 보류했어요."
        : !discovery ? "어떤 제품을 사용했는지, 언제 어떤 느낌이 들었는지 알려주면 비교 기준을 찾을 수 있어요."
        : discovery.requiresObservation ? discovery.explanation
        : products === null ? "추천 제품을 불러오지 못했어요. 작성한 내용은 그대로 있어요."
        : "이 기준에 맞는 추천 제품을 찾지 못했어요.";
      await showRecommendations(analysis, products, message);
    } catch {
      await showRecommendations(discoveryCriteria(), [], "피부 고민을 살펴보는 중 문제가 생겼어요. 작성한 내용은 그대로 있어요.");
    } finally {
      start.classList.remove("is-focusing");
      studio.classList.remove("is-reviewing");
      processing.classList.remove("studio-review");
      processing.hidden = true;
      intake.hidden = false;
      studio.setAttribute("aria-labelledby", "studio-title");
      starting = false;
    }
  });
  function discoveryCriteria() {
    const selected = discovery ? [{ id: discovery.id, sampleId: discovery.sampleId, label: discovery.criterion }] : [];
    return {
      version: 4,
      status: "criteria-summary",
      interestCategories: selectedCategories().map(button => ({ id: button.dataset.topic, label: button.textContent })),
      concern: concern.value.trim(),
      confirmedExperiences: [],
      discoveredPerspective: discovery ? {
        id: discovery.id, title: discovery.title, lens: discovery.concepts.join(" "),
        criterion: discovery.criterion, evidence,
      } : null,
      productSelectionCriteria: { mode: selected.length ? "criterion-guided" : "general-browsing", selected },
    };
  }

  async function showRecommendations(analysis, products, message) {
    const effects = !reducedMotion.matches;
    if (effects) productSection.classList.add("is-curating-entry");
    productSection.dispatchEvent(new CustomEvent("truvie:show-recommendations", {
      detail: { analysis, products, message },
    }));
    try {
      await arriveAtRecommendations();
    } finally {
      if (effects && productSection.dataset.showcase === "verified") {
        productSection.classList.add("is-entering-showcase");
        productSection.classList.remove("is-reentering-gallery");
      }
      productSection.classList.remove("is-curating-entry");
      if (document.activeElement === productSection) recommendationHeading.focus({ preventScroll: true });
    }
  }

  galleryIntro.querySelector(".gallery-intro-cta").addEventListener("click", event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    window.truvieVisitSection(studio);
  });
  productSection.addEventListener("truvie:section-enter", () => {
    if (reducedMotion.matches) return;
    if (!galleryIntro.hidden) galleryIntro.classList.add("is-entering-view");
    else if (!productSection.classList.contains("is-entering-showcase")) productSection.classList.add("is-reentering-gallery");
  });
  productSection.addEventListener("truvie:section-leave", () => {
    galleryIntro.classList.remove("is-entering-view");
    productSection.classList.remove("is-reentering-gallery", "is-entering-showcase");
  });
  syncPlaceholder();
})();
