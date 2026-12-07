(() => {
  const section = document.querySelector("#brand-experience");
  const find = selector => section.querySelector(selector);
  const upper = find(".question-pool--upper");
  const lower = find(".question-pool--lower");
  const line = find(".question-line");
  const status = find(".question-status");
  const next = find(".question-continue");
  const custom = find(".question-custom");
  const add = find(".question-add");
  const field = find("#question-custom-text");
  const discovery = find(".question-discovery");
  const discoveryTitle = find("#discovery-title");
  const space = find(".discovery-space");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const pointerMedia = matchMedia("(hover: hover) and (pointer: fine)");
  const storageKey = "truvie-skin-question";
  const words = new Map([
    ["after-wash", "세안하고 나면"],
    ["some-days", "어떤 날만"],
    ["product-change", "제품을 바꾼 뒤"],
    ["tightness", "당김이 느껴져요"],
    ["oil", "유분이 느껴져요"],
    ["different", "평소와 달라요"],
    ["comfortable", "특별한 불편함은 없어요"],
    ["curious", "내 피부를 더 알고 싶어요"]
  ]);
  const opening = new Set(["after-wash", "some-days", "product-change"]);
  const pool = new Map();
  const selected = [];
  let dragged = null;
  let looking = false;
  let entering = false;
  let story;
  let customNumber = 0;
  let pointer;
  let pointerFrame = 0;

  function clearPull(piece) {
    piece.style.removeProperty("--pull-x");
    piece.style.removeProperty("--pull-y");
    piece.removeAttribute("data-near");
  }

  function updatePull() {
    pointerFrame = 0;
    let closest;
    let offsetX;
    let offsetY;
    let distance = 104;
    if (pointer && !motion.matches && pointerMedia.matches && !looking) {
      for (const piece of pool.values()) {
        if (piece.disabled || piece.hasAttribute("data-arriving")) continue;
        const bounds = piece.getBoundingClientRect();
        const dx = pointer.x - (bounds.left + bounds.width / 2);
        const dy = pointer.y - (bounds.top + bounds.height / 2);
        const length = Math.hypot(dx, dy);
        if (length >= distance) continue;
        closest = piece;
        distance = length;
        offsetX = dx;
        offsetY = dy;
      }
    }
    for (const piece of pool.values()) {
      if (piece !== closest) clearPull(piece);
    }
    if (closest) {
      const strength = (1 - distance / 104) * .44;
      const shift = Math.min(distance * strength, 12);
      closest.style.setProperty("--pull-x", (distance ? offsetX / distance * shift : 0) + "px");
      closest.style.setProperty("--pull-y", (distance ? offsetY / distance * shift : 0) + "px");
      closest.setAttribute("data-near", "");
    }
  }

  const stage = find(".question-stage");
  stage.addEventListener("pointermove", event => {
    if (event.pointerType !== "mouse" || !pointerMedia.matches || motion.matches || looking) return;
    pointer = { x: event.clientX, y: event.clientY };
    if (!pointerFrame) pointerFrame = requestAnimationFrame(updatePull);
  });
  function resetPull() {
    pointer = undefined;
    if (pointerFrame) cancelAnimationFrame(pointerFrame);
    updatePull();
  }
  stage.addEventListener("pointerleave", resetPull);
  motion.addEventListener("change", resetPull);
  pointerMedia.addEventListener("change", resetPull);

  function button(text, className, click) {
    const item = document.createElement("button");
    item.type = "button";
    item.className = className;
    item.textContent = text;
    item.addEventListener("click", click);
    return item;
  }

  function moveVisually(item, origin) {
    if (motion.matches || !origin || typeof item.animate !== "function") return;
    const end = item.getBoundingClientRect();
    if (!end.width || !end.height) return;
    const dx = origin.left - end.left;
    const dy = origin.top - end.top;
    const joining = item.classList.contains("question-fragment");
    const alignment = joining ? Math.sign(dx) * Math.min(12, Math.abs(dx)) : 0;
    item.dataset.arriving = "";
    const motionEffect = item.animate([
      { transform: `translate(${dx}px, ${dy}px) scale(${origin.width / end.width}, ${origin.height / end.height})`, opacity: .88, offset: 0 },
      { transform: `translateX(${alignment}px)`, opacity: 1, offset: .74 },
      { transform: joining ? `translateX(${-alignment * .24}px)` : "none", opacity: 1, offset: .91 },
      { transform: "none", opacity: 1, offset: 1 }
    ], { duration: 420, easing: "cubic-bezier(.22, .82, .4, 1)" });
    motionEffect.finished.then(() => {
      delete item.dataset.arriving;
      if (!item.isConnected || !item.classList.contains("question-fragment")) return;
      item.dataset.joined = "";
      item.animate([{ filter: "brightness(1.24)" }, { filter: "brightness(1)" }], {
        duration: 300, easing: "ease-out"
      }).finished.then(() => delete item.dataset.joined, () => delete item.dataset.joined);
    }, () => delete item.dataset.arriving);
  }

  function register(id, text) {
    const piece = button(text, "question-piece", () => {
      const origin = piece.getBoundingClientRect();
      clearPull(piece);
      selected.push(id);
      render(id);
      moveVisually(line.querySelector('[data-piece="' + id + '"]'), origin);
      status.textContent = text + " 문장에 추가";
    });
    piece.dataset.source = id;
    (opening.has(id) ? upper : lower).append(piece);
    pool.set(id, piece);
  }

  function reorder(id, target) {
    const from = selected.indexOf(id);
    if (from < 0 || target < 0 || target >= selected.length || from === target) return;
    const origin = line.querySelector('[data-piece="' + id + '"]').getBoundingClientRect();
    selected.splice(from, 1);
    selected.splice(target, 0, id);
    render(id);
    moveVisually(line.querySelector('[data-piece="' + id + '"]'), origin);
    status.textContent = words.get(id) + " · " + (target + 1) + "번째";
  }

  function render(focusId) {
    const previous = motion.matches || looking ? new Map() : new Map(
      [...line.querySelectorAll("[data-piece]")].map(item => [item.dataset.piece, item.getBoundingClientRect()])
    );
    for (const [id, source] of pool) {
      const used = selected.includes(id);
      source.toggleAttribute("data-picked", used);
      source.disabled = used;
    }
    line.replaceChildren(...selected.map(id => {
      const text = words.get(id);
      const item = button(text, "question-fragment", () => {
        if (looking) return;
        const origin = item.getBoundingClientRect();
        selected.splice(selected.indexOf(id), 1);
        render();
        const source = pool.get(id);
        source.focus({ preventScroll: true });
        moveVisually(source, origin);
        status.textContent = text + " 문장에서 제거";
      });
      item.dataset.piece = id;
      if (looking) {
        const phrase = document.createElement("span");
        phrase.className = "question-fragment";
        phrase.textContent = text;
        return phrase;
      }
      item.setAttribute("aria-label", text + " · 누르면 문장에서 빼기");
      item.setAttribute("aria-describedby", "question-keyboard-order");
      item.draggable = true;
      item.addEventListener("keydown", event => {
        if (!event.altKey || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
        event.preventDefault();
        reorder(id, selected.indexOf(id) + (event.key === "ArrowLeft" ? -1 : 1));
      });
      item.addEventListener("dragstart", event => {
        dragged = id;
        event.dataTransfer.setData("text/plain", text);
        event.dataTransfer.effectAllowed = "move";
      });
      item.addEventListener("dragover", event => {
        if (dragged && dragged !== id) event.preventDefault();
      });
      item.addEventListener("drop", event => {
        if (!dragged || dragged === id) return;
        event.preventDefault();
        reorder(dragged, selected.indexOf(id));
        dragged = null;
      });
      item.addEventListener("dragend", () => { dragged = null; });
      return item;
    }));
    for (const item of line.querySelectorAll("[data-piece]")) {
      const id = item.dataset.piece;
      const before = previous.get(id);
      if (!before || id === focusId || typeof item.animate !== "function") continue;
      const after = item.getBoundingClientRect();
      const x = before.left - after.left;
      const y = before.top - after.top;
      if (Math.abs(x) < 1 && Math.abs(y) < 1) continue;
      item.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: "none" }], {
        duration: 320, easing: "cubic-bezier(.22, .82, .4, 1)"
      });
    }
    next.disabled = !selected.length;
    find("#question-order").hidden = selected.length < 2;
    if (focusId) line.querySelector('[data-piece="' + focusId + '"]')?.focus({ preventScroll: true });
    try {
      sessionStorage.setItem(storageKey, JSON.stringify({
        selected,
        custom: [...words].filter(([id]) => id.startsWith("custom-"))
      }));
    } catch {
      // Composing remains available when browser storage is disabled.
    }
  }

  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey) ?? "null");
    for (const [id, text] of saved?.custom ?? []) {
      if (/^custom-\d+$/.test(id) && typeof text === "string" && text.trim()) {
        words.set(id, text.slice(0, 90));
        customNumber = Math.max(customNumber, Number(id.slice(7)));
      }
    }
    for (const id of saved?.selected ?? []) if (words.has(id) && !selected.includes(id)) selected.push(id);
  } catch {
    // Ignore an unavailable or invalid previous session.
  }
  for (const [id, text] of words) register(id, text);

  function closeCustom() {
    custom.hidden = true;
    add.setAttribute("aria-expanded", "false");
    field.value = "";
  }

  add.addEventListener("click", () => {
    if (!custom.hidden) {
      closeCustom();
      return;
    }
    custom.hidden = false;
    add.setAttribute("aria-expanded", "true");
    field.focus();
  });
  custom.addEventListener("submit", event => {
    event.preventDefault();
    const text = field.value.trim();
    if (!text) {
      field.focus();
      return;
    }
    const id = "custom-" + ++customNumber;
    const origin = field.getBoundingClientRect();
    words.set(id, text);
    register(id, text);
    selected.push(id);
    closeCustom();
    render(id);
    moveVisually(line.querySelector('[data-piece="' + id + '"]'), origin);
    status.textContent = text + " 문장에 추가";
  });
  find(".question-reset").addEventListener("click", () => {
    selected.length = 0;
    for (const id of words.keys()) {
      if (!id.startsWith("custom-")) continue;
      pool.get(id).remove();
      pool.delete(id);
      words.delete(id);
    }
    closeCustom();
    render();
    status.textContent = "문장을 비웠어요.";
  });

  function skinStory() {
    const custom = selected.filter(id => id.startsWith("custom-")).map(id => words.get(id)).join(" ");
    const includes = (id, pattern) => selected.includes(id) ||
      (!/(?:없|않|아니|모르)/u.test(custom) && pattern.test(custom));
    const dry = includes("tightness", /당[김겨겼기]|건조/u);
    const oil = includes("oil", /유분|번들/u);
    if (dry && oil) return {
      id: "mixed", felt: "당김과 유분감.", feltLead: "문장에 두 가지 감각이 함께 담겼어요.",
      headline: "유분감과 건조함은 함께 느낄 수 있어요.",
      lead: "표면의 유분감만으로 피부가 충분히 보습된 상태인지 판단하기는 어려워요.",
      detail: "보습은 건조함을 덜기 위한 관리예요. 유분이 신경 쓰이는 경우에도 가벼운 보습제를 고려할 수 있어요.",
      source: "https://www.aad.org/public/everyday-care/skin-care-basics/dry/oily-skin"
    };
    if (dry) {
      const wash = selected.includes("after-wash") || /세안/u.test(custom);
      return {
        id: "dry", felt: wash ? "세안 후의 당김." : "피부의 당김.", feltLead: "방문자가 직접 남긴 피부 감각이에요.",
        headline: "당김 하나로 피부 유형이 정해지지는 않아요.",
        lead: "세안 직후에만 잠깐 당기는 느낌과 시간이 지난 뒤에도 이어지는 당김은 구분할 수 있는 단서예요.",
        detail: "물의 온도나 문지르는 습관도 세안 경험에 영향을 줄 수 있어요. 보습제를 바른 시점을 함께 보면 관리 맥락이 더 분명해져요.",
        source: "https://www.aad.org/public/everyday-care/skin-care-basics/care/face-washing-101"
      };
    }
    if (oil) return {
      id: "oil", felt: "피부에 느껴지는 유분.", feltLead: "문장에 유분에 대한 감각이 담겼어요.",
      headline: "유분감이 있어도 보습이 필요할 수 있어요.",
      lead: "피부가 번들거릴 때 강한 세안으로 유분을 모두 없애려 하면 자극을 줄 수 있어요.",
      detail: "미국피부과학회는 유분이 고민일 때도 순하게 세안하고 보습할 것을 권해요. 보습제는 사용감이 가벼운 제형으로 살펴볼 수 있어요.",
      source: "https://www.aad.org/public/everyday-care/skin-care-basics/dry/oily-skin"
    };
    if (selected.includes("product-change")) return {
      id: "product", felt: "제품을 바꾼 뒤의 순간.", feltLead: "화장품을 바꾼 시점이 문장에 담겼어요.",
      headline: "새 제품의 반응은 한 번에 드러나지 않을 수 있어요.",
      lead: "제품을 바꿀 때 하나씩 도입하면 어떤 제품을 사용했을 때 변화가 있었는지 구분하기 쉬워요.",
      detail: "미국피부과학회는 새 제품을 넓은 부위에 쓰기 전 작은 부위에 먼저 시험해 보는 방법을 안내해요.",
      source: "https://www.aad.org/public/everyday-care/skin-care-secrets/prevent-skin-problems/test-skin-care-products"
    };
    return {
      id: "general", felt: "피부에 관한 내 궁금증.", feltLead: "지금 문장만으로 특정 피부 상태를 확인하기 어려워요.",
      headline: "피부를 느끼는 순간에는 사용 환경도 함께 있어요.",
      lead: "같은 세안이라도 물의 온도나 문지르는 정도에 따라 피부가 느끼는 자극이 달라질 수 있어요.",
      detail: "세안 직후의 감각과 하루 중 다른 때의 감각을 비슷한 조건에서 살펴보면 관찰한 사실을 더 구체적으로 구분할 수 있어요.",
      source: "https://www.aad.org/public/everyday-care/skin-care-basics/care/face-washing-101"
    };
  }

  function expand(side) {
    space.dataset.view = side;
    for (const name of ["felt", "new"]) {
      const pane = find(".discovery-" + name);
      pane.setAttribute("aria-expanded", String(name === side));
      pane.querySelector(".discovery-detail").hidden = name !== side;
    }
  }

  function paintDiscovery() {
    story = skinStory();
    discoveryTitle.textContent = selected.map(id => words.get(id)).join(" ");
    find(".discovery-felt .discovery-title").textContent = story.felt;
    find(".discovery-felt .discovery-lead").textContent = story.feltLead;
    find("#discovery-felt-detail").textContent = "입력한 문장은 위에 그대로 남아 있어요. 이 공간은 그 문장에서 드러난 관찰을 보여줘요.";
    find(".discovery-new .discovery-title").textContent = story.headline;
    find(".discovery-new .discovery-lead").textContent = story.lead;
    find("#discovery-new-detail").textContent = story.detail;
    find(".discovery-source").href = story.source;
    find(".discovery-status").textContent = "";
    expand("balanced");
  }

  function bringIntoView(title, anchor = title) {
    title.focus({ preventScroll: true });
    const navBottom = document.querySelector(".site-header .header-inner")?.getBoundingClientRect().bottom ?? 0;
    const position = anchor.getBoundingClientRect();
    if (position.top < navBottom || position.bottom > innerHeight) {
      window.scrollBy({ top: position.top - navBottom - 24, behavior: "instant" });
    }
  }

  async function showScene(showReflection) {
    if (entering || looking === showReflection) return;
    entering = true;
    resetPull();
    const title = find(".survey-question");
    const canAnimate = !motion.matches && typeof line.animate === "function";
    if (showReflection && canAnimate) {
      const exits = [upper, lower].map(pool => pool.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 180, fill: "forwards", easing: "ease-out"
      }));
      await Promise.allSettled(exits.map(effect => effect.finished));
      for (const effect of exits) effect.cancel();
    }
    const origin = line.getBoundingClientRect();
    looking = showReflection;
    section.dataset.scene = looking ? "reflection" : "compose";
    find(".question-header").hidden = stage.hidden = looking;
    discovery.hidden = !looking;
    find(".question-compose-actions").hidden = looking;
    find(".discovery-actions").hidden = !looking;
    section.setAttribute("aria-labelledby", looking ? "discovery-title" : "question-heading");
    closeCustom();
    if (looking) {
      paintDiscovery();
      bringIntoView(discoveryTitle);
      if (canAnimate) {
        const target = discoveryTitle.getBoundingClientRect();
        discoveryTitle.animate([
          { transform: `translate(${(origin.left + origin.width / 2) - (target.left + target.width / 2)}px, ${origin.top - target.top}px)`, opacity: .48 },
          { transform: "none", opacity: 1 }
        ], { duration: 450, easing: "cubic-bezier(.22, 1, .36, 1)" });
        space.dataset.revealing = "";
        space.addEventListener("animationend", event => {
          if (event.animationName === "discovery-open") delete space.dataset.revealing;
        }, { once: true });
      }
    } else {
      delete space.dataset.revealing;
      render();
      bringIntoView(title);
    }
    entering = false;
  }

  next.addEventListener("click", () => { if (selected.length) showScene(true); });
  find(".question-back").addEventListener("click", () => showScene(false));
  find(".discovery-felt").addEventListener("click", () => expand("felt"));
  find(".discovery-new").addEventListener("click", () => expand("new"));

  const understanding = find("#skin-discovery-next");
  const safetyForm = find("#understanding-safety");
  const criterionToggle = find(".understanding-toggle");
  const understandingStatus = find(".understanding-status");
  const productLink = find(".understanding-next");
  const criterionByStory = {
    dry: "편안한 사용감과 보습 유지",
    oil: "가벼운 사용감과 보습",
    mixed: "부위별로 살펴보는 사용감과 보습",
    product: "성분 확인과 한 제품씩 사용"
  };
  const criterionEmphasis = {
    dry: "보습 유지",
    oil: "사용감과 보습",
    mixed: "사용감과 보습",
    product: "한 제품씩 사용"
  };
  const storedSafetyKey = "truvie-recommendation-safety";
  let discoveryData;
  let includeCriterion = false;
  let savedDiscovery;

  function readSession(key) {
    try {
      return JSON.parse(sessionStorage.getItem(key) ?? "null");
    } catch {
      return null;
    }
  }
  function writeSession(key, value) {
    try {
      sessionStorage.setItem(key, JSON.stringify(value));
    } catch {
      // The current visit retains the state even without session storage.
    }
  }
  const previousSafety = readSession(storedSafetyKey) ?? readSession("truvie-observation-session")?.criteria;
  if (previousSafety) {
    for (const field of ["allergy", "avoid"]) {
      safetyForm.elements[field].value = typeof previousSafety[field] === "string" ? previousSafety[field] : "";
    }
    safetyForm.elements.allergyKnown.checked = Boolean(previousSafety.allergyKnown && !previousSafety.allergy);
    if (["clear", "hold"].includes(previousSafety.safety)) safetyForm.elements.safety.value = previousSafety.safety;
  }
  savedDiscovery = readSession("truvie-selected-discovery");

  function safetyState() {
    const allergy = safetyForm.elements.allergy.value.trim();
    return {
      allergy,
      avoid: safetyForm.elements.avoid.value.trim(),
      allergyKnown: safetyForm.elements.allergyKnown.checked || Boolean(allergy),
      safety: safetyForm.elements.safety.value
    };
  }

  function recommendationStatus(safety) {
    if (safety.safety === "hold") return "on-hold";
    if (safety.allergyKnown && !safety.allergy) return "needs-allergen-details";
    return safety.safety === "clear" ? "available-for-selection" : "needs-safety-confirmation";
  }

  function saveDiscovery() {
    savedDiscovery = { ...discoveryData, includeCriterion };
    writeSession("truvie-selected-discovery", savedDiscovery);
  }

  function paintCriterion() {
    const criterion = discoveryData.criterion;
    criterionToggle.hidden = !criterion;
    criterionToggle.setAttribute("aria-pressed", String(includeCriterion));
    criterionToggle.textContent = includeCriterion ? "추천 기준에 담았어요" : "추천에 이 기준 담기";
    if (includeCriterion) criterionToggle.setAttribute("aria-label", "이 기준 반영 중 · 누르면 기본 제품 탐색으로 변경");
    else criterionToggle.removeAttribute("aria-label");
    const criterionText = find(".understanding-criterion-text");
    const emphasis = criterionEmphasis[discoveryData.storyId];
    const position = criterion && emphasis ? criterion.lastIndexOf(emphasis) : -1;
    if (position >= 0) {
      const highlight = document.createElement("strong");
      highlight.className = "understanding-emphasis";
      highlight.textContent = emphasis;
      criterionText.replaceChildren(criterion.slice(0, position), highlight, criterion.slice(position + emphasis.length));
    } else {
      criterionText.textContent = criterion ?? "제품 기준을 정하기에는 확인한 정보가 부족해요.";
    }
    find(".understanding-selection").textContent = includeCriterion
      ? "선택한 기준을 제품 탐색에 반영해요."
      : "선택한 기준 없이 기본 제품 탐색을 이어갈 수 있어요.";
  }

  function showUnderstanding() {
    discovery.hidden = true;
    find(".discovery-actions").hidden = true;
    understanding.hidden = false;
    find(".understanding-actions").hidden = false;
    section.dataset.scene = "understanding";
    section.setAttribute("aria-labelledby", "understanding-title");
    find("#understanding-title").textContent = discoveryData.question;
    find(".understanding-observation-text").textContent = discoveryData.observation;
    find(".understanding-perspective").textContent = discoveryData.perspective;
    understandingStatus.textContent = "";
    paintCriterion();
    bringIntoView(find("#understanding-title"), find(".understanding-header"));
  }

  find(".discovery-next").addEventListener("click", async () => {
    if (!story || entering) return;
    entering = true;
    discoveryData = {
      question: discoveryTitle.textContent, storyId: story.id, observation: story.felt,
      perspective: story.headline, criterion: criterionByStory[story.id] ?? null
    };
    includeCriterion = Boolean(discoveryData.criterion && savedDiscovery?.question === discoveryData.question &&
      savedDiscovery.storyId === discoveryData.storyId && savedDiscovery.includeCriterion);
    saveDiscovery();
    section.dispatchEvent(new CustomEvent("truvie:discovery-selected", { detail: discoveryData, bubbles: true }));
    delete space.dataset.revealing;
    if (!motion.matches && typeof space.animate === "function") {
      const startColumns = getComputedStyle(space).gridTemplateColumns;
      const middle = space.clientWidth / 2 + "px";
      space.dataset.converging = "";
      const motionEffect = space.animate([
        { gridTemplateColumns: startColumns },
        { gridTemplateColumns: middle + " " + middle }
      ], { duration: 620, easing: "cubic-bezier(.35, 0, .18, 1)", fill: "forwards" });
      await Promise.allSettled([motionEffect.finished]);
      showUnderstanding();
      motionEffect.cancel();
      delete space.dataset.converging;
    } else {
      showUnderstanding();
    }
    entering = false;
  });

  find(".understanding-back").addEventListener("click", () => {
    understanding.hidden = true;
    find(".understanding-actions").hidden = true;
    discovery.hidden = false;
    find(".discovery-actions").hidden = false;
    section.dataset.scene = "reflection";
    section.setAttribute("aria-labelledby", "discovery-title");
    bringIntoView(discoveryTitle, find(".discovery-header"));
  });

  criterionToggle.addEventListener("click", () => {
    includeCriterion = !includeCriterion;
    paintCriterion();
    saveDiscovery();
  });

  function showSafetyMessage(status) {
    const messages = {
      "on-hold": "지속적이거나 심한 불편함으로 제품 추천을 보류했어요. 피부과 전문의 상담을 권해요.",
      "needs-allergen-details": "제품을 추천하려면 확인된 알레르기 성분명이 필요해요.",
      "needs-safety-confirmation": "제품을 보기 전에 현재 불편함 여부를 확인해 주세요.",
      "available-for-selection": "사용 조건을 확인했어요. 나에게 맞는 제품 만나기를 눌러 이어가세요."
    };
    understandingStatus.textContent = messages[status];
  }

  safetyForm.addEventListener("submit", event => event.preventDefault());
  safetyForm.addEventListener("input", () => {
    const safety = safetyState();
    writeSession(storedSafetyKey, safety);
    showSafetyMessage(recommendationStatus(safety));
  });

  productLink.addEventListener("click", event => {
    event.preventDefault();
    if (!discoveryData) return;
    const safety = safetyState();
    const status = recommendationStatus(safety);
    if (status !== "available-for-selection") {
      safetyForm.hidden = false;
      productLink.setAttribute("aria-expanded", "true");
      showSafetyMessage(status);
      bringIntoView(find("#understanding-safety-title"));
      return;
    }
    const target = document.getElementById("brand-promise");
    const handoff = target?.querySelector("#product-handoff");
    const summary = handoff?.querySelector(".product-handoff-summary");
    if (!target || !summary) {
      understandingStatus.textContent = "제품 영역을 지금 열 수 없어요. 조합한 문장과 선택 기준은 이 화면에 남아 있어요.";
      return;
    }
    const criterion = includeCriterion ? discoveryData.criterion : null;
    const mode = criterion ? "criterion-guided" : "general-browsing";
    const confirmedAllergens = { reported: safety.allergyKnown, value: safety.allergy || null };
    const avoidedIngredients = { reported: Boolean(safety.avoid), value: safety.avoid || null };
    window.truvieSkinAnalysis = {
      version: 2,
      status: "response-summary",
      answers: { question: discoveryData.question },
      prioritizeSkinReview: false,
      analysis: { confirmedAllergens, avoidedIngredients, recommendationStatus: status },
      productSelectionCriteria: {
        mode, selected: criterion ? [{ id: discoveryData.storyId, label: criterion, priority: true }] : [],
        confirmedAllergens, avoidedIngredients, recommendationStatus: status
      }
    };
    summary.textContent = [criterion ? "선택한 기준 · " + criterion : "개인화 없이 기본 제품 탐색",
      safety.allergy && "필수 제외 · " + safety.allergy, safety.avoid && "선호 제외 · " + safety.avoid].filter(Boolean).join(" / ");
    handoff.hidden = false;
    safetyForm.hidden = true;
    productLink.setAttribute("aria-expanded", "false");
    understandingStatus.textContent = "";
    if (location.hash !== productLink.hash) history.pushState(null, "", productLink.hash);
    target.focus({ preventScroll: true });
    target.scrollIntoView({ behavior: motion.matches ? "instant" : "smooth", block: "start" });
  });
  render();
})();
