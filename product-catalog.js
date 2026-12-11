const truvieCatalog = (() => {
  const normalize = value => value.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  const bareLabel = value => value.normalize("NFKC").replace(/\s*\([\d.,]+\s*(?:ppm|ppb|%)\)\s*$/i, "");
  const aliases = new Map();
  let ingredients = {};
  let catalog = [];
  let available = false;
  const ingredientKey = value => aliases.get(normalize(bareLabel(value))) ?? normalize(bareLabel(value));
  const concernLabels = {
    dryness: "건조함", shine: "번들거림", sensitivity: "민감한 피부의 보습·세안", cleansing: "세안 후 당김",
    removal: "메이크업 제거", sunscreen: "선크림 사용감", makeup: "베이스 마무리",
  };
  const categoryPatterns = {
    "makeup-remover": /리무버|클렌징\s*(?:밤|오일)/,
    cleanser: /클렌저|클렌징\s*(?:폼|젤)|폼\s*클렌징|세안제/,
    sunscreen: /선크림|선케어|선스크린|썬크림|자외선\s*차단제|선블록/,
    makeup: /쿠션|파운데이션|베이스\s*메이크업|파우더/,
    moisturizer: /보습제|수분크림|보습\s*크림/,
  };
  const texturePatterns = {
    gel: /젤|겔/, cream: /(?<!선)크림/, lotion: /로션/, balm: /밤/, oil: /오일/,
    foam: /폼/, cushion: /쿠션/,
  };
  const textureLabels = {
    gel: "젤", cream: "크림", lotion: "로션", balm: "밤", oil: "오일", foam: "폼", cushion: "쿠션",
    light: "가벼운 마무리", matte: "매트한 마무리", dewy: "촉촉한 마무리",
  };
  const priority = ["가장 추천", "추천", "고려"];

  function loadCatalog({ products, ingredients: records, formulas, productIngredients }) {
    ingredients = records;
    for (const [id, ingredient] of Object.entries(ingredients)) {
      for (const label of [ingredient.ko, ingredient.inci, ingredient.label, ...(ingredient.aliases ?? [])].filter(Boolean)) {
        aliases.set(normalize(bareLabel(label)), id);
      }
    }
    for (const link of productIngredients) {
      aliases.set(normalize(bareLabel(link.label)), link.ingredientId);
    }
    for (const [ko, inci] of [["리모넨", "limonene"], ["라놀린", "lanolin"]]) {
      aliases.set(ko, aliases.get(inci) ?? inci);
    }
    const water = aliases.get(normalize("WATER / AQUA / EAU")) ?? aliases.get("water");
    if (water) {
      for (const label of ["Water", "Aqua", "Eau", "Water / Aqua / Eau", "Aqua / Water", "정제수"]) {
        aliases.set(normalize(label), water);
      }
    }
    const linksByFormula = new Map();
    for (const link of productIngredients) {
      const links = linksByFormula.get(link.formulaId) ?? [];
      links.push(link);
      linksByFormula.set(link.formulaId, links);
    }
    const formulasByProduct = new Map();
    for (const formula of formulas) {
      if (!formula.verified || !formula.source || !linksByFormula.get(formula.id)?.length) continue;
      const recordsForProduct = formulasByProduct.get(formula.productId) ?? [];
      recordsForProduct.push({ ...formula, links: linksByFormula.get(formula.id) });
      formulasByProduct.set(formula.productId, recordsForProduct);
    }
    catalog = products.map(product => {
      const rows = formulasByProduct.get(product.id) ?? [];
      const full = rows.find(row => row.scope === "full" && !row.variant);
      const key = rows.find(row => row.scope === "key");
      const variants = rows.filter(row => row.scope === "full" && row.variant).map(row => ({
        id: row.id, label: row.variant, market: row.market, source: row.source,
        ingredients: row.links.map(link => link.label),
      }));
      const tags = key?.links ?? full?.links.filter(link => link.key) ?? [];
      return {
        ...product,
        keyIngredients: tags.map(link => link.label),
        fullIngredients: full?.links.map(link => link.label),
        formulaVerified: Boolean(full),
        ingredientScope: full ? "full" : variants.length ? "variant" : key ? "key" : "unknown",
        ingredientSource: full?.source ?? key?.source,
        market: full?.market,
        variants,
      };
    });
    available = true;
  }

  const ready = fetch("/api/catalog", { cache: "no-store" }).then(response => {
    if (!response.ok) throw new Error("Catalog unavailable");
    return response.json();
  }).then(loadCatalog).catch(() => {});

  function ingredientReason(ingredient, concerns) {
    const definition = ingredients[ingredientKey(ingredient)];
    if (!definition?.source || !concerns.includes("dryness")) return "";
    if (definition.roles?.includes("humectant")) return "수분 유지에 쓰이는 성분으로, 입력한 건조함과 관련이 있어요.";
    if (definition.roles?.includes("emollient")) return "피부 표면을 부드럽게 하는 유연 성분으로, 건조할 때 확인할 수 있어요.";
    return "";
  }

  function profile(input, observed, discoveryIds, avoidField = []) {
    const clauses = input.split(/[.!?。\n]/).map(text => text.trim()).filter(Boolean);
    const intent = /추천|찾고|찾아|찾을|원해|원하|선호|고르|고를|고민|사고|구매|필요|좋겠/;
    const positive = clauses.filter(text => intent.test(text));
    const declines = pattern => {
      const exclusion = new RegExp("(?:" + pattern.source + ")\\s*(?:제형\\s*)?(?:은|는|을|를|이|가)?\\s*(?:피하|제외|싫|원하(?:지|진)\\s*않)");
      return clauses.some(text => exclusion.test(text));
    };
    const wanted = Object.entries(categoryPatterns)
      .filter(([, pattern]) => !declines(pattern) && positive.some(text => pattern.test(text))).map(([id]) => id);
    const excludedTextures = Object.entries(texturePatterns).filter(([, pattern]) => declines(pattern)).map(([id]) => id);
    const textures = Object.entries(texturePatterns)
      .filter(([id, pattern]) => !excludedTextures.includes(id) && positive.some(text => pattern.test(text))).map(([id]) => id);
    const traits = [
      [/가볍|가벼|산뜻|끈적이지\s*않|끈적임\s*(?:없는|적은)|무겁지\s*않/, "light"],
      [/매트/, "matte"], [/광채|촉촉한\s*마무리/, "dewy"],
    ].filter(([pattern]) => positive.some(text => pattern.test(text))).map(([, id]) => id);
    const concerns = [];
    if (/건조|당김|당겨|당기|푸석/.test(observed)) concerns.push("dryness");
    if (/번들|유분|피지|기름지/.test(observed)) concerns.push("shine");
    if (/민감|예민|쉽게\s*(?:붉|따갑|따가|자극)/.test(observed)) concerns.push("sensitivity");
    if (discoveryIds.includes("cleansing-comfort")) concerns.push("cleansing");
    if (discoveryIds.includes("makeup-removal")) concerns.push("removal");
    if (discoveryIds.includes("sunscreen-finish")) concerns.push("sunscreen");
    if (discoveryIds.includes("base-finish")) concerns.push("makeup");

    const avoid = new Set(avoidField.map(ingredientKey));
    for (const clause of clauses) {
      const listed = clause.match(/(?:피하는|제외할)\s*성분\s*[:：]\s*(.+)$/);
      if (listed) {
        for (const label of listed[1].split(/(?<!\d),|,(?!\d)|[;·]/).map(value => value.trim()).filter(Boolean)) {
          avoid.add(ingredientKey(label));
        }
      }
      const normalizedClause = normalize(clause);
      if (/무향료|향료무첨가/.test(normalizedClause)) avoid.add(ingredientKey("향료"));
      for (const [label, id] of aliases) {
        const index = normalizedClause.indexOf(label);
        if (index < 0) continue;
        const suffix = normalizedClause.slice(index + label.length, index + label.length + 12);
        if (/^(?:(?:은|는|을|를|이|가|성분|함유제품|들어간제품|들어있는제품))*?(?:피하|제외|없이|없(?:는|으면|어야)|무첨가|알레르기)/.test(suffix)) avoid.add(id);
      }
    }

    const byConcern = {
      dryness: "moisturizer", shine: "moisturizer", sensitivity: "moisturizer", cleansing: "cleanser", removal: "makeup-remover",
      sunscreen: "sunscreen", makeup: "makeup",
    };
    const inferred = concerns.map(id => byConcern[id]);
    const inferredTextureCategory = textures.some(texture => ["lotion", "cream", "gel"].includes(texture)) ? ["moisturizer"] : [];
    const searchCategories = wanted.length ? wanted : inferred.length ? inferred : inferredTextureCategory;
    const categories = [...new Set(searchCategories)].filter(id => !declines(categoryPatterns[id]));
    const preferences = [...new Set([...textures, ...traits])];
    const labels = [...concerns.map(id => concernLabels[id]), ...preferences.map(id => textureLabels[id])];
    return { concerns, categories, hasSearchCriteria: searchCategories.length > 0,
      textures, traits, excludedTextures, avoid: [...avoid], summary: labels.join(" · ") };
  }

  function validAlternative(product, comparison) {
    return !comparison || (product.formulaVerified
      && (normalize(product.brand) !== normalize(comparison.brand)
        || normalize(product.name) !== normalize(comparison.productName)));
  }

  function recommend(profile, comparison) {
    if (!profile || !profile.categories.length) return [];
    const { concerns, categories, textures, traits, excludedTextures, avoid } = profile;
    const parentExclusions = new Set([...avoid, ...(comparison?.avoidedIngredients ?? [])]);
    if ([...parentExclusions].some(id => !Object.hasOwn(ingredients, id))) return [];
    const ranked = [];
    for (const product of catalog) {
      if (!product.source || !categories.includes(product.category) || excludedTextures.includes(product.texture)
          || !validAlternative(product, comparison)) continue;
      if (parentExclusions.size && (!product.formulaVerified
          || product.fullIngredients.some(label => parentExclusions.has(ingredientKey(label))))) continue;

      const candidates = product.fullIngredients ?? product.keyIngredients;
      const relatedIngredients = [...new Map(candidates.filter(label => ingredientReason(label, concerns))
        .map(label => [ingredientKey(label), label])).values()];
      const supported = [];
      if (concerns.includes("dryness") && (product.category === "moisturizer"
          || product.category === "sunscreen" && product.traits.includes("dewy"))) supported.push("dryness");
      if (concerns.includes("shine") && product.traits.some(tag => ["fresh", "matte"].includes(tag))) supported.push("shine");
      if (concerns.includes("sensitivity") && (
        product.category === "moisturizer" && product.formulaVerified && candidates.some(label => ingredientReason(label, ["dryness"]))
        || product.category === "cleanser" && product.traits.includes("mild-cleanse")
      )) supported.push("sensitivity");
      if (concerns.includes("cleansing") && product.traits.includes("mild-cleanse")) supported.push("cleansing");
      if (concerns.includes("removal") && product.category === "makeup-remover") supported.push("removal");
      if (concerns.includes("sunscreen") && product.category === "sunscreen") supported.push("sunscreen");
      if (concerns.includes("makeup") && product.category === "makeup") supported.push("makeup");
      const preferences = [...textures.filter(texture => texture === product.texture), ...traits.filter(trait => product.traits.includes(trait))];
      if (concerns.length && !supported.length && !preferences.length) continue;

      const description = product.keyIngredients.length ? product.role.split(" · ")[0]
        : product.role.replace(/^(?:세안|선케어|메이크업 제거|1차 세안|베이스 메이크업) · /, "");
      const reasons = ["공식 제품 정보에 나온 제형과 특성은 " + description + "입니다."];
      if (relatedIngredients.length) reasons.push("건조함과 관련해 볼 수 있는 확인 성분은 " + relatedIngredients.slice(0, 3).join(", ") + "이에요.");
      if (preferences.length) reasons.push("원하신 " + preferences.map(key => textureLabels[key]).join(" · ") + " 조건과 맞아요.");
      if (supported.includes("shine")) reasons.push("번들거림이 신경 쓰일 때 마무리감을 비교할 후보예요.");
      if (supported.includes("sensitivity")) reasons.push(product.category === "cleanser"
        ? "공식 자료에서 약산성 세안제로 확인돼 세안 제형을 비교할 후보예요. 개인의 자극 여부는 확인할 수 없어요."
        : "공식 전성분표에서 보습 성분을 확인해 보습 후보로 골랐어요. 민감한 피부에 자극이 없다고 판단할 수는 없어요.");
      const evidence = {
        concern: supported.map(id => concernLabels[id]).join(" · "),
        category: description,
        texture: textures.filter(id => id === product.texture).map(id => textureLabels[id]).join(" · "),
        finish: traits.filter(id => product.traits.includes(id)).map(id => textureLabels[id]).join(" · "),
        ingredients: relatedIngredients.slice(0, 6).map(ingredient => ({
          ingredient,
          reason: ingredientReason(ingredient, concerns),
        })),
        formula: product.formulaVerified ? "공식 전성분표 확인" : product.ingredientScope === "variant" ? "호수별 공식 성분표 확인" : "",
      };
      ranked.push({ product, reasons, evidence, preferences: preferences.length, supported: supported.length, ingredients: Math.min(relatedIngredients.length, 3) });
    }
    return ranked.sort((a, b) => b.preferences - a.preferences || b.supported - a.supported
      || b.ingredients - a.ingredients || a.product.id.localeCompare(b.product.id)).slice(0, 3)
      .map(({ product, reasons, evidence }, index) => ({ ...product, reason: reasons.join(" "), evidence, priority: priority[index] }));
  }

  document.addEventListener("truvie:lookup-product", event => {
    const { brand, name, respondWith } = event.detail;
    const record = catalog.find(product => normalize(product.brand) === normalize(brand) && normalize(product.name) === normalize(name));
    if (record) respondWith(record);
  });
  document.addEventListener("truvie:catalog-fallback", event => {
    const { criteria, purpose, respondWith } = event.detail;
    respondWith(recommend(criteria.recommendationProfile, purpose === "alternative" ? criteria.productComparison : null));
  });
  return { profile, ingredientKey, ingredientReason, ready, isAvailable: () => available };
})();
