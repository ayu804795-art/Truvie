(() => {
  const canvas = document.querySelector(".concern-room");
  const section = canvas.closest(".perspective");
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
    uniform float entryProgress;
    const float focalLength = 1.47;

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

    float glassAnchor() {
      return clamp(resolution.x / resolution.y * 1.48, .67, 2.65);
    }

    float glassSpan() {
      return clamp(resolution.x / resolution.y * .32 + .22, .39, .80);
    }

    vec2 glassFootprint(vec2 point, vec2 center, float angle, float span) {
      vec2 offset = point - center;
      float c = cos(angle), s = sin(angle);
      vec2 local = vec2(c * offset.x - s * offset.y, s * offset.x + c * offset.y);
      float distanceToPane = length(vec2(max(abs(local.x) - span, 0.0), local.y));
      float contact = exp(-distanceToPane * 13.0);
      float reflection = exp(-distanceToPane * 1.30) * exp(-abs(local.x) * .42);
      return vec2(contact, reflection);
    }

    float openingEdge(vec3 point) {
      return max(abs(point.x - .48) - 3.83, point.y - 4.40);
    }

    vec3 innerRoom(vec3 origin, vec3 ray) {
      vec3 center = vec3(.75, 3.22, -15.90);
      vec3 size = vec3(10.20, 3.22, 7.65);
      float travel = boxInterval(origin - center, ray, size).y;
      vec3 p = origin + max(0.0, travel) * ray;
      vec3 normal = -boxNormal(p - center, size);
      float falloff = exp(-pow((p.x - 2.4) * .17, 2.0));
      float diffuse = exp(-pow((p.y - 3.05) * .47, 2.0));
      vec3 color = vec3(.402, .480, .528);
      if (normal.y > .5) {
        float wash = exp(-pow((p.z + 18.4) * .14, 2.0));
        float depth = smoothstep(0.0, 12.0, -p.z - 8.70);
        color = mix(vec3(.270, .356, .419), vec3(.309, .402, .456) + wash * falloff * vec3(.085, .12, .14), depth);
      } else if (normal.y < -.5) {
        color += vec3(.12, .15, .17) * falloff * exp(-pow((p.z + 18.0) * .16, 2.0));
      } else {
        float divisions = 1.0 - smoothstep(.028, .068, abs(fract((p.x - .5) / 2.2 + .5) - .5));
        color += vec3(.148, .177, .189) * falloff * diffuse - divisions * .013;
      }
      return mix(color, vec3(.55, .64, .70), min(.14, travel * .010));
    }

    vec3 room(vec3 origin, vec3 ray) {
      vec3 center = vec3(0.0, 2.92, -.35);
      vec3 size = vec3(7.60, 2.92, 8.35);
      float t = boxInterval(origin - center, ray, size).y;
      if (t < 0.0) return vec3(.12, .18, .24);
      vec3 n = -boxNormal(origin + t * ray - center, size);
      vec3 p = origin + ray * t;
      vec3 steel = vec3(.46, .535, .585);
      float grain = fract(sin(dot(floor(p * 92.0), vec3(12.9898, 31.47, 78.233))) * 43758.5453) - .5;
      float pixel = max(.008, t * 1.2 / resolution.y);
      vec3 color = steel;
      if (n.y > .5) {
        // The satin floor catches a broad reflection of the concealed wall coves.
        vec3 reflected = reflect(ray, n);
        float ceilingTravel = 5.84 / max(.01, reflected.y);
        vec2 lightHit = p.xz + reflected.xz * ceilingTravel;
        float reflectedCove = exp(-pow((abs(lightHit.x) - 6.20) * .47, 2.0))
          * exp(-pow((lightHit.y + 5.8) * .083, 2.0));
        float cove = exp(-(7.60 - abs(p.x)) * .65);
        float seam = 1.0 - smoothstep(.004, .014 + pixel * .35, abs(fract(p.x / 2.4 + .5) - .5));
        color = mix(vec3(.244, .328, .389), steel, cove * .42)
          + vec3(.13, .177, .193) * reflectedCove * pow(1.0 - max(0.0, ray.y * -1.0), 2.0)
          - seam * .012;
        float thresholdSpill = exp(-pow((p.x - .75) * .37, 2.0)) * exp(-max(0.0, p.z + 8.70) * .22);
        vec2 leftFoot = glassFootprint(p.xz, vec2(-glassAnchor() - .27, 2.62), .52, glassSpan());
        vec2 rightFoot = glassFootprint(p.xz, vec2(glassAnchor() + .33, 2.22), -.50, glassSpan() + .09);
        vec2 floorDetail = max(leftFoot, rightFoot);
        float grazing = pow(1.0 - clamp(-ray.y, 0.0, 1.0), 2.0);
        color += vec3(.057, .075, .086) * thresholdSpill
          + vec3(.021, .033, .045) * floorDetail.y * grazing - floorDetail.x * .024;
        color -= exp(-(7.60 - abs(p.x)) * 4.6) * .036;
      } else if (n.y < -.5) {
        // Conceal the source at the ceiling joint and light the ceiling by reflected falloff.
        float wallWash = exp(-(7.60 - abs(p.x)) * .93);
        float rearWash = exp(-max(0.0, p.z + 8.70) * .58);
        color = steel * .72 + vec3(.19, .24, .28) * wallWash + vec3(.07, .10, .13) * rearWash;
      } else if (n.z > .5) {
        float edge = openingEdge(p);
        float highWash = exp(-(5.84 - p.y) * .93);
        float bounce = exp(-pow((p.x - .75) * .31, 2.0) - pow((p.y - 3.52) * .36, 2.0));
        vec3 wall = steel * .74 + vec3(.11, .14, .17) * highWash
          + vec3(.045, .055, .064) * bounce;
        if (edge < pixel && ray.z < -.001) {
          vec3 passing = innerRoom(p + ray * .06, ray);
          float openingLight = 1.0 - smoothstep(-.72, pixel, edge);
          color = mix(wall, passing, openingLight * .67);
        } else {
          color = wall;
        }
      } else {
        float joint = 1.0 - smoothstep(.007, .018 + pixel * .35, abs(fract(p.z / 2.4 + .5) - .5));
        float cove = exp(-(5.84 - p.y) * 1.27);
        float skirting = exp(-abs(p.y - .13) * 7.5);
        color = steel * (.73 + cove * .52) + vec3(.17, .23, .28) * cove
          + vec3(.052, .081, .105) * skirting - joint * .022;
      }
      float haze = n.y > .5 ? min(.105, t * .008) : min(.19, t * .012);
      return mix(color + grain * .009, vec3(.512, .602, .650), haze);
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
      float edge = glassAnchor();
      float span = glassSpan();
      // Full-height optical glass on each side, with unequal setbacks and a free walk-through.
      pane(origin, ray, vec3(-edge - .27, 1.92, 2.62), vec3(span, 1.91, .075), .52, hit);
      pane(origin, ray, vec3(edge + .33, 1.92, 2.22), vec3(span + .09, 1.91, .084), -.50, hit);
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
      float footprint = max(.004, hit.entry / resolution.y);
      float bevel = 1.0 - smoothstep(footprint, .018 + footprint, edgeDistance);
      float polish = abs(normal.z) < .5 ? .16 : 0.0;
      float opticalLength = clamp(exitDistance, .0, .55);
      vec3 tint = vec3(.63, .77, .85);
      reflection = mix(room(point + reflected * .006, reflected), tint, .055 + bevel * .12);
      return clamp(.026 + .39 * pow(angle, 5.0) + bevel * .13 + polish + opticalLength * .045, 0.0, .52);
    }

    void main() {
      vec2 screen = (2.0 * gl_FragCoord.xy - resolution) / resolution.y;
      vec3 origin = vec3(-.14, 1.67, 6.42 - 1.47 * entryProgress);
      vec3 ray = normalize(vec3(screen.x + .035, screen.y - .052, -focalLength));
      GlassHit glass = findGlass(origin, ray);
      vec3 color;
      if (glass.entry < 499.0) {
        vec3 reflected;
        float strength = throughGlass(origin, ray, glass, reflected);
        color = mix(room(origin, ray), reflected, strength);
      } else {
        color = room(origin, ray);
      }
      float floorShade = smoothstep(.15, .95, -screen.y);
      gl_FragColor = vec4(clamp(color - .055 * floorShade, 0.0, 1.0), 1.0);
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
  const entryProgress = gl.getUniformLocation(program, "entryProgress");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let inView = false;
  let portalShowing = false;

  let frame = 0;
  let lastTime = 0;
  let approach = 0;

  function schedule() {
    if (inView && !frame && !document.hidden) frame = requestAnimationFrame(draw);
  }

  function paintRoom(bounds, approach) {
    // Keep the moving ray-traced background light enough to render alongside the foreground.
    const scale = Math.min(1, 940 / bounds.width, 660 / bounds.height);
    const width = Math.max(1, Math.round(bounds.width * scale));
    const height = Math.max(1, Math.round(bounds.height * scale));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
    gl.uniform2f(resolution, width, height);
    gl.uniform1f(entryProgress, approach);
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
    const motion = !reducedMotion.matches;
    const travel = motion ? Math.max(0, Math.min(1, visibleHeight / (Math.min(bounds.height, innerHeight) * .62))) : 1;
    const target = travel * travel * (3 - 2 * travel);
    const elapsed = Math.min(75, now - (lastTime || now - 16));
    const damping = motion ? 1 - Math.exp(-elapsed / 290) : 1;
    approach += (target - approach) * damping;
    if (Math.abs(approach - target) < .004) approach = target;
    lastTime = now;
    paintRoom(canvas.getBoundingClientRect(), approach);
    if (approach !== target) schedule();
  }

  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    schedule();
  });
  observer.observe(section);
  section.addEventListener("truvie:portal-entry", () => { approach = 0; });
  section.addEventListener("truvie:room-preview", event => {
    const preview = event.detail;
    const bounds = canvas.getBoundingClientRect();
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

})();
