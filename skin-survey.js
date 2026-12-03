(() => {
  const section = document.querySelector(".skin-survey");
  const frame = section.querySelector(".survey-frame");
  const stepsList = section.querySelector(".survey-steps");
  const body = section.querySelector(".survey-body");
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const steps = ["피부 경험", "세부 질문", "사용 경험", "관리 요구", "제품 조건"];

  // Draft questions and options. Each route rule references stable answer IDs.
  const options = (...pairs) => pairs.map(([id, label, exclusive = false]) => ({ id, label, exclusive }));
  const none = ["none", "해당 없음", true];
  const unknown = ["unknown", "잘 모르겠어요", true];
  const experiences = options(
    ["dry", "건조함·당김"], ["oil", "번들거림"], ["sensitive", "붉어짐·따가움·가려움"],
    ["spots", "뾰루지"], ["other", "기타"], none, unknown,
  );
  const frequency = options(["rare", "드물게"], ["sometimes", "가끔"], ["often", "자주"], ["daily", "거의 매일"], unknown);
  const regions = options(["forehead", "이마"], ["cheeks", "볼"], ["nose", "코"], ["chin", "턱"], unknown);
  const situations = options(["wash", "세안 후"], ["weather", "날씨가 바뀔 때"], ["product", "제품을 바른 뒤"], ["unsure", "뚜렷한 상황 없음", true], unknown);
  const chosen = (id, value) => answers => answers[id]?.includes(value) ?? false;
  const branches = experiences.slice(0, 4).flatMap(({ id, label }) => {
    const base = { stage: 2, when: chosen("experience", id) };
    const details = [{ ...base, id: id + "-frequency", title: label + " 경험은 얼마나 자주 있었나요?", ui: "scale", options: frequency }];
    if (id === "oil" || id === "spots") {
      details.push({ ...base, id: id + "-area", title: label + " — 주로 어느 부위에서 나타났나요?", ui: "face", multiple: true, options: regions });
    } else {
      details.push({ ...base, id: id + "-situation", title: label + " 경험은 주로 언제 있었나요?", ui: "cards", multiple: true, options: situations });
    }
    return details;
  });
  const questions = [
    { stage: 1, id: "experience", title: "평소 어떤 피부 경험이 있었나요?", ui: "grid", multiple: true, options: experiences },
    { stage: 1, id: "other-experience", title: "어떤 경험이 있었나요?", ui: "text", optional: true, when: chosen("experience", "other") },
    ...branches,
    { stage: 2, id: "spots-repeat", title: "비슷한 부위에 뾰루지가 반복해서 나타난 적이 있나요?", ui: "cards", when: chosen("experience", "spots"), options: options(["yes", "있어요"], ["no", "없어요"], unknown) },
    { stage: 3, id: "reaction", title: "화장품을 사용한 뒤 불편한 반응이 있었나요?", ui: "stack", options: options(["yes", "있어요"], ["no", "없어요"], unknown) },
    { stage: 3, id: "ongoing", title: "지금도 불편함이 지속되거나 반복되나요?", ui: "stack", options: options(["yes", "지속되거나 반복돼요"], ["no", "현재는 없어요"], unknown) },
    { stage: 4, id: "goals", title: "어떤 관리에 관심이 있나요?", ui: "keywords", multiple: true, options: options(["moisture", "보습"], ["oil", "번들거림 관리"], ["comfort", "편안한 사용감"], ["basic", "기본 관리"], ["other", "기타"], none, unknown) },
    { stage: 4, id: "other-goal", title: "원하는 관리 방향을 적어주세요.", ui: "text", optional: true, when: chosen("goals", "other") },
    { stage: 4, id: "avoid", title: "피하고 있는 화장품 성분이 있나요?", ui: "cards", options: options(["yes", "있어요"], ["no", "없어요"], unknown) },
    { stage: 4, id: "ingredients", title: "피하고 있는 성분을 적어주세요.", ui: "text", optional: true, when: chosen("avoid", "yes") },
    { stage: 5, id: "product", title: "어떤 제품을 찾고 있나요?", ui: "icons", options: options(["cleanser", "클렌저"], ["toner", "토너"], ["serum", "세럼"], ["cream", "크림"], ["sunscreen", "선크림"], unknown) },
    { stage: 5, id: "cleanser-feel", title: "클렌저에서 어떤 사용감을 선호하나요?", ui: "cards", when: chosen("product", "cleanser"), options: options(["soft", "부드러운 세안감"], ["fresh", "산뜻한 마무리"], ["any", "상관없어요"], unknown) },
    { stage: 5, id: "leave-on-feel", title: "바른 뒤 어떤 사용감을 선호하나요?", ui: "cards", when: answers => ["toner", "serum", "cream", "sunscreen"].some(id => chosen("product", id)(answers)), options: options(["light", "가벼운 사용감"], ["moist", "촉촉한 마무리"], ["any", "상관없어요"], unknown) },
  ];
  const icons = {
    cleanser: "M7 21V8h10v13ZM9 8V5h6v3m-3-3V3h5",
    toner: "M8 21V7h8v14ZM9 7V3h6v4m-7 5h8",
    serum: "M9 8V5a3 3 0 0 1 6 0v3m-7 0h8v13H8Zm2 7h4",
    cream: "M5 10h14v10H5Zm-1-3h16v3H4Zm4 8h8",
    sunscreen: "M10 11h4l2 9H8ZM12 2v2m5 0-1 2m-8 0L7 4m13 4-2 1M6 9 4 8",
    unknown: "M9 8a3 3 0 1 1 4 3l-1 2m0 4v1",
  };

  const answers = {};
  let current = questions[0].id;
  let busy = false;
  const route = () => questions.filter(item => !item.when || item.when(answers));
  const activeQuestion = () => questions.find(item => item.id === current);
  const statusValue = item => answers[item.id];
  const valid = item => item.optional || Boolean(statusValue(item)?.length);

  function node(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  }

  function updateSteps(stage) {
    const stages = new Set(route().map(item => item.stage));
    stepsList.replaceChildren(...steps.map((label, index) => {
      const step = node("li", "", label);
      if (stage === index + 1) step.setAttribute("aria-current", "step");
      if (stage > index + 1 && stages.has(index + 1)) step.dataset.complete = "";
      if (stage > index + 1 && !stages.has(index + 1)) {
        step.dataset.skipped = "";
        step.setAttribute("aria-label", label + " 생략");
      }
      return step;
    }));
  }

  function pruneAnswers() {
    const available = new Set(route().map(item => item.id));
    for (const key of Object.keys(answers)) {
      if (!available.has(key)) delete answers[key];
    }
  }

  function updateChoice(item, option, on) {
    const previous = answers[item.id] ?? [];
    if (!item.multiple || option.exclusive) {
      answers[item.id] = on ? [option.id] : [];
    } else {
      const compatible = previous.filter(id => id !== option.id && !item.options.find(value => value.id === id)?.exclusive);
      answers[item.id] = on ? [...compatible, option.id] : previous.filter(id => id !== option.id);
    }
    pruneAnswers();
  }

  function makeSvg(markup, viewBox) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", viewBox);
    svg.setAttribute("aria-hidden", "true");
    // Both graphics use fixed internal strings, never survey input.
    svg.innerHTML = markup;
    return svg;
  }

  function makeChoices(item, fieldset, next) {
    const choices = node("div", "survey-options survey-options--" + item.ui);
    const inputs = new Map();
    function sync() {
      const values = answers[item.id] ?? [];
      inputs.forEach((input, id) => { input.checked = values.includes(id); });
      fieldset.querySelectorAll("[data-face-region]").forEach(target => {
        target.setAttribute("aria-pressed", String(values.includes(target.dataset.faceRegion)));
      });
      next.disabled = !valid(item);
      next.textContent = route().at(-1) === item ? "나의 피부 분석 결과 확인하기" : "다음";
    }

    if (item.ui === "face") {
      const map = node("div", "survey-face");
      map.append(makeSvg('<path d="M28 77C23 39 43 15 80 15s57 24 52 62l-5 33c-4 27-24 43-47 51-23-8-43-24-47-51Z"/><path d="M44 68q10-6 20 0m32 0q10-6 20 0M80 74l-5 22h9m-18 22q14 10 28 0"/>', "0 0 160 170"));
      const targets = [["forehead", "48", "24"], ["cheeks", "24", "53"], ["nose", "50", "51"], ["chin", "50", "81"]];
      for (const [id, x, y] of targets) {
        const option = item.options.find(entry => entry.id === id);
        const target = node("button", "survey-face-target", option.label);
        target.type = "button";
        target.dataset.faceRegion = id;
        target.style.setProperty("--x", x + "%");
        target.style.setProperty("--y", y + "%");
        target.addEventListener("click", () => { updateChoice(item, option, !inputs.get(id).checked); sync(); });
        map.append(target);
      }
      fieldset.append(map);
    }
    for (const option of item.options) {
      const label = node("label", "survey-option");
      const input = node("input");
      input.type = item.multiple ? "checkbox" : "radio";
      input.name = item.id;
      input.value = option.id;
      inputs.set(option.id, input);
      const text = node("span", "survey-option-text");
      if (item.ui === "icons") text.append(makeSvg('<path d="' + icons[option.id] + '"/>', "0 0 24 24"));
      text.append(node("span", "", option.label));
      label.append(input, text);
      choices.append(label);
      input.addEventListener("change", () => { updateChoice(item, option, input.checked); sync(); });
    }
    fieldset.append(choices);
    sync();
  }

  function action(label, primary = false) {
    const button = node("button", primary ? "survey-button survey-primary" : "survey-button", label);
    button.type = "button";
    return button;
  }

  function renderQuestion() {
    const item = activeQuestion();
    const sequence = route();
    const index = sequence.indexOf(item);
    const last = index === sequence.length - 1;
    updateSteps(item.stage);
    const card = node("div", "survey-screen");
    const heading = node("h3", "survey-question", item.title);
    heading.tabIndex = -1;
    heading.id = "survey-current-question";
    const fieldset = node("fieldset", "survey-fields");
    fieldset.setAttribute("aria-labelledby", heading.id);
    const next = action(last ? "나의 피부 분석 결과 확인하기" : "다음", true);
    next.disabled = !valid(item);
    const previous = action("이전");
    previous.disabled = index === 0;
    previous.addEventListener("click", () => {
      if (index > 0) navigate(sequence[index - 1].id);
    });
    next.addEventListener("click", () => {
      if (!valid(item)) return;
      const updated = route();
      navigate(updated[updated.indexOf(item) + 1]?.id ?? "report");
    });
    const instruction = item.ui === "text" ? "선택 입력" : item.multiple ? "여러 개 선택 가능" : "하나 선택";
    const caption = node("p", "survey-instruction", instruction);
    card.append(heading, caption, fieldset);
    if (item.ui === "text") {
      const label = node("label", "survey-text-label", "직접 입력");
      const input = node("textarea", "survey-text");
      input.rows = 3;
      input.maxLength = 500;
      input.value = answers[item.id] ?? "";
      label.append(input);
      fieldset.append(label);
      input.addEventListener("input", () => { answers[item.id] = input.value.trim(); });
    } else {
      makeChoices(item, fieldset, next);
    }
    const nav = node("div", "survey-nav");
    nav.append(previous);
    if (item.optional) {
      const skip = action("건너뛰기");
      skip.addEventListener("click", () => {
        if (busy) return;
        delete answers[item.id];
        navigate(last ? "report" : sequence[index + 1].id);
      });
      nav.append(skip);
    }
    nav.append(next);
    body.replaceChildren(card, nav);
    return heading;
  }

  function answerLabel(id) {
    const item = questions.find(entry => entry.id === id);
    const value = answers[id];
    if (!value?.length) return null;
    return item.options ? item.options.filter(option => value.includes(option.id)).map(option => option.label).join(", ") : value;
  }

  function facts(ids) {
    return ids.flatMap(id => {
      const value = answerLabel(id);
      return value ? [{ question: questions.find(item => item.id === id).title, value }] : [];
    });
  }

  function renderReport() {
    updateSteps(6);
    const screen = node("div", "survey-screen survey-report");
    const heading = node("h3", "survey-question", "응답으로 정리한 피부 리포트");
    heading.tabIndex = -1;
    screen.append(heading, node("p", "survey-instruction", "설문 응답 요약입니다. 피부 타입 판정이나 개인 맞춤 추천 결과는 준비 중이에요."));
    const criteria = facts(["product", "cleanser-feel", "leave-on-feel", "avoid", "ingredients"]);
    const details = facts(route().filter(item => item.stage === 2 && !item.id.endsWith("-repeat")).map(item => item.id));
    const areas = [
      ["피부 특성", facts(["experience", "other-experience", "ongoing"])],
      ["관리 방향", facts(["goals", "other-goal"])],
      ["화장품 선택 기준", criteria],
      ["선택 기준의 근거", [...facts(["reaction", "spots-repeat"]), ...details]],
    ];
    const ongoing = answers.ongoing?.includes("yes") ?? false;
    if (ongoing) screen.append(node("p", "survey-notice", "불편함이 지속되거나 반복된다면 새 제품을 선택하기 전에 현재 피부 상태부터 확인해 보세요."));
    for (const [title, entries] of areas) {
      const area = node("section", "survey-report-area");
      area.append(node("h4", "", title));
      if (title === "선택 기준의 근거") {
        area.append(node("p", "", "원하는 제품과 사용감, 피하고 있는 성분에 대한 답변을 선택 기준에 반영했어요. 아래 피부 경험은 기준을 검토할 때 참고할 응답이에요."));
      }
      if (entries.length) {
        const list = node("dl");
        for (const entry of entries) list.append(node("dt", "", entry.question), node("dd", "", entry.value));
        area.append(list);
      } else {
        area.append(node("p", "", "기록된 응답이 없어요."));
      }
      screen.append(area);
    }
    window.truvieSkinAnalysis = {
      version: 1,
      status: "response-summary",
      answers: Object.fromEntries(Object.entries(answers).map(([id, value]) => [id, Array.isArray(value) ? [...value] : value])),
      selectionCriteria: criteria,
      prioritizeSkinReview: ongoing,
    };
    const actions = node("div", "survey-nav");
    const restart = action("설문 다시 진행하기");
    restart.addEventListener("click", () => {
      if (busy) return;
      for (const id of Object.keys(answers)) delete answers[id];
      delete window.truvieSkinAnalysis;
      start();
    });
    const next = node("a", "survey-button survey-primary", "내 피부에 맞는 화장품 확인하기");
    next.href = "#brand-promise";
    next.addEventListener("click", event => {
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const target = document.getElementById("brand-promise");
      if (location.hash !== next.hash) history.pushState(null, "", next.hash);
      target.focus({ preventScroll: true });
      target.scrollIntoView({ behavior: motion.matches ? "instant" : "smooth" });
    });
    actions.append(restart, next);
    body.replaceChildren(screen, actions);
    return heading;
  }

  async function changeView(render) {
    if (busy) return;
    busy = true;
    frame.setAttribute("aria-busy", "true");
    body.inert = true;
    const animated = !motion.matches && typeof body.animate === "function";
    let outgoingHeight;
    if (animated) {
      outgoingHeight = frame.getBoundingClientRect().height;
      await body.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 110, fill: "forwards" }).finished.catch(() => {});
      body.getAnimations().forEach(animation => animation.cancel());
    }
    const heading = render();
    if (animated) {
      const incomingHeight = frame.getBoundingClientRect().height;
      const height = frame.animate([{ height: outgoingHeight + "px" }, { height: incomingHeight + "px" }], { duration: 380, easing: "ease", fill: "none" });
      const fade = body.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 190, easing: "ease-out" });
      await Promise.allSettled([height.finished, fade.finished]);
    }
    body.inert = false;
    frame.removeAttribute("aria-busy");
    busy = false;
    heading.focus({ preventScroll: true });
    const top = heading.getBoundingClientRect().top;
    if (top < 76 || top >= window.innerHeight) {
      window.scrollBy({ top: top - 98, behavior: motion.matches ? "instant" : "smooth" });
    }
  }

  function navigate(id) {
    if (busy) return;
    changeView(() => {
      current = id;
      return id === "report" ? renderReport() : renderQuestion();
    });
  }

  function start() {
    navigate(questions[0].id);
  }

  renderQuestion();
})();
