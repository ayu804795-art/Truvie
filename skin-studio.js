(() => {
  const studio = document.querySelector(".skin-studio");
  const find = selector => studio.querySelector(selector);
  const entry = document.querySelector(".concern-next");
  const intake = find(".studio-intake");
  const concern = find(".studio-concern");
  const concernMeasure = concern.cloneNode();
  concernMeasure.removeAttribute("id");
  concernMeasure.removeAttribute("placeholder");
  concernMeasure.classList.add("studio-concern-measure");
  concernMeasure.setAttribute("aria-hidden", "true");
  concernMeasure.tabIndex = -1;
  concern.after(concernMeasure);
  const start = find(".studio-focus");
  const explore = find(".studio-explore");
  const processing = find(".studio-processing");
  const processingTitle = find("#studio-processing-title");
  const topicList = find(".studio-topics");
  const observation = find(".studio-observation");
  const save = find(".studio-save");
  const productSection = document.querySelector("#section-05");
  const galleryIntro = productSection.querySelector(".gallery-intro");
  const perspective = productSection.querySelector(".gallery-perspective");
  const perspectiveTitle = perspective.querySelector("h2");
  const revealDiscovery = perspective.querySelector(".discovery-reveal");
  const discoveryConcepts = perspective.querySelector(".discovery-concepts");
  const opticalControls = perspective.querySelector(".discovery-optical-controls");
  const opticalObservation = perspective.querySelector(".discovery-observation");
  const opticalButtons = [...discoveryConcepts.querySelectorAll("button")];
  const discoverySource = perspective.querySelector(".discovery-source");
  const discoveryEvidence = perspective.querySelector(".discovery-evidence");
  const discoveryResult = perspective.querySelector(".discovery-result");
  const retryDiscovery = perspective.querySelector(".discovery-retry");
  const discoverProducts = perspective.querySelector(".gallery-perspective-next");
  const deeperDiscovery = perspective.querySelector(".discovery-deeper");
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
  let starting = false;
  let finishing = false;
  let discovery;
  let discoveryRevealed = false;
  let recommendationHeld = false;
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
  const opticalNotes = {
    "makeup-removal": ["평소 사용한 메이크업이 어느 단계에서 지워지는지 살펴보세요.", "헹군 뒤 잔여감과 당김을 따로 살펴보세요."],
    "cleansing-comfort": ["젤과 폼을 얼굴에 펴 바를 때의 차이를 살펴보세요.", "헹군 직후와 잠시 뒤의 당김을 비교해 보세요."],
    "sunscreen-finish": ["단독으로 발랐을 때 마무리감과 차단 표시를 확인해 보세요.", "평소 쓰는 베이스를 올렸을 때 표현이 달라지는지 살펴보세요."],
    "base-finish": ["매트와 광채 중 어떤 표현이 마음에 드는지 확인해 보세요.", "같은 제형이라도 볼과 이마에서 마무리가 어떻게 다른지 비교해 보세요."],
    "wear-and-comfort": ["바를 때 느끼는 무게감과 끈적임을 살펴보세요.", "몇 시간 뒤에도 당김 없이 편안한지 살펴보세요."],
    "zones-and-time": ["같은 시각에 볼과 이마처럼 서로 다른 부위를 비교해 보세요.", "같은 부위를 기준으로 바른 직후와 시간이 지난 뒤를 살펴보세요."],
    "layers-and-application": ["제품 하나만 바른 날에도 밀림이 생기는지 살펴보세요.", "평소 쓰는 순서로 겹쳐 바를 때 어느 단계에서 밀리는지 살펴보세요."],
    "formula-and-routine": ["바꾸기 전후에 어떤 제품이 달라졌는지 짚어보세요.", "사용량, 빈도, 함께 바른 제품에도 변화가 있었는지 살펴보세요."],
    "texture-and-ingredients": ["발림과 마무리감에서 비슷하게 느낀 점을 살펴보세요.", "전성분표를 나란히 두고 공통 성분과 다른 성분을 확인해 보세요."],
    "dryness-and-wear": ["바른 직후 발림과 촉촉함을 살펴보세요.", "몇 시간 뒤 편안함이 얼마나 남아 있는지 비교해 보세요."],
    "shine-and-finish": ["바른 직후에 남는 유분감이나 끈적임을 살펴보세요.", "같은 부위가 오후에도 편안한지, 번들거림이 달라지는지 살펴보세요."],
  };

  function prepareDiscovery() {
    productSection.dispatchEvent(new Event("truvie:discovery-reset"));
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
    discoveryEvidence.replaceChildren(...signals.flatMap(([label, pattern]) => {
      const matches = [...new Set(observed.match(pattern) ?? [])].slice(0, 3);
      if (!matches.length) return [];
      const item = document.createElement("li");
      item.textContent = `${label} · ${matches.join(", ")}`;
      return [item];
    }));
    discoveryEvidence.hidden = !discovery || !discoveryEvidence.childElementCount;
    recommendationHeld = /알레르기|두드러기|심하게\s*붓/.test(input);
    discoveryRevealed = false;
    perspective.classList.remove("is-discovered");
    perspective.classList.toggle("has-discovery", Boolean(discovery));
    perspectiveTitle.textContent = discovery?.title ?? "관점을 찾으려면 단서가 조금 더 필요해요.";
    discoverySource.textContent = discovery?.clue ?? "불편함을 느낀 때나 사용한 제품처럼, 기억나는 상황을 덧붙여 보세요.";
    if (recommendationHeld && !discovery) discoverySource.textContent = "입력한 알레르기 또는 반응과 관련해 화장품 안내를 보류했어요.";
    [...discoveryConcepts.children].forEach((node, index) => {
      node.textContent = discovery ? (index === 1 ? "·" : discovery.concepts[index]) : "";
    });
    opticalControls.hidden = true;
    opticalObservation.textContent = "";
    delete productSection.dataset.opticalSide;
    opticalButtons.forEach(button => button.setAttribute("aria-pressed", "false"));
    discoveryResult.hidden = true;
    revealDiscovery.hidden = !discovery;
    discoverProducts.hidden = true;
    retryDiscovery.hidden = Boolean(discovery);
    deeperDiscovery.hidden = true;
  }

  function resetAnalysis() {
    if (!productSection.dataset.analysisState) return;
    delete productSection.dataset.analysisState;
    delete productSection.dataset.opticalSide;
    delete window.truvieSkinAnalysis;
    discovery = undefined;
    discoveryRevealed = false;
    experiences.clear();
    criteria.clear();
    productSection.dispatchEvent(new Event("truvie:discovery-reset"));
    perspective.hidden = true;
    galleryIntro.hidden = false;
    productSection.setAttribute("aria-labelledby", "gallery-intro-title");
  }

  function showDiscovery() {
    galleryIntro.hidden = true;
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
    sizeConcern();
  }

  function sizeConcern() {
    if (!concern.clientWidth) return;
    concernMeasure.value = concern.value || concern.placeholder;
    concern.style.height = `${concernMeasure.scrollHeight + 1}px`;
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
    if (reducedMotion.matches) {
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
        ], { duration: 1350, delay: 95 + index * 85, easing: "cubic-bezier(.45, .03, .34, 1)", fill: "both" });
      });
      for (const node of sourceContent) {
        sourceAnimations.push(node.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, easing, fill: "forwards" }));
      }
      sourceAnimations.push(source.animate([{ opacity: 1 }, { opacity: 0 }], { delay: 160, duration: 205, fill: "forwards" }));
      const duration = 1750;
      const expansion = curtain.animate([
        { opacity: 0 },
        { opacity: 0, offset: .29 },
        { opacity: .38, offset: .56 },
        { opacity: .12, offset: .81 },
        { opacity: 0 },
      ], { duration, fill: "both" });
      const followExpansion = () => {
        const time = Math.min(1, Number(expansion.currentTime ?? 0) / duration);
        const travel = Math.min(1, Math.max(0, (time - .19) / .72));
        const eased = travel * travel * (3 - 2 * travel);
        window.scrollTo({ top: fromScroll + (toScroll - fromScroll) * eased, behavior: "instant" });
        if (time < 1) frame = requestAnimationFrame(followExpansion);
      };
      frame = requestAnimationFrame(followExpansion);
      await expansion.finished;
      cancelAnimationFrame(frame);
      studio.scrollIntoView({ behavior: "instant" });
      const reveals = [
        [find("#studio-title"), 120, 20],
        [find(".studio-invitation p"), 300, 20],
        [find(".studio-desk-note"), 470],
        [find(".studio-category-hint"), 590],
        ...categories.map((button, index) => [button, 675 + index * 64]),
        [find(".studio-writing-field"), 980],
        [find(".studio-actions"), 1250],
      ].map(([node, delay, distance]) => node.animate([
        distance
          ? { opacity: 0, transform: `translateX(-${distance}px)` }
          : { opacity: 0 },
        distance
          ? { opacity: 1, transform: "translateX(0)" }
          : { opacity: 1 },
      ], { delay, duration: distance ? 670 : 620, easing, fill: "backwards" }));
      studio.classList.remove("studio-content-pending");
      shell.remove();
      await Promise.allSettled(reveals.map(animation => animation.finished));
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
    button.insertAdjacentHTML("beforeend", '<svg class="studio-category-trace" aria-hidden="true" focusable="false" viewBox="0 0 106 44" preserveAspectRatio="none"><rect x="1" y="1" width="104" height="42" rx="21" pathLength="100" /></svg>');
    button.addEventListener("click", () => {
      flip(button);
      resetAnalysis();
      syncPlaceholder();
      syncStart();
    });
  }
  concern.addEventListener("input", syncStart);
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
    syncStart();
  });
  intake.addEventListener("submit", async event => {
    event.preventDefault();
    if (composing || start.disabled || starting) return;
    starting = true;
    clearProximity();
    resetAnalysis();
    productSection.dataset.analysisState = "processing";
    studio.classList.add("is-reviewing");
    try {
      perspective.hidden = true;
      productSection.querySelector(".gallery-results").hidden = true;
      productSection.setAttribute("aria-labelledby", galleryIntro.hidden ? "promise-title" : "gallery-intro-title");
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
        productSection.scrollIntoView({ behavior: "smooth" });
      }
      await Promise.allSettled(animations.map(animation => animation.finished));

      productSection.dataset.analysisState = discovery ? "success" : "insufficient";
      showDiscovery();
      visit(productSection, reducedMotion.matches ? "instant" : "smooth");
      perspectiveTitle.focus({ preventScroll: true });
    } catch {
      productSection.dataset.analysisState = "error";
      perspective.classList.remove("has-discovery", "is-discovered");
      perspectiveTitle.textContent = "피부 고민을 살펴보는 중 문제가 생겼어요.";
      discoverySource.textContent = "작성한 내용은 그대로 있어요. 돌아가서 다시 탐색해 주세요.";
      for (const node of [opticalControls, discoveryEvidence, discoveryResult, revealDiscovery, discoverProducts, deeperDiscovery]) node.hidden = true;
      retryDiscovery.hidden = false;
      showDiscovery();
      visit(productSection, reducedMotion.matches ? "instant" : "smooth");
      perspectiveTitle.focus({ preventScroll: true });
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
  revealDiscovery.addEventListener("click", () => {
    if (!discovery || discoveryRevealed) return;
    discoveryRevealed = true;
    opticalControls.hidden = false;
    opticalObservation.textContent = discovery.prompt;
    discoveryConcepts.children[1].textContent = discovery.concepts[1];
    const needsObservation = discovery.requiresObservation;
    discoverySource.textContent = recommendationHeld
      ? "입력한 알레르기 또는 반응과 관련해 화장품 안내를 보류했어요."
      : discovery.explanation;
    discoveryResult.querySelector(".discovery-criterion").textContent = discovery.criterion;
    discoveryResult.hidden = false;
    revealDiscovery.hidden = true;
    discoverProducts.hidden = recommendationHeld || needsObservation;
    retryDiscovery.hidden = !recommendationHeld;
    deeperDiscovery.hidden = recommendationHeld;
    perspective.classList.add("is-discovered");
    perspectiveTitle.focus({ preventScroll: true });
  });
  opticalButtons.forEach((button, index) => button.addEventListener("click", () => {
    if (!discovery || !discoveryRevealed) return;
    opticalButtons.forEach((item, position) => item.setAttribute("aria-pressed", String(position === index)));
    productSection.dataset.opticalSide = index === 0 ? "left" : "right";
    opticalObservation.textContent = opticalNotes[discovery.id][index];
  }));
  discoverProducts.addEventListener("click", () => {
    if (!discovery || !discoveryRevealed || recommendationHeld || discoverProducts.hidden) return;
    const label = discovery.criterion;
    const selection = { id: discovery.id, sampleId: discovery.sampleId, label };
    const evidence = [...discoveryEvidence.children].map(item => item.textContent);
    const discoveredPerspective = { id: discovery.id, title: discovery.title, lens: discovery.concepts.join(" "), criterion: label, evidence };
    const saved = [...criteria].map(id => ({ id, label: topics[id].criterion }));
    const result = buildResults([selection, ...saved], discoveredPerspective);
    window.truvieSkinAnalysis = result;
    productSection.dispatchEvent(new CustomEvent("truvie:discover-products", { detail: result }));
  });
  deeperDiscovery.addEventListener("click", () => {
    if (starting || !discoveryRevealed || recommendationHeld) return;
    visit(studio, reducedMotion.matches ? "instant" : "smooth");
    show(explore, find("#studio-explore-title"));
  });
  retryDiscovery.addEventListener("click", event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    visit(studio, reducedMotion.matches ? "instant" : "smooth");
    concern.focus({ preventScroll: true });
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
  function buildResults(selected, discoveredPerspective = null) {
    return {
      version: 4,
      status: "criteria-summary",
      interestCategories: selectedCategories().map(button => ({ id: button.dataset.topic, label: button.textContent })),
      concern: concern.value.trim(),
      confirmedExperiences: [...experiences].map(id => ({ id, label: topics[id].experience })),
      discoveredPerspective,
      productSelectionCriteria: {
        mode: selected.length ? "criterion-guided" : "general-browsing",
        selected,
      },
    };
  }

  find(".studio-finish").addEventListener("click", async () => {
    if (finishing || recommendationHeld) return;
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
    showDiscovery();
    visit(productSection, reducedMotion.matches ? "instant" : "smooth");
    perspectiveTitle.focus({ preventScroll: true });
    finishing = false;
  });
  galleryIntro.querySelector(".gallery-intro-cta").addEventListener("click", event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    visit(studio, reducedMotion.matches ? "instant" : "smooth");
    concern.focus({ preventScroll: true });
  });
  if (!reducedMotion.matches && "IntersectionObserver" in window) {
    galleryIntro.classList.add("is-awaiting-view");
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      galleryIntro.classList.replace("is-awaiting-view", "is-entering-view");
      observer.disconnect();
    }, { threshold: .25 });
    observer.observe(galleryIntro);
  }
  syncPlaceholder();
  syncStart();
})();
