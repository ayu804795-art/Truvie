(() => {
  const canvas = document.querySelector(".concern-room");
  const section = canvas.closest(".perspective");
  const content = section.querySelector(".question-layout");
  const hero = document.querySelector(".hero");
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false, powerPreference: "low-power" });
  if (!gl) return;

  const vertex = `
    attribute vec2 position;
    void main() { gl_Position = vec4(position, 0.0, 1.0); }
  `;
  const fragment = `
    precision highp float;
    uniform vec2 resolution;
    uniform vec3 cameraMove;
    uniform vec2 glassMove;
    uniform float contentBoundary;
    uniform float entryProgress;
    uniform float pillarLook;
    const float focalLength = 1.86;

    vec2 boxInterval(vec3 origin, vec3 ray, vec3 halfSize) {
      vec3 inverse = sign(ray + 0.000001) / max(abs(ray), vec3(0.00001));
      vec3 first = (-halfSize - origin) * inverse;
      vec3 last = (halfSize - origin) * inverse;
      vec3 nearFace = min(first, last);
      vec3 farFace = max(first, last);
      return vec2(max(max(nearFace.x, nearFace.y), nearFace.z), min(min(farFace.x, farFace.y), farFace.z));
    }

    vec3 boxNormal(vec3 p, vec3 halfSize) {
      vec3 q = abs(p) / halfSize;
      if (q.x > max(q.y, q.z)) return vec3(sign(p.x), 0.0, 0.0);
      if (q.y > q.z) return vec3(0.0, sign(p.y), 0.0);
      return vec3(0.0, 0.0, sign(p.z));
    }

    void opaqueBox(vec3 origin, vec3 ray, vec3 center, vec3 size, float material,
                   inout float distanceToHit, inout vec3 normal, inout float surface) {
      vec2 hit = boxInterval(origin - center, ray, size);
      if (hit.x > 0.0 && hit.x < hit.y && hit.x < distanceToHit) {
        distanceToHit = hit.x;
        normal = boxNormal(origin + ray * hit.x - center, size);
        surface = material;
      }
    }

    vec3 room(vec3 origin, vec3 ray) {
      vec3 roomCenter = vec3(0.0, 3.0, -0.9);
      vec3 roomSize = vec3(8.8, 3.0, 7.5);
      float t = boxInterval(origin - roomCenter, ray, roomSize).y;
      if (t < 0.0) return vec3(0.045, 0.075, 0.11);
      vec3 n = -boxNormal(origin + t * ray - roomCenter, roomSize);
      float surface = 0.0;

      // The rear wall and full-height side returns leave the central bay unobstructed.
      opaqueBox(origin, ray, vec3(-8.47, 3.0, -5.75), vec3(.43, 3.0, 1.95), 1.0, t, n, surface);
      opaqueBox(origin, ray, vec3(8.40, 3.0, -5.12), vec3(.46, 3.0, 2.27), 1.0, t, n, surface);
      // Near architectural jambs move out of the peripheral view as the camera enters.
      float aspect = resolution.x / resolution.y;
      float horizontalFit = max(1.0, .48 / aspect);
      float frameInner = horizontalFit * mix(contentBoundary, aspect, .69) / focalLength;
      float frameWidth = clamp((aspect - contentBoundary) * horizontalFit * .97, .014, .32);
      opaqueBox(origin, ray, vec3(-frameInner * 3.91 - frameWidth, 3.0, 1.55), vec3(frameWidth, 3.0, .23), 2.0, t, n, surface);
      opaqueBox(origin, ray, vec3(frameInner * 4.15 + frameWidth, 3.0, 1.34), vec3(frameWidth, 3.0, .26), 2.0, t, n, surface);

      vec3 p = origin + ray * t;
      vec3 wall = vec3(28.0, 48.0, 64.0) / 255.0;
      vec3 material = wall;
      if (n.y > .5) material = vec3(16.0, 30.0, 43.0) / 255.0;
      if (n.y < -.5) material = mix(wall, vec3(41.0, 63.0, 80.0) / 255.0, .30);
      if (surface == 1.0) material *= .91;
      if (surface == 2.0) material = mix(wall, vec3(.070, .117, .16), .74);

      float sideDistance = max(0.0, 8.8 - abs(p.x));
      float upperJoint = max(0.0, 6.0 - p.y);
      float sideCove = exp(-upperJoint * .85 - sideDistance * .46);
      float rearCove = exp(-upperJoint * .90 - max(0.0, p.z + 8.4) * .65);
      float indirect = max(sideCove * .87, rearCove * .51);
      float grain = sin(dot(p, vec3(12.0, 23.0, 17.0))) * sin(dot(p, vec3(21.0, -17.0, 8.0)));
      vec3 color = material + vec3(.046, .056, .071) * indirect + grain * .003;
      if (n.y > .5) {
        float floorBounce = exp(-pow((abs(p.x) - 6.2) * .34, 2.0) - pow((p.z + 4.0) * .18, 2.0));
        color += vec3(.023, .034, .042) * floorBounce;
      }
      return color;
    }

    mat3 yaw(float angle) {
      float c = cos(angle);
      float s = sin(angle);
      return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c);
    }

    struct GlassHit {
      float entry;
      vec3 center;
      vec3 halfSize;
      float angle;
    };

    void pane(vec3 origin, vec3 ray, vec3 center, vec3 size, float angle, inout GlassHit hit) {
      mat3 local = yaw(-angle);
      vec2 interval = boxInterval(local * (origin - center), local * ray, size);
      if (interval.x > 0.001 && interval.x < interval.y && interval.x < hit.entry) {
        hit = GlassHit(interval.x, center, size, angle);
      }
    }

    GlassHit findGlass(vec3 origin, vec3 ray) {
      GlassHit hit = GlassHit(500.0, vec3(0.0), vec3(0.0), 0.0);
      float turn = glassMove.x;
      float depth = glassMove.y;
      float aspect = resolution.x / resolution.y;
      float horizontalFit = max(1.0, .48 / aspect);
      float margin = max(0.0, aspect - contentBoundary) * horizontalFit;
      float edge = aspect * horizontalFit;
      float aperture = smoothstep(.10, .94, entryProgress);
      float anchor = (edge - margin * .36) / focalLength;
      float opening = margin * mix(-.65, .14, aperture);
      float hinge = mix(.12, 0.0, aperture);
      pane(origin, ray, vec3(anchor * 6.40 + opening, 2.30, -1.10 + depth), vec3(margin * 2.15, 2.28, .14), -.19 + turn - hinge, hit);
      pane(origin, ray, vec3(anchor * 7.36 + .13, 2.77, -2.06 + depth), vec3(margin * 2.60, 2.74, .17), -.07 + turn, hit);
      pane(origin, ray, vec3(-anchor * 6.18 - .12 - opening, 2.00, -.88 + depth), vec3(margin * 1.85, 1.99, .13), .17 + turn + hinge * .74, hit);
      return hit;
    }

    float throughGlass(inout vec3 origin, inout vec3 ray, GlassHit hit, out vec3 reflection) {
      mat3 local = yaw(-hit.angle);
      mat3 world = yaw(hit.angle);
      vec3 point = origin + hit.entry * ray;
      vec3 p = local * (point - hit.center);
      vec3 normal = boxNormal(p, hit.halfSize);
      vec3 reflected = reflect(ray, world * normal);
      float angle = 1.0 - abs(dot(normal, local * ray));
      vec3 incoming = refract(local * ray, normal, 1.0 / 1.48);
      vec3 inside = p + incoming * .003;
      float exitDistance = boxInterval(inside, incoming, hit.halfSize).y;
      vec3 exitPoint = inside + incoming * exitDistance;
      vec3 outside = refract(incoming, -boxNormal(exitPoint, hit.halfSize), 1.48);
      if (dot(outside, outside) < .01) outside = local * ray;
      origin = hit.center + world * (exitPoint + outside * .006);
      ray = world * outside;

      float edgeDistance = min(hit.halfSize.x - abs(p.x), hit.halfSize.y - abs(p.y));
      float bevel = 1.0 - smoothstep(.004, .040, edgeDistance);
      vec3 tint = vec3(144.0, 178.0, 199.0) / 255.0;
      reflection = mix(room(point + reflected * .006, reflected), tint, .20 + bevel * .14);
      return clamp(.15 + .48 * pow(angle, 4.0) + bevel * .30, 0.0, .82);
    }

    void main() {
      vec2 screen = (2.0 * gl_FragCoord.xy - resolution) / resolution.y;
      float edgeDistance = abs(screen.x) - contentBoundary;
      screen.x *= max(1.0, .48 * resolution.y / resolution.x);
      vec3 origin = vec3(0.0, 1.86, 5.30) + cameraMove;
      vec3 ray = yaw(-pillarLook * .019) * normalize(vec3(screen.x, screen.y - .055, -focalLength));
      vec3 opaque = room(origin, ray);
      vec3 color = opaque;
      vec3 reflectedFront = vec3(0.0);
      vec3 reflectedRear = vec3(0.0);
      float front = 0.0;
      float rear = 0.0;
      // Trace glass only outside the measured content width, including on narrow viewports.
      if (edgeDistance > .0) {
        GlassHit first = findGlass(origin, ray);
        if (first.entry < 499.0) {
          front = throughGlass(origin, ray, first, reflectedFront);
          GlassHit second = findGlass(origin, ray);
          if (second.entry < 499.0) rear = throughGlass(origin, ray, second, reflectedRear);
          vec3 glass = mix(mix(room(origin, ray), reflectedRear, rear), reflectedFront, front);
          color = mix(opaque, glass, smoothstep(0.0, .035, edgeDistance));
        }
      }
      float readingArea = 1.0 - smoothstep(-.36, .015, edgeDistance);
      color = mix(color, vec3(.091, .139, .185), readingArea * .67);
      gl_FragColor = vec4(color, 1.0);
    }
  `;

  function compile(type, code) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
    console.warn("TRUVIE room shader:", gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }

  const vertexShader = compile(gl.VERTEX_SHADER, vertex);
  const fragmentShader = compile(gl.FRAGMENT_SHADER, fragment);
  if (!vertexShader || !fragmentShader) return;
  const program = gl.createProgram();
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  gl.deleteShader(vertexShader);
  gl.deleteShader(fragmentShader);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const resolution = gl.getUniformLocation(program, "resolution");
  const cameraMove = gl.getUniformLocation(program, "cameraMove");
  const glassMove = gl.getUniformLocation(program, "glassMove");
  const contentBoundary = gl.getUniformLocation(program, "contentBoundary");
  const entryProgress = gl.getUniformLocation(program, "entryProgress");
  const pillarLook = gl.getUniformLocation(program, "pillarLook");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const mouse = matchMedia("(hover: hover) and (pointer: fine)");
  let inView = false;
  let portalShowing = false;
  let firstEntry;
  let frame = 0;
  let lastTime = 0;
  let pointerX = 0;
  let pointerY = 0;
  let selectedTurn = 0;
  let viewX = 0;
  let viewY = 0;
  let viewDepth = 0;
  let paneDepth = 0;
  let paneTurn = 0;
  let pillarHover = 0;
  let pillarClick = 0;
  let pillarClickUntil = 0;
  let pillarView = 0;

  function schedule() {
    if (inView && !frame && !document.hidden) frame = requestAnimationFrame(draw);
  }

  function paintRoom(bounds, approach) {
    // Keep the moving ray-traced background light enough to render alongside the foreground.
    const scale = Math.min(1, 760 / bounds.width, 480 / bounds.height);
    const width = Math.max(1, Math.round(bounds.width * scale));
    const height = Math.max(1, Math.round(bounds.height * scale));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
    gl.uniform2f(resolution, width, height);
    gl.uniform1f(contentBoundary, content.getBoundingClientRect().width / bounds.height);
    gl.uniform1f(entryProgress, approach);
    gl.uniform3f(cameraMove, viewX + pillarView * .13, viewY, viewDepth - .82 * approach);
    gl.uniform1f(pillarLook, pillarView);
    gl.uniform2f(glassMove, paneTurn, paneDepth);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function draw(now) {
    frame = 0;
    if (!inView || document.hidden || portalShowing) return;
    if (now - lastTime < 15) {
      schedule();
      return;
    }
    const bounds = section.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const visibleHeight = Math.min(bounds.bottom, window.innerHeight) - Math.max(0, bounds.top);
    if (visibleHeight >= Math.min(bounds.height, window.innerHeight) * .48) firstEntry ??= now;
    const motion = !reducedMotion.matches;
    const travel = motion && firstEntry !== undefined ? Math.max(0, Math.min(1, (now - firstEntry) / 1280)) : Number(!motion);
    const approach = travel * travel * (3 - 2 * travel);
    const progress = motion ? Math.max(-1, Math.min(1, -bounds.top / bounds.height)) : 0;
    const elapsed = Math.min(75, now - (lastTime || now - 16));
    const damping = motion ? 1 - Math.exp(-elapsed / 155) : 1;
    const settle = motion ? Math.max(0, (approach - .66) / .34) : 0;
    const nextX = pointerX * .075 * settle;
    const nextY = pointerY * .045 * settle;
    const nextDepth = progress * -.16 * settle;
    const nextPaneDepth = progress * .35 * settle;
    const nextTurn = (pointerX * .025 + selectedTurn) * settle;
    const clickActive = motion && now < pillarClickUntil;
    const nextPillar = (clickActive ? pillarClick * 1.55 : pillarHover) * settle;
    viewX += (nextX - viewX) * damping;
    viewY += (nextY - viewY) * damping;
    viewDepth += (nextDepth - viewDepth) * damping;
    paneDepth += (nextPaneDepth - paneDepth) * damping;
    paneTurn += (nextTurn - paneTurn) * damping;
    pillarView += (nextPillar - pillarView) * (motion ? 1 - Math.exp(-elapsed / 490) : 1);
    lastTime = now;

    paintRoom(bounds, approach);
    if (clickActive || (firstEntry !== undefined && travel < 1) || Math.max(Math.abs(viewX - nextX), Math.abs(viewY - nextY),
      Math.abs(viewDepth - nextDepth), Math.abs(paneDepth - nextPaneDepth), Math.abs(paneTurn - nextTurn), Math.abs(pillarView - nextPillar)) > .001) schedule();
  }

  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    schedule();
  });
  observer.observe(section);
  section.addEventListener("truvie:scroll-room-reset", () => {
    firstEntry = undefined;
    schedule();
  });
  section.addEventListener("truvie:portal-entry", () => {
    firstEntry = undefined;
    pointerX = pointerY = selectedTurn = 0;
    viewX = viewY = viewDepth = paneDepth = paneTurn = 0;
    pillarHover = pillarClick = pillarClickUntil = pillarView = 0;
  });
  section.addEventListener("truvie:room-preview", event => {
    const preview = event.detail;
    const bounds = section.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    portalShowing = true;
    paintRoom(bounds, 0);
    preview.width = canvas.width;
    preview.height = canvas.height;
    preview.getContext("2d")?.drawImage(canvas, 0, 0);
  });
  hero?.addEventListener("truvie:portal-end", () => {
    portalShowing = false;
    schedule();
  });
  new ResizeObserver(schedule).observe(section);
  window.addEventListener("scroll", schedule, { passive: true });
  document.addEventListener("visibilitychange", schedule);
  reducedMotion.addEventListener("change", schedule);

  function pillarProximity(event, bounds) {
    const y = (event.clientY - bounds.top) / bounds.height;
    if (y < .09 || y > .92) return 0;
    const { left, right } = content.getBoundingClientRect();
    const x = event.clientX;
    if (x < left) return -Math.min(1, (left - x) / 32);
    if (x > right) return Math.min(1, (x - right) / 32);
    return 0;
  }

  section.addEventListener("pointermove", event => {
    if (event.pointerType !== "mouse" || !mouse.matches || reducedMotion.matches) return;
    const bounds = section.getBoundingClientRect();
    pointerX = 2 * (event.clientX - bounds.left) / bounds.width - 1;
    pointerY = 1 - 2 * (event.clientY - bounds.top) / bounds.height;
    pillarHover = pillarProximity(event, bounds);
    if (Math.sign(pillarHover) !== Math.sign(pillarClick)) pillarClickUntil = 0;
    schedule();
  }, { passive: true });
  section.addEventListener("pointerleave", () => {
    pointerX = 0;
    pointerY = 0;
    pillarHover = 0;
    pillarClickUntil = 0;
    schedule();
  });
  section.addEventListener("click", event => {
    if (reducedMotion.matches) return;
    const choice = event.target.closest(".concern-choice");
    if (!choice) {
      if (!event.detail || event.target.closest("a, button, input, textarea, select")) return;
      const side = pillarProximity(event, section.getBoundingClientRect());
      if (!side) return;
      pillarClick = Math.sign(side);
      pillarClickUntil = performance.now() + 1150;
      schedule();
      return;
    }
    const choices = [...section.querySelectorAll(".concern-choice")];
    selectedTurn = choice.getAttribute("aria-pressed") === "true" ? (choices.indexOf(choice) - 1.5) * .009 : 0;
    schedule();
  });
})();
