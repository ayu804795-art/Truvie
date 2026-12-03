(() => {
  const hero = document.querySelector(".hero");
  const cta = hero.querySelector(".hero-cta");
  const loader = document.querySelector(".site-loader");
  const objects = [...hero.querySelectorAll(".hero-water")].map(element => ({
    element, x: 0, y: 0, vx: 0, vy: 0, deformation: 0,
  }));
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const distantPull = 30;
  const waterLimit = 80;
  const buttonRange = 160;
  const buttonLimit = 12;
  const gap = 8;
  const button = { x: 0, y: 0 };
  let pointer;
  let touchId;
  let frame = 0;
  let previousTime = 0;

  function measureRadii() {
    for (const object of objects) {
      object.radius = object.element.offsetWidth / 2;
    }
    schedule();
  }

  function smoothStep(value) {
    const t = Math.max(0, Math.min(1, value));
    return t * t * (3 - 2 * t);
  }

  function attraction(point, center, object) {
    if (!point) return { x: 0, y: 0, deformation: 0 };
    const x = point.x - center.x;
    const y = point.y - center.y;
    const distance = Math.hypot(x, y);
    const distanceFromVisibleCenter = Math.hypot(x - object.x, y - object.y);
    const surfaceDistance = distanceFromVisibleCenter - center.radius;
    const nearby = smoothStep(1 - Math.max(0, surfaceDistance) / 210);
    const depth = smoothStep(1 - distanceFromVisibleCenter / (center.radius + 60));
    const deformation = smoothStep(1 - Math.max(0, surfaceDistance) / 42) * (.38 + .62 * depth);
    const pull = Math.min(distance * .85, distantPull + (waterLimit - distantPull) * nearby);
    return {
      x: distance ? x * pull / distance : 0,
      y: distance ? y * pull / distance : 0,
      deformation,
      limit: nearby === 0 ? distantPull : waterLimit,
    };
  }

  function buttonGoal(point, x, y) {
    if (!point) return { x: 0, y: 0 };
    const dx = point.x - x;
    const dy = point.y - y;
    const distance = Math.hypot(dx, dy);
    if (!distance || distance >= buttonRange) return { x: 0, y: 0 };
    const pull = Math.min(buttonLimit, distance * .26) * Math.min(1, (buttonRange - distance) / 32);
    return { x: dx * pull / distance, y: dy * pull / distance };
  }

  function gatherSlots(centers, rect) {
    const dx = centers[1].x - centers[0].x;
    const dy = centers[1].y - centers[0].y;
    const distance = Math.hypot(dx, dy) || 1;
    const x = dx / distance;
    const y = dy / distance;
    const padding = buttonLimit + 14;
    const support = (Math.abs(x) * rect.width + Math.abs(y) * rect.height) / 2 + padding;
    const cx = (rect.left + rect.right) / 2;
    const cy = (rect.top + rect.bottom) / 2;
    return centers.map((center, i) => {
      const sign = i === 0 ? -1 : 1;
      const reach = support + center.radius;
      return { x: cx + sign * reach * x - center.x, y: cy + sign * reach * y - center.y };
    });
  }

  function keepButtonClear(centers, offsets, slots, rect) {
    const cx = (rect.left + rect.right) / 2;
    const cy = (rect.top + rect.bottom) / 2;
    return offsets.map((offset, index) => {
      const center = centers[index];
      const x = center.x + offset.x - cx;
      const y = center.y + offset.y - cy;
      const nearestX = Math.max(0, Math.abs(x) - rect.width / 2 - buttonLimit);
      const nearestY = Math.max(0, Math.abs(y) - rect.height / 2 - buttonLimit);
      const clearance = center.radius + 4;
      if (Math.hypot(nearestX, nearestY) >= clearance) return offset;

      const slot = slots[index];
      let blocked = 0;
      let safe = 1;
      for (let i = 0; i < 12; i++) {
        const middle = (blocked + safe) / 2;
        const mx = x + (slot.x - offset.x) * middle;
        const my = y + (slot.y - offset.y) * middle;
        const ox = Math.max(0, Math.abs(mx) - rect.width / 2 - buttonLimit);
        const oy = Math.max(0, Math.abs(my) - rect.height / 2 - buttonLimit);
        if (Math.hypot(ox, oy) < clearance) blocked = middle;
        else safe = middle;
      }
      return { x: offset.x + (slot.x - offset.x) * safe, y: offset.y + (slot.y - offset.y) * safe };
    });
  }

  function preserveGap(centers, offsets) {
    const [first, second] = centers;
    const [a, b] = offsets;
    const dx = second.x - first.x;
    const dy = second.y - first.y;
    const clearance = first.radius + second.radius + gap;
    const deltaX = b.x - a.x;
    const deltaY = b.y - a.y;
    const distanceAt = ratio => Math.hypot(dx + deltaX * ratio, dy + deltaY * ratio);
    if (distanceAt(1) >= clearance) return offsets;
    if (distanceAt(0) < clearance) return [{ x: 0, y: 0 }, { x: 0, y: 0 }];

    let safe = 0;
    let blocked = 1;
    for (let pass = 0; pass < 12; pass++) {
      const middle = (safe + blocked) * .5;
      if (distanceAt(middle) >= clearance) safe = middle;
      else blocked = middle;
    }
    return offsets.map(offset => ({ x: offset.x * safe, y: offset.y * safe }));
  }

  function setOffset(object, x, y) {
    object.x = x;
    object.y = y;
    object.element.style.setProperty("--water-magnet-x", x + "px");
    object.element.style.setProperty("--water-magnet-y", y + "px");
  }

  function follow(current, goal, ease) {
    const x = current.x + (goal.x - current.x) * ease;
    const y = current.y + (goal.y - current.y) * ease;
    return Math.hypot(x - goal.x, y - goal.y) < .05 ? goal : { x, y };
  }

  function spring(object, goal, elapsed) {
    const seconds = Math.min(elapsed, 24) / 1000;
    object.vx += ((goal.x - object.x) * 145 - object.vx * 17) * seconds;
    object.vy += ((goal.y - object.y) * 145 - object.vy * 17) * seconds;
    const x = object.x + object.vx * seconds;
    const y = object.y + object.vy * seconds;
    if (Math.hypot(x - goal.x, y - goal.y) < .05 && Math.hypot(object.vx, object.vy) < .6) {
      object.vx = 0;
      object.vy = 0;
      return goal;
    }
    const cap = Math.max(goal.limit ?? waterLimit, Math.hypot(object.x, object.y));
    const distance = Math.hypot(x, y);
    const ratio = distance > cap ? cap / distance : 1;
    return { x: x * ratio, y: y * ratio };
  }

  function setAppearance(object, goal, ease) {
    const value = object.deformation + (goal - object.deformation) * ease;
    object.deformation = Math.abs(value - goal) < .001 ? goal : value;
    const amount = object.deformation;
    object.element.style.setProperty("--water-stretch-x", 1 + amount * .045);
    object.element.style.setProperty("--water-stretch-y", 1 - amount * .028);
    object.element.style.setProperty("--water-brightness", 1 + amount * .16);
  }

  function insideRect(point, rect) {
    return point && point.x >= rect.left && point.x <= rect.right &&
      point.y >= rect.top && point.y <= rect.bottom;
  }

  function tick(time) {
    frame = 0;
    if (hero.classList.contains("is-portal-active")) {
      previousTime = 0;
      return;
    }
    const elapsed = previousTime ? Math.min(time - previousTime, 40) : 16;
    const ease = 1 - Math.exp(-elapsed / 85);
    previousTime = time;
    const bounds = hero.getBoundingClientRect();
    const active = loader.hidden && hero.classList.contains("is-presented") && bounds.bottom > 0 && bounds.top < window.innerHeight;
    const inside = active && insideRect(pointer, bounds);
    const hit = cta.getBoundingClientRect();
    const gathered = active && (Boolean(inside && pointer.mouse && insideRect(pointer, hit)) ||
      cta.matches(":focus-visible"));
    hero.classList.toggle("is-water-gathered", gathered);
    Object.assign(button, follow(button, buttonGoal(inside && pointer.mouse ? pointer : null,
      (hit.left + hit.right) / 2, (hit.top + hit.bottom) / 2), ease));
    cta.style.setProperty("--cta-magnet-x", button.x + "px");
    cta.style.setProperty("--cta-magnet-y", button.y + "px");
    const centers = objects.map(object => {
      const rect = object.element.getBoundingClientRect();
      return { x: (rect.left + rect.right) / 2 - object.x, y: (rect.top + rect.bottom) / 2 - object.y, radius: object.radius * 1.08 };
    });
    const goals = gathered ? gatherSlots(centers, hit) :
      objects.map((object, index) => attraction(inside ? pointer : null, centers[index], object));
    const candidates = objects.map((object, index) => {
      const goal = goals[index];
      setAppearance(object, goal.deformation ?? 0, ease);
      if (!gathered) return spring(object, goal, elapsed);
      object.vx = 0;
      object.vy = 0;
      return follow(object, goal, 1 - Math.exp(-elapsed / 180));
    });
    const clear = gathered ? keepButtonClear(centers, candidates, goals, hit) : candidates;
    const collisionCenters = centers.map(center => ({ ...center, radius: center.radius * 1.045 }));
    preserveGap(collisionCenters, clear).forEach(({ x, y }, index) => {
      const object = objects[index];
      if (x !== clear[index].x || y !== clear[index].y) {
        object.vx = 0;
        object.vy = 0;
      }
      setOffset(object, x, y);
    });

    if (gathered || button.x || button.y || objects.some((object, i) =>
      object.x || object.y || object.vx || object.vy || object.deformation ||
      goals[i].x || goals[i].y || goals[i].deformation)) schedule();
    else previousTime = 0;
  }

  function schedule() {
    if (!motion.matches && !frame && !hero.classList.contains("is-portal-active")) frame = requestAnimationFrame(tick);
  }

  function point(event) {
    if (motion.matches || hero.classList.contains("is-portal-active")) return;
    pointer = { x: event.clientX, y: event.clientY, mouse: event.pointerType === "mouse" };
    schedule();
  }

  function release() {
    pointer = undefined;
    touchId = undefined;
    schedule();
  }

  document.addEventListener("pointermove", event => {
    if (event.pointerType === "mouse" || event.pointerId === touchId) point(event);
  }, { passive: true });
  document.addEventListener("pointerdown", event => {
    if (event.pointerType !== "touch" || !event.isPrimary || motion.matches) return;
    touchId = event.pointerId;
    point(event);
  }, { passive: true });
  for (const type of ["pointerup", "pointercancel"]) {
    document.addEventListener(type, event => {
      if (event.pointerId !== touchId) return;
      release();
    }, { passive: true });
  }
  cta.addEventListener("focus", schedule);
  cta.addEventListener("blur", schedule);
  document.documentElement.addEventListener("pointerleave", release);
  window.addEventListener("blur", release);
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", measureRadii);
  new MutationObserver(schedule).observe(loader, { attributeFilter: ["hidden"] });
  motion.addEventListener("change", () => {
    release();
    if (!motion.matches) return;
    reset();
  });
  hero.addEventListener("truvie:portal-end", reset);

  function reset() {
    pointer = undefined;
    touchId = undefined;
    cancelAnimationFrame(frame);
    frame = 0;
    previousTime = 0;
    hero.classList.remove("is-water-gathered");
    Object.assign(button, { x: 0, y: 0 });
    cta.style.removeProperty("--cta-magnet-x");
    cta.style.removeProperty("--cta-magnet-y");
    objects.forEach(object => {
      object.vx = 0;
      object.vy = 0;
      setOffset(object, 0, 0);
      setAppearance(object, 0, 1);
    });
  }
  measureRadii();
})();
