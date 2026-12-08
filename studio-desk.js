(() => {
  const section = document.querySelector(".skin-studio");
  const canvas = section.querySelector(".studio-desk-scene");
  const field = section.querySelector("#studio-concern");
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false, powerPreference: "low-power" });
  if (!gl) return;

  const vertex = `
    attribute vec2 position;
    void main() { gl_Position = vec4(position, 0.0, 1.0); }
  `;
  const fragment = `
    precision highp float;
    uniform vec2 resolution;
    uniform float viewHeight;
    uniform vec3 eyeOffset;
    uniform float gaze;
    uniform float writing;

    vec2 slab(vec3 o, vec3 d, vec3 halfSize) {
      vec3 inv = sign(d + .000001) / max(abs(d), vec3(.00001));
      vec3 nearSide = (-halfSize - o) * inv;
      vec3 farSide = (halfSize - o) * inv;
      vec3 lo = min(nearSide, farSide);
      vec3 hi = max(nearSide, farSide);
      return vec2(max(max(lo.x, lo.y), lo.z), min(min(hi.x, hi.y), hi.z));
    }

    vec3 normalAt(vec3 p, vec3 size) {
      vec3 q = abs(p) / size;
      if (q.x > max(q.y, q.z)) return vec3(sign(p.x), 0., 0.);
      if (q.y > q.z) return vec3(0., sign(p.y), 0.);
      return vec3(0., 0., sign(p.z));
    }

    void solid(vec3 o, vec3 d, vec3 center, vec3 size, float kind,
        inout float closest, inout vec3 normal, inout float material) {
      vec2 hit = slab(o - center, d, size);
      if (hit.x > 0. && hit.y > hit.x && hit.x < closest) {
        closest = hit.x;
        normal = normalAt(o + d * closest - center, size);
        material = kind;
      }
    }

    vec3 interior(vec3 o, vec3 d, out float distanceToSurface) {
      vec3 room = vec3(6.4, 2.35, 7.6);
      vec3 center = vec3(0., 2.35, -1.3);
      float t = slab(o - center, d, room).y;
      vec3 n = -normalAt(o + d * t - center, room);
      float material = 0.;
      // The writing surface and its thick edge are a single solid desk.
      solid(o, d, vec3(0., .76, .68), vec3(4.1, .072, 2.35), 1., t, n, material);
      solid(o, d, vec3(0., .50, 2.80), vec3(4.01, .19, .105), 2., t, n, material);
      solid(o, d, vec3(-5.6, 2.30, -6.3), vec3(.46, 2.30, 1.5), 3., t, n, material);
      distanceToSurface = t;
      vec3 p = o + d * t;
      if (material == 1.) {
        float pool = exp(-.11 * pow(p.x + .75, 2.) - .31 * pow(p.z - 1., 2.));
        float reflection = exp(-.75 * pow(p.x - 2.6, 2.) - .39 * pow(p.z + .4, 2.));
        float grain = sin(p.x * 30. + p.z * 13.) * sin(p.z * 18. - p.x * 15.) * .003;
        return n.y > .5 ? vec3(.139, .199, .247) + pool * vec3(.090, .095, .090)
          + reflection * vec3(.042, .063, .082) + grain + writing * pool * .022
          : vec3(.075, .116, .151);
      }
      if (material == 2.) return vec3(.048, .080, .109);
      vec3 base = vec3(.073, .118, .158);
      if (n.y > .5) base *= .78;
      if (n.y < -.5) base *= .92;
      float warmWall = exp(-.49 * pow(p.x + 4.8, 2.) - .42 * pow(p.y - 2.1, 2.));
      float coolWall = exp(-.32 * pow(p.x - 4.7, 2.) - .25 * pow(p.y - 2.4, 2.));
      return base + warmWall * vec3(.17, .132, .087) + coolWall * vec3(.075, .112, .145);
    }

    void glassHit(vec3 o, vec3 d, vec3 center, vec3 size, inout float t, inout vec3 hitCenter, inout vec3 hitSize) {
      vec2 hit = slab(o - center, d, size);
      if (hit.x > .001 && hit.x < hit.y && hit.x < t) {
        t = hit.x;
        hitCenter = center;
        hitSize = size;
      }
    }

    void testTube(vec3 o, vec3 d, vec3 base, float height, vec3 liquid,
        inout float closest, inout vec3 color) {
      vec3 p = o - base;
      float radius = .047;
      float a = dot(d.xz, d.xz);
      float b = dot(p.xz, d.xz);
      float c = dot(p.xz, p.xz) - radius * radius;
      float discriminant = b * b - a * c;
      if (discriminant <= 0. || a < .0001) return;
      float t = (-b - sqrt(discriminant)) / a;
      vec3 hit = p + d * t;
      if (t > 0. && t < closest && hit.y >= 0. && hit.y <= height) {
        vec2 normal = normalize(hit.xz);
        float edge = pow(1. - abs(dot(normal, normalize(d.xz))), 2.);
        float highlight = pow(max(dot(normal, normalize(vec2(-.6, .8))), 0.), 14.);
        float rim = smoothstep(height - .018, height - .006, hit.y);
        float fill = 1. - smoothstep(height * .26, height * .26 + .008, hit.y);
        color = mix(color, liquid, .04 + .20 * fill);
        color += vec3(.37, .47, .51) * (.50 * edge + .50 * highlight + .55 * rim);
        closest = t;
      }
      float mouth = (height - p.y) / (d.y - .00001);
      if (mouth > 0. && mouth < closest) {
        float ring = length((p + d * mouth).xz);
        if (ring >= radius - .014 && ring <= radius) {
          color = mix(color, vec3(.60, .74, .81), .72);
          closest = mouth;
        }
      }
    }

    void main() {
      vec2 uv = (2. * (gl_FragCoord.xy - vec2(resolution.x * .5, resolution.y)) + vec2(0., viewHeight)) / viewHeight;
      float portrait = 1. - smoothstep(.48, .9, resolution.x / viewHeight);
      uv.x *= max(1., .58 * viewHeight / resolution.x);
      vec3 o = vec3(0., 1.47, 4.38) + eyeOffset;
      vec3 d = normalize(vec3(uv.x, uv.y - .29, -1.78));
      d.yz = mat2(cos(gaze), sin(gaze), -sin(gaze), cos(gaze)) * d.yz;
      float t;
      vec3 color = interior(o, d, t);
      float glassDistance = t;
      vec3 center;
      vec3 size;
      // Architectural panes sit behind the writing area.
      if (abs(uv.x) > .45 + (1. - portrait) * .25) {
        glassHit(o, d, vec3(4.02 - portrait * 1.8, 2.13, -2.6), vec3(.71, 2.12, .10), glassDistance, center, size);
        glassHit(o, d, vec3(4.72 - portrait * 1.8, 2.25, -3.25), vec3(.80, 2.24, .13), glassDistance, center, size);
      }
      float rackX = -2.32 + portrait * 1.37;
      float rackDistance = min(t, glassDistance);
      vec3 rackNormal;
      float rackMaterial = 0.;
      solid(o, d, vec3(rackX, .854, 1.24), vec3(.28, .022, .125), 1., rackDistance, rackNormal, rackMaterial);
      solid(o, d, vec3(rackX - .25, .967, 1.24), vec3(.021, .105, .090), 1., rackDistance, rackNormal, rackMaterial);
      solid(o, d, vec3(rackX + .25, .967, 1.24), vec3(.021, .105, .090), 1., rackDistance, rackNormal, rackMaterial);
      solid(o, d, vec3(rackX, 1.075, 1.24), vec3(.275, .016, .108), 1., rackDistance, rackNormal, rackMaterial);
      if (rackMaterial > 0.) color = vec3(.15, .20, .24) + max(rackNormal.y, 0.) * .095;
      vec3 sampleTint = vec3(.31, .39, .42);
      testTube(o, d, vec3(rackX - .165, .863, 1.24), .55, sampleTint, rackDistance, color);
      testTube(o, d, vec3(rackX, .863, 1.24), .54, sampleTint, rackDistance, color);
      testTube(o, d, vec3(rackX + .165, .863, 1.24), .55, sampleTint, rackDistance, color);
      if (glassDistance < t) {
        vec3 point = o + d * glassDistance;
        vec3 normal = normalAt(point - center, size);
        vec3 inside = refract(d, normal, 1. / 1.46);
        vec3 start = point + inside * .004;
        vec3 end = start + inside * slab(start - center, inside, size).y;
        vec3 outside = refract(inside, -normalAt(end - center, size), 1.46);
        if (dot(outside, outside) < .01) outside = d;
        float unusedDistance;
        vec3 transmitted = interior(end + outside * .006, outside, unusedDistance);
        vec3 reflected = interior(point + normal * .003, reflect(d, normal), unusedDistance);
        vec3 edge = size - abs(point - center) + abs(normal);
        float rim = 1. - smoothstep(.007, .055, min(min(edge.x, edge.y), edge.z));
        float fresnel = .12 + .43 * pow(1. - abs(dot(normal, d)), 3.);
        color = mix(transmitted * vec3(.90, .98, 1.02), reflected + rim * vec3(.10, .18, .21), fresnel + rim * .31);
      }
      gl_FragColor = vec4(color, 1.);
    }
  `;

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
    console.warn("TRUVIE desk shader:", gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }

  const vs = compile(gl.VERTEX_SHADER, vertex);
  const fs = compile(gl.FRAGMENT_SHADER, fragment);
  if (!vs || !fs) return;
  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const resolution = gl.getUniformLocation(program, "resolution");
  const viewHeight = gl.getUniformLocation(program, "viewHeight");
  const eyeOffset = gl.getUniformLocation(program, "eyeOffset");
  const gaze = gl.getUniformLocation(program, "gaze");
  const writing = gl.getUniformLocation(program, "writing");

  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let visible = false;
  let frame = 0;
  let last = 0;
  let targetX = 0;
  let pointerY;
  let scrollDepth = 0;
  let deskAttention = 0;
  let x = 0;
  let focus = 0;
  let arrival = 0;
  let entryStart;

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  function schedule() {
    if (visible && !frame && !document.hidden) frame = requestAnimationFrame(paint);
  }

  function paint(now) {
    frame = 0;
    if (!visible || document.hidden || gl.isContextLost()) return;
    if (now - last < 20) { schedule(); return; }
    const bounds = section.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const ratio = Math.min(1, 790 / bounds.width, 470 / bounds.height);
    const width = Math.max(1, Math.round(bounds.width * ratio));
    const height = Math.max(1, Math.round(bounds.height * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, width, height);

    if (Math.min(bounds.bottom, innerHeight) - Math.max(0, bounds.top) >= Math.min(bounds.height, innerHeight) * .50) {
      entryStart ??= now;
    }
    const travel = reduced.matches ? 1 : entryStart === undefined ? 0 : Math.min(1, (now - entryStart) / 1100);
    arrival = travel * travel * (3 - 2 * travel);
    const damping = reduced.matches ? 1 : 1 - Math.exp(-Math.min(75, now - (last || now - 16)) / 360);
    const active = !reduced.matches && document.activeElement === field ? 1 : 0;
    const nextX = !reduced.matches && !active ? targetX : 0;
    const view = Math.min(bounds.height, innerHeight);
    const nextDepth = reduced.matches || active ? scrollDepth : clamp(-bounds.top / view, -.55, .55);
    const nextAttention = !reduced.matches && !active && pointerY !== undefined
      ? clamp(((pointerY - bounds.top) / view - .43) / .24, 0, 1) : 0;
    x += (nextX - x) * damping;
    scrollDepth += (nextDepth - scrollDepth) * damping;
    deskAttention += (nextAttention - deskAttention) * damping;
    focus += (active - focus) * damping;
    last = now;
    gl.uniform2f(resolution, width, height);
    // Keep the desk composition anchored as the writing field expands the section.
    gl.uniform1f(viewHeight, Math.max(1, height * Math.min(1, innerHeight / bounds.height)));
    gl.uniform3f(eyeOffset, x * .044, reduced.matches ? 0 : scrollDepth * .058, -.10 * arrival - deskAttention * .036);
    gl.uniform1f(gaze, -focus * .021 - deskAttention * .016);
    gl.uniform1f(writing, focus);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if ((entryStart !== undefined && travel < 1)
      || Math.max(Math.abs(x - nextX), Math.abs(focus - active),
        Math.abs(scrollDepth - nextDepth), Math.abs(deskAttention - nextAttention)) > .002) schedule();
  }

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }, { threshold: [0, .5] }).observe(section);
  new ResizeObserver(schedule).observe(section);
  new MutationObserver(schedule).observe(section, { attributeFilter: ["class"] });
  document.addEventListener("visibilitychange", schedule);
  reduced.addEventListener("change", schedule);
  window.addEventListener("scroll", schedule, { passive: true });
  field.addEventListener("focus", schedule);
  field.addEventListener("blur", schedule);
  section.addEventListener("pointermove", event => {
    if (event.pointerType !== "mouse" || reduced.matches) return;
    const bounds = section.getBoundingClientRect();
    targetX = 2 * (event.clientX - bounds.left) / bounds.width - 1;
    pointerY = event.target.closest("button, textarea, a") ? undefined : event.clientY;
    schedule();
  }, { passive: true });
  section.addEventListener("pointerleave", () => {
    targetX = 0;
    pointerY = undefined;
    schedule();
  });
})();
