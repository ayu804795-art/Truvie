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
    uniform float settled;

    const vec3 SILVER_MIST = vec3(213., 223., 229.) / 255.;
    const vec3 GLACIER_BLUE = vec3(165., 187., 201.) / 255.;
    const vec3 STEEL_BLUE = vec3(113., 138., 155.) / 255.;
    const float FOCAL = 2.28;
    const float IOR = 1.48;

    const vec3 DESK_CENTER = vec3(-1.57, .734, 2.48);
    const vec3 DESK_SIZE = vec3(2.02, .016, .74);
    const float DESK_YAW = .50;
    const vec3 PARTITION_CENTER = vec3(-4.49, 2.055, -1.75);
    const vec3 PARTITION_SIZE = vec3(1.04, 2.055, .23);
    const vec3 GLASS_CENTER = vec3(3.02, 2.10, -1.59);
    const vec3 GLASS_SIZE = vec3(2.55, 2.09, .041);
    const float GLASS_YAW = 1.14;

    vec3 linearColor(vec3 color) { return pow(color, vec3(2.2)); }

    mat3 yaw(float a) {
      float c = cos(a), s = sin(a);
      return mat3(c, 0., -s, 0., 1., 0., s, 0., c);
    }

    vec2 interval(vec3 origin, vec3 ray, vec3 size) {
      vec3 inverse = sign(ray + .000001) / max(abs(ray), vec3(.00001));
      vec3 a = (-size - origin) * inverse;
      vec3 b = (size - origin) * inverse;
      vec3 low = min(a, b), high = max(a, b);
      return vec2(max(max(low.x, low.y), low.z), min(min(high.x, high.y), high.z));
    }

    vec3 boxNormal(vec3 p, vec3 size) {
      vec3 q = abs(p) / size;
      if (q.x > max(q.y, q.z)) return vec3(sign(p.x), 0., 0.);
      if (q.y > q.z) return vec3(0., sign(p.y), 0.);
      return vec3(0., 0., sign(p.z));
    }

    struct Surface {
      float distance;
      vec3 normal;
      float kind;
    };

    void wall(vec3 o, vec3 d, vec3 center, vec3 size, float kind, inout Surface hit) {
      vec2 hitRange = interval(o - center, d, size);
      if (hitRange.x > .001 && hitRange.x < min(hitRange.y, hit.distance)) {
        hit = Surface(hitRange.x, boxNormal(o + d * hitRange.x - center, size), kind);
      }
    }

    void bevelPlane(vec3 o, vec3 d, vec3 normal, float limit, inout vec2 range, inout vec3 entryNormal) {
      float angle = dot(normal, d);
      float remaining = limit - dot(normal, o);
      if (abs(angle) < .00001) {
        if (remaining < 0.) range = vec2(1., 0.);
        return;
      }
      float distance = remaining / angle;
      if (angle > 0.) range.y = min(range.y, distance);
      else if (distance > range.x) {
        range.x = distance;
        entryNormal = normalize(normal);
      }
    }

    vec2 beveledDesk(vec3 o, vec3 d, out vec3 normal) {
      vec2 range = interval(o, d, DESK_SIZE);
      normal = boxNormal(o + d * range.x, DESK_SIZE);
      if (range.x >= range.y) return range;

      // Clip each horizontal edge to a 5 mm milled chamfer on the same slab.
      float alongX = DESK_SIZE.x + DESK_SIZE.y - .005;
      float alongZ = DESK_SIZE.z + DESK_SIZE.y - .005;
      bevelPlane(o, d, vec3(1., 1., 0.), alongX, range, normal);
      bevelPlane(o, d, vec3(-1., 1., 0.), alongX, range, normal);
      bevelPlane(o, d, vec3(1., -1., 0.), alongX, range, normal);
      bevelPlane(o, d, vec3(-1., -1., 0.), alongX, range, normal);
      bevelPlane(o, d, vec3(0., 1., 1.), alongZ, range, normal);
      bevelPlane(o, d, vec3(0., 1., -1.), alongZ, range, normal);
      bevelPlane(o, d, vec3(0., -1., 1.), alongZ, range, normal);
      bevelPlane(o, d, vec3(0., -1., -1.), alongZ, range, normal);
      return range;
    }

    float partitionShade(vec3 p, vec3 source) {
      vec2 blocker = interval(p - PARTITION_CENTER, source - p, PARTITION_SIZE);
      return blocker.x > .001 && blocker.x < min(1., blocker.y) ? 1. : 0.;
    }

    Surface geometry(vec3 o, vec3 d) {
      const vec3 roomCenter = vec3(1.50, 2.19, -.48);
      const vec3 roomSize = vec3(9.5, 2.19, 8.45);
      float farSurface = interval(o - roomCenter, d, roomSize).y;
      Surface hit = Surface(farSurface, -boxNormal(o + d * farSurface - roomCenter, roomSize), 0.);
      // The short partition defines the seat; the far envelope remains continuous.
      wall(o, d, PARTITION_CENTER, PARTITION_SIZE, 1., hit);
      // Above the seat, a shallow soffit joins the short wall rather than crossing the light well.
      wall(o, d, vec3(-4.46, 4.18, -1.57), vec3(1.76, .075, 2.30), 3., hit);

      mat3 deskSpace = yaw(-DESK_YAW);
      vec3 origin = deskSpace * (o - DESK_CENTER);
      vec3 ray = deskSpace * d;
      vec3 n;
      vec2 desk = beveledDesk(origin, ray, n);
      if (desk.x > .001 && desk.x < min(hit.distance, desk.y)) {
        hit = Surface(desk.x, yaw(DESK_YAW) * n, 4.);
      }
      return hit;
    }

    vec3 material(vec3 o, vec3 d, Surface hit) {
      if (hit.distance <= 0.) return linearColor(STEEL_BLUE);
      vec3 p = o + d * hit.distance;
      vec3 n = hit.normal;
      float pixel = max(.006, hit.distance * 1.7 / viewHeight);
      vec3 source = vec3(5.5, 3.70, -.80);
      vec3 toLight = normalize(source - p);
      float diffuse = max(0., dot(n, toLight));
      vec3 white = vec3(.94, .975, 1.);
      float wash = exp(-pow((p.z + 2.4) * .15, 2.) - pow((p.y - 3.0) * .30, 2.));
      float windowLight = exp(-pow((p.z + .36 * p.x + .45) * .56, 2.))
        * smoothstep(-2.7, 3.4, p.x);

      if (hit.kind == 4.) {
        vec3 local = yaw(-DESK_YAW) * (p - DESK_CENTER);
        float edge = min(DESK_SIZE.x - abs(local.x), DESK_SIZE.z - abs(local.z));
        float bevel = 1. - smoothstep(.001, .006 + pixel, max(0., edge));
        vec3 specularDirection = normalize(toLight - d);
        vec3 grainDirection = yaw(DESK_YAW) * vec3(1., 0., 0.);
        float tangent = dot(specularDirection, grainDirection);
        float sheen = pow(max(0., dot(n, specularDirection)), 24.) * (1. - .46 * tangent * tangent);
        float brushing = sin(local.z * 141. + .24 * sin(local.x * 66.)) * .004;
        float lateralLight = smoothstep(-3.0, .9, p.x);
        vec3 aluminum = linearColor(mix(STEEL_BLUE, SILVER_MIST, .63));
        float illumination = mix(.45 + diffuse * .13, .67 + diffuse * .31 + lateralLight * .10,
          smoothstep(.05, .96, n.y));
        float edgeMetal = 1. - smoothstep(.045, .25, abs(n.y - .707));
        return aluminum * (illumination + brushing + writing * .013)
          + white * (sheen * .054 + windowLight * .062 + edgeMetal * .063 + bevel * lateralLight * .022);
      }

      if (n.y > .5) {
        vec3 local = yaw(-DESK_YAW) * (p - DESK_CENTER);
        vec2 distanceToDesk = max(abs(local.xz) - DESK_SIZE.xz, vec2(0.));
        float deskShade = exp(-length(distanceToDesk) * 1.72);
        float wallContact = exp(-abs(p.z + 1.52) * 4.6) * (1. - smoothstep(-3.45, -3.18, p.x));
        float returnShadow = exp(-pow((p.z + 3.43 - .26 * (p.x + 3.6)) * 1.35, 2.))
          * (1. - smoothstep(-4.1, -2.35, p.x));
        vec3 floorGlass = yaw(-GLASS_YAW) * (p - GLASS_CENTER);
        float glazingContact = exp(-abs(floorGlass.z) * 12.)
          * (1. - smoothstep(GLASS_SIZE.x - .01, GLASS_SIZE.x + .12, abs(floorGlass.x)));
        float apertureLight = exp(-pow((p.z + .46 * p.x + .05) * .47, 2.)) * smoothstep(-3.1, 4.6, p.x);
        float wallPenumbra = (partitionShade(p, source + vec3(0., 0., -.55))
          + partitionShade(p, source + vec3(0., .43, 0.))
          + partitionShade(p, source + vec3(0., -.43, .55))) / 3.;
        float seam = 1. - smoothstep(.003, .012 + pixel * .18, abs(fract((p.z + .35) / 3.15 + .5) - .5));
        return linearColor(mix(STEEL_BLUE, GLACIER_BLUE, .74)) *
          (.83 + diffuse * .15 - deskShade * .12 - wallContact * .12 - returnShadow * .096
           - glazingContact * .062 - wallPenumbra * .11 - seam * .036) + white * apertureLight * .165;
      }

      if (n.y < -.5 || hit.kind == 3.) {
        float sideLight = exp(-pow((p.x - 4.3) * .24, 2.) - pow((p.z + 2.45) * .17, 2.));
        float soffitCove = exp(-abs(p.x + 2.65) * 2.1) * exp(-pow((p.z + 2.00) * .24, 4.));
        float soffitJoint = hit.kind == 3. ? exp(-abs(p.x + 3.45) * 7.5) : 0.;
        return linearColor(mix(GLACIER_BLUE, SILVER_MIST, .72)) * (.76 + sideLight * .26 + soffitCove * .06 - soffitJoint * .07);
      }

      float floorContact = exp(-p.y * 2.2);
      float upperBounce = exp(-abs(p.y - 4.18) * 1.45);
      float rightLight = smoothstep(-3.1, 4.1, p.x);
      float base = .79 - floorContact * .10;
      // The edge of the left return catches side light; the farther wall receives a diffuse wash.
      vec3 plaster = linearColor(mix(GLACIER_BLUE, SILVER_MIST, hit.kind == 1. ? .81 : .68));
      float joint = hit.kind == 1. ? exp(-abs(p.y - 4.225) * 22.) : 0.;
      return plaster * (base + diffuse * .17 + rightLight * .13 - joint * .07)
        + white * (wash * .04 + upperBounce * rightLight * .075 + windowLight * .062);
    }

    vec3 sampleScene(vec2 point) {
      vec2 uv = (2. * (point - vec2(resolution.x * .5, resolution.y)) + vec2(0., viewHeight)) / viewHeight;
      vec3 o = vec3(.04, 1.20, 4.15) + eyeOffset;
      vec3 d = normalize(vec3(uv.x, uv.y + .135, -FOCAL));
      d.yz = mat2(cos(gaze), sin(gaze), -sin(gaze), cos(gaze)) * d.yz;
      d = yaw(-.205) * d;
      Surface visible = geometry(o, d);

      mat3 local = yaw(-GLASS_YAW), world = yaw(GLASS_YAW);
      vec3 glassOrigin = local * (o - GLASS_CENTER), glassRay = local * d;
      vec2 pane = interval(glassOrigin, glassRay, GLASS_SIZE);
      if (pane.x <= .001 || pane.x >= min(pane.y, visible.distance)) return material(o, d, visible);

      vec3 contact = o + d * pane.x;
      vec3 localContact = glassOrigin + glassRay * pane.x;
      vec3 normal = boxNormal(localContact, GLASS_SIZE);
      float f0 = pow((IOR - 1.) / (IOR + 1.), 2.);
      float fresnel = f0 + (1. - f0) * pow(1. - clamp(-dot(normal, glassRay), 0., 1.), 5.);
      vec3 reflectedRay = reflect(d, world * normal);
      vec3 reflectedOrigin = contact + reflectedRay * .004;
      vec3 reflectedColor = material(reflectedOrigin, reflectedRay, geometry(reflectedOrigin, reflectedRay));

      vec3 inside = refract(glassRay, normal, 1. / IOR);
      vec3 entry = localContact + inside * .0015;
      float thickness = max(0., interval(entry, inside, GLASS_SIZE).y);
      vec3 exitPoint = entry + inside * thickness;
      vec3 exitRay = refract(inside, -boxNormal(exitPoint, GLASS_SIZE), IOR);
      if (dot(exitRay, exitRay) < .01) exitRay = glassRay;
      vec3 transmittedO = GLASS_CENTER + world * (exitPoint + exitRay * .004);
      vec3 transmittedD = world * exitRay;
      vec3 transmitted = material(transmittedO, transmittedD, geometry(transmittedO, transmittedD))
        * exp(-vec3(.14, .073, .055) * min(thickness, .6));

      float edgeDistance = min(GLASS_SIZE.x - abs(localContact.x), GLASS_SIZE.y - abs(localContact.y));
      float edgeAA = pane.x / viewHeight;
      float polished = 1. - smoothstep(.002, .011 + edgeAA, edgeDistance);
      float perimeter = 1. - smoothstep(.011, .024 + edgeAA, edgeDistance);
      vec3 channel = linearColor(mix(STEEL_BLUE, SILVER_MIST, .37));
      float glancingEdge = abs(normal.z) < .5 ? .09 : .0;
      vec3 glass = mix(transmitted, reflectedColor, min(.76, fresnel + polished * .10 + glancingEdge));
      // The narrow darker channel and polished glass edge are the finish of the same pane.
      glass = mix(glass, channel, perimeter * .39);
      return glass + linearColor(SILVER_MIST) * polished * .082;
    }

    void main() {
      vec3 color = sampleScene(gl_FragCoord.xy + vec2(-.25, -.20) * settled);
      if (settled > .5) color = (color + sampleScene(gl_FragCoord.xy + vec2(.25, .20))) * .5;
      gl_FragColor = vec4(pow(clamp(color, 0., 1.), vec3(1. / 2.2)), 1.);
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
  const settled = gl.getUniformLocation(program, "settled");

  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let visible = false;
  let frame = 0;
  let last = 0;
  let focus = 0;
  let arrival = 0;
  let entryProgress = null;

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
    const ratio = Math.min(1, 1040 / bounds.width, 620 / bounds.height);
    const width = Math.max(1, Math.round(bounds.width * ratio));
    const height = Math.max(1, Math.round(bounds.height * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, width, height);

    const visibleHeight = Math.min(bounds.bottom, innerHeight) - Math.max(0, bounds.top);
    const travel = reduced.matches ? 1 : clamp(visibleHeight / (Math.min(bounds.height, innerHeight) * .65), 0, 1);
    const seat = entryProgress ?? travel;
    const arrivalGoal = seat * seat * (3 - 2 * seat);
    const damping = reduced.matches ? 1 : 1 - Math.exp(-Math.min(75, now - (last || now - 16)) / 360);
    arrival += (arrivalGoal - arrival) * (entryProgress === null ? damping : 1);
    const active = !reduced.matches && document.activeElement === field ? 1 : 0;
    focus += (active - focus) * damping;
    last = now;
    gl.uniform2f(resolution, width, height);
    // Keep the desk composition anchored as the writing field expands the section.
    gl.uniform1f(viewHeight, Math.max(1, height * Math.min(1, innerHeight / bounds.height)));
    // Move toward the desk first, then lower the eye line to a fixed seated position.
    const forward = arrival * (2 - arrival);
    const lowering = clamp((arrival - .16) / .84, 0, 1);
    const seated = lowering * lowering * (3 - 2 * lowering);
    gl.uniform3f(eyeOffset, -.18 * (1 - forward), .47 * (1 - seated), .93 * (1 - forward));
    gl.uniform1f(gaze, -.14 * (1 - seated));
    gl.uniform1f(writing, focus);
    gl.uniform1f(settled, arrival >= .998 ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (Math.abs(arrival - arrivalGoal) > .002 || Math.abs(focus - active) > .002) schedule();
  }

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }, { threshold: [0, .5] }).observe(section);
  section.addEventListener("truvie:desk-approach", event => {
    entryProgress = event.detail;
    schedule();
  });
  new ResizeObserver(schedule).observe(section);
  new MutationObserver(schedule).observe(section, { attributeFilter: ["class"] });
  document.addEventListener("visibilitychange", schedule);
  reduced.addEventListener("change", schedule);
  window.addEventListener("scroll", schedule, { passive: true });
  field.addEventListener("focus", schedule);
  field.addEventListener("blur", schedule);
})();
