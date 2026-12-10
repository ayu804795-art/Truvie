(() => {
  const studio = document.querySelector(".skin-studio");
  const find = selector => studio.querySelector(selector);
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
  const broadPlaceholder = "선택한 항목과 관련된 피부 고민이나 화장품 사용 경험을 알려주세요.";
  const categoryPlaceholders = {
    ingredients: "궁금한 성분명과 관련된 피부 고민을 알려주세요.",
    traits: "피부의 특징이 어떤 부위에서 언제 느껴지는지 알려주세요.",
    care: "먼저 관리하고 싶은 피부 고민과 현재 관리 방법을 알려주세요.",
    products: "찾는 화장품 종류와 피부 고민, 원하는 사용감을 알려주세요.",
    other: "피부나 화장품에 대해 궁금한 점을 알려주세요.",
  };
  let composing = false;
  let starting = false;
  const reviewHold = 2000;
  const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
  const productContext = find(".studio-product-context");
  const avoidIngredients = find("#studio-avoid-ingredients");
  const productLink = document.querySelector(".hero-product-analysis");
  const guide = find("#studio-input-guide");
  const brandField = find("#studio-product-brand");
  const productNameField = find("#studio-product-name");
  const formulaField = find("#studio-formula");
  const formulaEntry = find(".studio-formula-entry");
  const formulaStatus = find("#studio-formula-status");
  const formulaGuide = find("#studio-formula-guide");
  const variantField = find("#studio-product-variant");
  const variantLayout = find(".studio-formula-variant");
  const variantChoices = new Map();
  const productIdentity = () => normalize(brandField.value) + ":" + normalize(productNameField.value);
  let variantIdentity;
  const usageFields = [...productContext.querySelectorAll('input[type="radio"]')];
  const fitButton = categories.find(button => button.dataset.topic === "fit");
  const chosenUsage = () => usageFields.find(field => field.checked)?.value;
  const normalize = value => value.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  const splitIngredients = value => [...new Set(value.normalize("NFKC")
    .replace(/(?:^|\n)\s*(?:주요\s*성분|전성분|ingredients)\s*[:：]\s*/gi, "\n")
    .split(/(?<!\d),|,(?!\d)|[;\r\n•]/)
    .map(item => item.trim())
    .filter(item => /\p{L}{2,}/u.test(item) && !/^(?:주요\s*성분|전성분|성분|없음|미상|모름|unknown|ingredients)$/i.test(item)))];
  const cardProducts = [...document.querySelectorAll(".hero-product-info article")].map(card => ({
    id: card.id,
    image: card.id === "truvie-skin-info" ? "assets/truvie-skin-still.jpg" : "assets/truvie-cream-still.jpg",
    name: card.querySelector(".hero-product-name").textContent.trim(),
  }));
  let discovery;
  let recommendationProfile;

  function clearInputGuide() {
    guide.hidden = true;
    formulaGuide.hidden = true;
    formulaField.removeAttribute("aria-invalid");
    for (const field of intake.querySelectorAll('[aria-describedby="studio-input-guide"]')) {
      field.removeAttribute("aria-invalid");
      field.removeAttribute("aria-describedby");
    }
  }

  function requireInput(field, message) {
    guide.textContent = message;
    guide.hidden = false;
    field.setAttribute("aria-invalid", "true");
    field.setAttribute("aria-describedby", guide.id);
    field.focus();
    return false;
  }

  function validateIntake() {
    clearInputGuide();
    if (!selectedCategories().length) return requireInput(categories[0], "분석 항목을 한 가지 이상 선택해 주세요.");
    if (!productContext.hidden) {
      if (!chosenUsage()) return requireInput(usageFields[0], "제품의 사용 상태를 선택해 주세요.");
      if (!brandField.value.trim()) return requireInput(brandField, "브랜드명을 입력해 주세요.");
      if (!productNameField.value.trim()) return requireInput(productNameField, "제품명을 입력해 주세요.");
      if (!variantLayout.hidden && !variantField.value) return requireInput(variantField, "제품 호수를 선택하거나 성분 직접 입력을 선택해 주세요.");
      if (!selectedProduct().ingredients.length) {
        formulaGuide.textContent = "비교할 성분이 아직 없어요. 제품 상세페이지에서 주요 성분이나 전성분을 복사해 붙여넣어 주세요.";
        formulaGuide.hidden = false;
        formulaField.setAttribute("aria-invalid", "true");
        formulaField.focus();
        return false;
      }
    }
    if (concern.value.trim()) return true;
    concernGuide.textContent = concern.placeholder;
    concernGuide.hidden = false;
    concern.setAttribute("aria-invalid", "true");
    concern.focus();
    return false;
  }

  productLink.addEventListener("click", event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const product = cardProducts.find(item => item.id === productLink.dataset.product);
    if (!product) return;
    brandField.value = "Truvie";
    productNameField.value = product.name;
    if (!chosenUsage()) usageFields[1].checked = true;
    fitButton.setAttribute("aria-pressed", "true");
    clearInputGuide();
    resetAnalysis();
    syncPlaceholder();
  });

  variantField.addEventListener("change", () => variantChoices.set(productIdentity(), variantField.value));
  for (const inputEvent of ["input", "change"]) {
    productContext.addEventListener(inputEvent, () => {
      clearInputGuide();
      resetAnalysis();
      syncPlaceholder();
    });
  }

  function findProductRecord(brand, name) {
    if (["truvie", "truevie", "트루비"].includes(normalize(brand))) {
      const featured = cardProducts.find(item => normalize(item.name) === normalize(name));
      if (featured) return { ...featured, featuredProduct: true, ingredients: [], variants: [] };
    }
    let record;
    document.dispatchEvent(new CustomEvent("truvie:lookup-product", {
      detail: { brand, name, respondWith(product) { record = product; } },
    }));
    if (!record) return undefined;
    const full = record.formulaVerified === true && Array.isArray(record.fullIngredients) && record.fullIngredients.length;
    return { image: record.image, ingredients: full ? record.fullIngredients : record.keyIngredients ?? [],
      ingredientScope: full ? "full" : "key", ingredientSource: "catalog",
      sourceUrl: record.ingredientSource, market: record.market, variants: record.variants ?? [] };
  }

  function updateFormulaEntry() {
    const brand = brandField.value.trim();
    const name = productNameField.value.trim();
    const hasIdentity = !productContext.hidden && Boolean(brand && name);
    const record = hasIdentity ? findProductRecord(brand, name) : undefined;
    const variants = record?.variants ?? [];
    variantLayout.hidden = !hasIdentity || variants.length === 0;
    const identity = productIdentity();
    if (!variantLayout.hidden && variantIdentity !== identity) {
      variantIdentity = identity;
      variantField.replaceChildren(new Option("호수 선택", ""), ...variants.map(item =>
        new Option(item.market ? item.label + " · " + item.market : item.label, item.id)),
        new Option("성분 직접 입력", "manual"));
      variantField.value = variantChoices.get(identity) ?? "";
    }
    const activeVariant = variants.find(item => item.id === variantField.value);
    const hasIngredients = variants.length ? Boolean(activeVariant) : Boolean(record?.ingredients.length);
    formulaEntry.hidden = !hasIdentity || hasIngredients || variants.length > 0 && variantField.value !== "manual";
    formulaStatus.hidden = !hasIdentity;
    const status = hasIngredients
      ? "공식 출처에서 확인한 성분표를 불러왔어요."
      : variants.length && !variantField.value ? "호수에 따라 성분이 달라요. 제품에 표시된 호수를 선택해 주세요."
      : record ? "제품 정보는 등록되어 있지만 이 선택에 사용할 검증된 성분표가 없어요. 제품의 공식 성분 정보를 입력해 주세요."
      : "등록된 성분 정보가 없어요. 성분을 붙여넣으면 비교할 수 있어요.";
    if (formulaStatus.textContent !== status) formulaStatus.textContent = status;
  }

  function selectedProduct() {
    if (productContext.hidden) return null;
    const brand = brandField.value.trim();
    const name = productNameField.value.trim();
    const record = findProductRecord(brand, name);
    const variant = record?.variants?.find(item => item.id === variantField.value);
    const verifiedIngredients = variant?.ingredients ?? (!record?.variants?.length ? record?.ingredients : undefined);
    const hasIngredients = Boolean(verifiedIngredients?.length);
    return {
      name: brand + " · " + name + (variant ? " · " + variant.label : ""),
      brand, productName: name, usage: chosenUsage(),
      concern: concern.value.trim(),
      registered: Boolean(record),
      image: record?.image, featuredProduct: Boolean(record?.featuredProduct),
      ingredients: hasIngredients ? [...verifiedIngredients] : splitIngredients(formulaField.value),
      sourceUrl: hasIngredients ? variant?.source ?? record.sourceUrl : undefined,
      market: hasIngredients ? variant?.market ?? record.market : undefined,
      ingredientSource: hasIngredients ? record.ingredientSource : "visitor",
      ingredientScope: variant ? "full" : hasIngredients ? record.ingredientScope : find('input[name="formula-scope"]:checked').value,
    };
  }

  const { ingredientKey, ingredientReason } = truvieCatalog;

  function compareFormula(product) {
    const { avoid, concerns } = recommendationProfile ?? { avoid: [], concerns: [] };
    const avoided = new Set(avoid);
    const supporting = [];
    const cautions = [];
    const matched = new Set();
    for (const ingredient of product.ingredients) {
      const key = ingredientKey(ingredient);
      if (matched.has(key)) continue;
      matched.add(key);
      if (avoided.has(key)) {
        cautions.push({ ingredient, reason: "입력한 피하는 성분과 이름이 일치해요." });
      } else {
        const reason = ingredientReason(ingredient, concerns);
        if (reason) supporting.push({ ingredient, reason });
      }
    }

    const full = product.ingredientScope === "full";
    const caution = cautions.length > 0;
    const status = caution ? "피하는 성분이 확인됐어요"
      : recommendationHeld ? "피부 반응을 먼저 확인해 주세요"
      : supporting.length ? "피부 고민과 관련된 성분이 확인됐어요"
      : "제공된 정보로는 적합도를 판단하기 어려워요";
    const match = caution ? "일치한 성분을 기준으로 제품 사용 또는 구매를 다시 검토해 보세요."
      : recommendationHeld ? "입력한 피부 반응이 있어 적합도 판단을 보류했어요."
      : supporting.length && product.usage === "using" ? "현재 사용하면서 불편함이 없다면 사용을 유지할 수 있어요."
      : supporting.length ? "확인된 성분의 역할을 기준으로 구매를 검토해 보세요."
      : "판단에 사용할 성분 근거나 피부 고민과의 연결이 충분하지 않아요.";
    const restriction = full
      ? "제공된 전성분 전체를 비교했어요. 배합 농도와 실제 피부 반응은 성분 목록으로 판단할 수 없어요."
      : "제공된 주요 성분만 비교했어요. 목록에 없는 성분의 포함 여부, 배합 농도, 실제 피부 반응은 확인할 수 없어요.";
    const unmatched = avoided.size && !caution ? "제공된 목록에서 피하는 성분과 이름이 일치하는 항목을 찾지 못했어요. " : "";
    return {
      ...product,
      ingredients: product.ingredients.join(", "),
      status, match, supporting, cautions, note: unmatched + restriction,
      scopeLabel: (product.ingredientSource === "catalog" ? "등록된 " : "입력한 ") + (full ? "전성분 검토" : "주요 성분 검토"),
      needsAlternative: caution && !recommendationHeld && !product.featuredProduct,
      avoidedIngredients: [...avoided],
    };
  }

  function acceptsAlternative(candidate, comparison) {
    const formula = candidate.fullIngredients;
    return candidate.formulaVerified === true
      && typeof candidate.brand === "string" && Boolean(candidate.brand.trim())
      && (normalize(candidate.brand) !== normalize(comparison.brand)
        || normalize(candidate.name) !== normalize(comparison.productName))
      && Array.isArray(formula) && formula.length > 0
      && formula.every(item => typeof item === "string" && item.trim())
      && !formula.some(item => comparison.avoidedIngredients.includes(ingredientKey(item)));
  }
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
    const matches = discoveries.filter(item => !item.exclude?.test(observed) && item.clues.every(clue => clue.test(observed)))
      .sort((left, right) => relevance(right) - relevance(left));
    discovery = matches[0];
    const avoid = productContext.hidden ? [] : splitIngredients(avoidIngredients.value);
    recommendationProfile = truvieCatalog.profile(input, observed, matches.map(item => item.id), avoid);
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
    recommendationProfile = undefined;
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
    const ids = selectedCategories().map(button => button.dataset.topic);
    productContext.hidden = !ids.includes("fit");
    const usage = chosenUsage();
    concern.placeholder = !productContext.hidden
      ? usage === "using" ? "제품 사용 경험과 피부 고민을 알려주세요."
        : usage === "considering" ? "구매를 고민하는 이유와 피부 고민을 알려주세요."
        : "제품 사용 상태를 선택하고 피부 고민을 알려주세요."
      : ids.length > 1 ? broadPlaceholder : categoryPlaceholders[ids[0]] ?? defaultPlaceholder;
    updateFormulaEntry();
    if (!concernGuide.hidden) concernGuide.textContent = concern.placeholder;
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

  function revealIntake(keepVisible = false) {
    return [
      [find("#studio-title"), 800, 20],
      [find(".studio-desk-note"), 1390, 0],
      [find(".studio-actions"), 1640, 0],
    ].map(([node, delay, distance], index) => node.animate([
      { opacity: keepVisible ? .86 : 0, translate: `-${distance}px 0` },
      { opacity: 1, translate: "0 0" },
    ], { delay, duration: index === 0 ? 900 : 700, easing: deskEase, fill: "backwards" }));
  }

  function previewDesk() {
    if (!deskAnimation && !intake.hidden && !reducedMotion.matches && !intake.contains(document.activeElement)) {
      studio.classList.add("is-desk-preview");
    }
  }

  studio.addEventListener("truvie:section-enter", event => {
    if (intake.hidden || reducedMotion.matches || intake.contains(document.activeElement)) {
      studio.classList.remove("is-desk-preview");
      return;
    }
    abortPassiveDesk();
    const returning = event.detail.direction < 0;
    studio.classList.toggle("studio-content-pending", !returning);
    studio.classList.add("is-desk-arriving");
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
        const effects = revealIntake(returning);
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
    studio.classList.remove("is-desk-preview");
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
  if (location.hash !== "#section-05") previewDesk();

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
      clearInputGuide();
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
  async function showReviewMessage(message, entrance, exit = 0) {
    if (!reducedMotion.matches && exit) {
      await processingTitle.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: exit, easing: "ease-in",
      }).finished;
    }
    processingTitle.textContent = message;
    const duration = reducedMotion.matches ? 0 : entrance;
    const fadeIn = duration && processingTitle.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration, easing: "ease-out",
    });
    await Promise.all([fadeIn?.finished, pause(duration + reviewHold)]);
  }

  intake.addEventListener("submit", async event => {
    event.preventDefault();
    if (composing || starting) return;
    await truvieCatalog.ready;
    if (composing || starting) return;
    syncPlaceholder();
    if (!validateIntake()) return;
    starting = true;
    clearProximity();
    resetAnalysis();
    productSection.dataset.analysisState = "processing";
    studio.classList.add("is-reviewing");
    try {
      find(".studio-criteria-layers").replaceChildren();
      start.classList.add("is-focusing");

      processingTitle.textContent = "입력한 피부 고민을 살펴보고 있어요.";
      processing.classList.add("studio-review");
      show(processing, processingTitle);

      const discoveryWork = Promise.resolve().then(prepareDiscovery);
      const [discoveryResult] = await Promise.allSettled([
        discoveryWork,
        showReviewMessage(processingTitle.textContent, 600),
      ]);
      if (productSection.dataset.analysisState !== "processing") return;

      const readProducts = showReviewMessage("나에게 맞는 화장품을 찾고 있어요.", 300, 250);
      let analysis;
      let selection = [];
      try {
        if (discoveryResult.status === "rejected") throw discoveryResult.reason;
        analysis = discoveryCriteria();
        const comparison = analysis.productComparison;
        const wantsRecommendations = analysis.recommendationProfile?.categories.length && !recommendationHeld && !discovery?.requiresObservation;
        if (comparison?.needsAlternative || (!comparison && wantsRecommendations)) {
          const detail = { criteria: analysis, respondWith(work) { selection = work; } };
          if (comparison) detail.acceptAlternative = candidate => acceptsAlternative(candidate, comparison);
          productSection.dispatchEvent(new CustomEvent("truvie:prepare-products", { detail }));
        }
      } catch (error) {
        await readProducts;
        throw error;
      }
      const [productResult] = await Promise.allSettled([selection, readProducts]);
      const products = productResult.status === "fulfilled" ? productResult.value : null;
      if (productSection.dataset.analysisState !== "processing") return;
      window.truvieSkinAnalysis = analysis;
      const message = recommendationHeld
        ? "입력한 알레르기나 피부 반응을 고려해 화장품 추천을 보류했어요."
        : products === null ? "추천 제품을 불러오지 못했어요. 작성한 내용은 그대로 있어요."
        : !truvieCatalog.isAvailable() ? "서버 제품 정보를 불러오지 못했어요."
        : analysis.recommendationProfile?.avoid.length ? "피하는 성분의 포함 여부를 확인할 수 있는 추천 후보가 아직 없어요."
        : discovery?.requiresObservation ? discovery.explanation
        : !analysis.recommendationProfile?.categories.length ? "피부 고민을 느끼는 상황이나 찾는 제품 종류를 조금 더 알려주세요."
        : "확인된 제품 중 이 기준에 맞는 추천 후보가 없어요.";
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
  function buildPurposeResults(interests, input) {
    const dryness = ["dryness-and-wear", "cleansing-comfort", "zones-and-time", "wear-and-comfort"].includes(discovery?.id);
    const shine = ["shine-and-finish", "zones-and-time"].includes(discovery?.id);
    const observations = evidence.length ? evidence.join(" / ") : "부위, 시간, 사용 직후의 느낌을 구체적으로 기록해 보세요.";
    const ingredientNotes = [
      [/글리세린|glycerin/i, "글리세린은 수분을 끌어당겨 유지하는 보습 성분이에요."],
      [/히알루론|hyaluron/i, "히알루론산 계열은 수분을 끌어당기는 보습 성분으로 쓰여요."],
      [/스쿠알란|squalane/i, "스쿠알란은 피부 표면을 부드럽게 하는 유연 성분이에요."],
      [/세라마이드|ceramide/i, "세라마이드는 피부 지질을 구성하는 성분으로 보습 제품에 쓰여요."],
    ].filter(([pattern]) => pattern.test(input)).map(([, message]) => message);
    const outcomes = {
      ingredients: ingredientNotes.length
        ? ingredientNotes.join(" ") + (dryness ? " 입력한 건조함과 관련해서는 수분 유지 성분을 살펴보세요." : " 제품의 전체 성분과 사용 경험을 함께 살펴보세요.")
        : discovery?.id === "texture-and-ingredients" ? discovery.explanation
        : "성분명을 구체적으로 적으면 성분의 역할과 피부 고민을 함께 살펴볼 수 있어요.",
      traits: (discovery?.sampleId === "traits" ? discovery.clue + " " : "") + observations,
      care: recommendationHeld ? "입력한 피부 반응부터 확인해 주세요. 반응을 일으킨 제품과 바른 부위, 사용 시점을 기록해 두면 비교에 도움이 돼요."
        : dryness ? "먼저 당김이 느껴지는 부위와 시간을 확인해 보세요. 글리세린 같은 수분 유지 성분을 살펴보고, 보습이 얼마나 지속되는지 비교해 보세요."
        : shine ? "먼저 번들거림이 나타나는 부위와 시간을 구분해 보세요. 보습 성분과 제형의 마무리감은 따로 비교해 보세요."
        : "가장 자주 불편한 상황 한 가지부터 기록해 보세요. 피부 느낌이 나타나는 시간과 사용한 제품을 함께 남기면 관리 순서를 잡기 쉬워요.",
      products: recommendationHeld ? "입력한 피부 반응을 고려해 제품 추천을 보류했어요."
        : discovery?.criterion ?? "찾는 제품 종류와 원하는 사용감을 알려주면 추천할 후보를 좁힐 수 있어요.",
      other: discovery?.explanation ?? (/어떻게|방법|순서/.test(input)
        ? "사용 방법에 관한 질문으로 읽었어요. 현재 쓰는 순서와 어느 단계에서 불편한지 알려주세요."
        : "궁금한 제품이나 사용 상황을 함께 알려주면 질문의 핵심을 더 분명하게 살펴볼 수 있어요."),
    };
    return interests.filter(item => item.id !== "fit").map(item => ({ ...item, summary: outcomes[item.id] }));
  }

  function discoveryCriteria() {
    const interests = selectedCategories().map(button => ({ id: button.dataset.topic, label: button.textContent }));
    const product = selectedProduct();
    const selected = discovery ? [{ id: discovery.id, sampleId: discovery.sampleId, label: discovery.criterion }] : [];
    return {
      version: 6,
      recommendationProfile,
      status: "criteria-summary",
      productInput: product,
      productComparison: product ? compareFormula(product) : null,
      interestCategories: interests,
      purposeResults: buildPurposeResults(interests, concern.value.trim()),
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
  truvieCatalog.ready.then(syncPlaceholder);
})();
