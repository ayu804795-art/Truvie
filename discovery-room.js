(() => {
  const section = document.querySelector("#section-05");
  const canvas = section.querySelector(".discovery-room");
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
  if (!gl) return;

  const vertex = "attribute vec2 point; void main() { gl_Position = vec4(point, 0., 1.); }";
  const fragment = `
    precision highp float;
    uniform vec2 size;
    uniform vec3 state;
    uniform vec2 inspection;
    uniform float entranceOffset;

    vec2 box(vec3 p, vec3 d, vec3 h) {
      vec3 inv = sign(d + .000001) / max(abs(d), vec3(.00001));
      vec3 a = (-h-p)*inv, b = (h-p)*inv;
      vec3 lo = min(a,b), hi = max(a,b);
      return vec2(max(lo.x,max(lo.y,lo.z)),min(hi.x,min(hi.y,hi.z)));
    }
    vec3 normalAt(vec3 p, vec3 h) {
      vec3 q=abs(p/h);
      if(q.x>max(q.y,q.z)) return vec3(sign(p.x),0.,0.);
      if(q.y>q.z) return vec3(0.,sign(p.y),0.);
      return vec3(0.,0.,sign(p.z));
    }
    vec3 lit(vec3 m, vec3 p, vec3 n) {
      float key=max(dot(n,normalize(vec3(-1.9,3.2,-1.)-p)),0.);
      float bounce=exp(-.08*dot(p.xz-vec2(-1.5,-2.),p.xz-vec2(-1.5,-2.)));
      return mix(m*(.76+.26*key+.13*bounce),m*(.12+.18*key)*vec3(.52,.78,1.)+vec3(.018,.031,.048),state.z);
    }
    void solid(vec3 o,vec3 d,vec3 c,vec3 h,vec3 m,inout float t,inout vec3 color) {
      vec2 hit=box(o-c,d,h);
      if(hit.x>.001 && hit.x<t && hit.x<hit.y) {
        t=hit.x;
        vec3 p=o+t*d;
        color=lit(m,p,normalAt(p-c,h));
      }
    }
    vec3 interior(vec3 o,vec3 d,out float t) {
      vec3 room=vec3(5.,2.22,7.), center=vec3(0.,.97,-.86);
      t=box(o-center,d,room).y;
      vec3 p=o+t*d, n=-normalAt(p-center,room);
      vec3 m=vec3(.69,.77,.80);
      if(n.y<-.5) m=vec3(.78,.82,.84);
      if(n.y>.5) {
        vec2 shadow=max(abs(p.xz-vec2(1.3,-1.5))-vec2(1.54,.67),vec2(0.));
        vec2 glassShadow=vec2(abs(p.x)-3.35,max(abs(p.z+1.3)-1.33,0.));
        float bounce=exp(-.23*pow(p.x+1.2,2.)-.15*pow(p.z+3.1,2.));
        m=vec3(.51,.61,.67)+bounce*.14-exp(-5.*dot(shadow,shadow))*.14-exp(-9.*dot(glassShadow,glassShadow))*.09;
      }
      if(abs(n.x)>.5) {
        float upper=exp(-.9*pow(p.y-2.7,2.)-.08*pow(p.z+3.,2.));
        m=(p.x<0.?vec3(.61,.70,.74):vec3(.43,.55,.63))+upper*.15;
      }
      vec3 color=lit(m,p,n);
      vec3 frame=vec3(.55,.66,.72);

      // Recessed archive, including dividers, shelves, and sample stock.
      solid(o,d,vec3(1.02,.12,-6.75),vec3(2.84,1.31,.08),vec3(.42,.55,.62),t,color);
      solid(o,d,vec3(1.02,-1.10,-6.19),vec3(2.86,.14,.56),frame,t,color);
      solid(o,d,vec3(1.02,1.48,-6.19),vec3(2.86,.08,.56),frame,t,color);
      for(int i=0;i<4;i++) {
        solid(o,d,vec3(-1.82+1.90*float(i),.14,-6.18),vec3(.038,1.29,.54),frame,t,color);
      }
      for(int i=0;i<3;i++) {
        float y=-.91+float(i)*.77;
        solid(o,d,vec3(1.02,y,-6.19),vec3(2.82,.029,.50),vec3(.72,.79,.81),t,color);
        for(int j=0;j<5;j++) {
          float x=-1.22+.98*float(j);
          float h=.12+.045*mod(float(i+j),3.);
          solid(o,d,vec3(x,y+h+.029,-6.42),vec3(.106,h,.14),mix(vec3(.71,.76,.77),vec3(.47,.60,.66),mod(float(j),2.)),t,color);
        }
      }

      // Solid worktop with a steel apron and inset supports.
      solid(o,d,vec3(1.30,-.27,-1.54),vec3(1.82,.065,.86),vec3(.76,.81,.83),t,color);
      solid(o,d,vec3(1.30,-.39,-1.54),vec3(1.74,.055,.79),vec3(.39,.50,.58),t,color);
      solid(o,d,vec3(.02,-.85,-1.54),vec3(.18,.39,.58),vec3(.35,.47,.55),t,color);
      solid(o,d,vec3(2.58,-.85,-1.54),vec3(.18,.39,.58),vec3(.35,.47,.55),t,color);
      return color;
    }
    void pane(vec3 o,vec3 d,vec3 c,vec3 h,float haze,inout float t,inout vec3 center,inout vec3 dimension,inout float frost) {
      vec2 hit=box(o-c,d,h);
      if(hit.x>.001 && hit.x<t && hit.x<hit.y) {
        t=hit.x; center=c; dimension=h; frost=haze;
      }
    }
    void main() {
      vec2 uv=(2.*gl_FragCoord.xy-size)/size.y;
      float portrait=1.-smoothstep(.54,.91,size.x/size.y);
      vec3 eye=vec3(.16+portrait*.75+inspection.x*.09-state.y*.16+state.z*.65,
        .36+state.x*.21+state.y*.13+entranceOffset*.14,
        3.80-state.x*.18-state.y*.69-state.z*.68+entranceOffset);
      vec3 d=normalize(vec3(uv.x,uv.y-.10-state.z*.12,-1.82));
      float t;
      vec3 color=interior(eye,d,t);
      float glass=t, frost=0.;
      vec3 c=vec3(0.), h=vec3(1.);
      pane(eye,d,vec3(-3.35,.55,-1.3),vec3(.072,1.80,1.33),.065,glass,c,h,frost);
      pane(eye,d,vec3(3.35,.55,-1.3),vec3(.072,1.80,1.33),.065,glass,c,h,frost);
      for(int i=0;i<3;i++) {
        pane(eye,d,vec3(-.87+1.90*float(i),.20,-5.65),vec3(.91,1.25,.047),.37,glass,c,h,frost);
      }
      // The observation layers converge in front of the existing worktop.
      float alignment = smoothstep(.43, 1., state.y);
      float retraction = smoothstep(.04, .86, state.z);
      if (state.y > .43 && retraction < .99) {
        for (int i=0; i<3; i++) {
          float layer = float(i)-1.;
          float x = mix(1.50,.90,portrait) + layer*mix(.32,.053,alignment) + retraction*2.6;
          float y = .47 + layer*mix(.25,.033,alignment);
          float z = -.82 - float(i)*mix(.22,.085,alignment);
          vec2 extent = mix(vec2(.22,.15),vec2(.98,.66),alignment) * (1.-retraction*.5);
          pane(eye,d,vec3(x,y,z),vec3(extent,.025),.09+alignment*.04,glass,c,h,frost);
        }
      }
      if(glass<t) {
        vec3 p=eye+d*glass, n=normalAt(p-c,h);
        vec3 bent=refract(d,n,1./1.47);
        vec3 entry=p+bent*.004;
        vec3 exitPoint=entry+bent*box(entry-c,bent,h).y;
        float unused;
        vec3 through=interior(exitPoint+d*.004,d,unused);
        vec3 clearance=h-abs(p-c)+abs(n);
        float edge=1.-smoothstep(.008,.057,min(clearance.x,min(clearance.y,clearance.z)));
        float reflection=exp(-1.2*pow(p.y-1.7-inspection.y*.11,2.));
        float fresnel=pow(1.-abs(dot(d,n)),3.);
        vec3 tint=mix(vec3(.76,.86,.90),vec3(.09,.15,.22),state.z);
        color=mix(through*vec3(.95,1.,1.025),tint,clamp(frost+edge*.26+fresnel*.20+reflection*.11,0.,.91));
      }
      gl_FragColor=vec4(color,1.);
    }
  `;

  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.warn("TRUVIE discovery room:", gl.getShaderInfoLog(shader));
      return;
    }
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const point = gl.getAttribLocation(program, "point");
  gl.enableVertexAttribArray(point);
  gl.vertexAttribPointer(point, 2, gl.FLOAT, false, 0, 0);
  const size = gl.getUniformLocation(program, "size");
  const state = gl.getUniformLocation(program, "state");
  const inspection = gl.getUniformLocation(program, "inspection");
  const entranceOffset = gl.getUniformLocation(program, "entranceOffset");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let visible = false;
  let frame = 0;
  let last = 0;
  let focus = 0;
  let darkness = 0;
  let depth = 0;
  let entrance = null;
  let targetX = 0;
  let targetY = 0;
  let pointerX = 0;
  let pointerY = 0;

  function schedule() {
    if (visible && !frame) frame = requestAnimationFrame(paint);
  }

  function paint(now) {
    frame = 0;
    if (!visible || gl.isContextLost()) return;
    const box = canvas.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const scale = Math.min(1, 840 / box.width, 520 / box.height);
    const width = Math.max(1, Math.round(box.width * scale));
    const height = Math.max(1, Math.round(box.height * scale));
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    const status = section.dataset.analysisState;
    const goalFocus = status === "success" || status === "recommended" ? 1 : status === "processing" ? .62 : 0;
    const goalDark = section.dataset.showcase === "verified" || section.classList.contains("is-darkening-room") ? 1 : 0;
    const goalDepth = reduced.matches ? 0 : Math.max(-.6, Math.min(1, box.top / innerHeight));
    // The entrance starts farther from the near glass, then approaches the table as it scrolls into view.
    const approach = reduced.matches ? 0 : Math.max(0, Math.min(1, box.top / innerHeight));
    const goalEntrance = status ? 0 : .21 + approach * approach * .72;
    const easing = reduced.matches ? 1 : 1 - Math.exp(-Math.min(64, now - (last || now - 16)) / 190);
    last = now;
    focus += (goalFocus - focus) * easing;
    darkness += (goalDark - darkness) * easing;
    depth += (goalDepth - depth) * easing;
    entrance ??= goalEntrance;
    entrance += (goalEntrance - entrance) * easing;
    const side = section.dataset.opticalSide;
    const aimX = reduced.matches ? 0 : status === "success" && side ? (side === "left" ? -.9 : .9) : status ? 0 : targetX;
    const aimY = reduced.matches || status ? 0 : targetY;
    pointerX += (aimX - pointerX) * easing;
    pointerY += (aimY - pointerY) * easing;
    gl.viewport(0, 0, width, height);
    gl.uniform2f(size, width, height);
    gl.uniform3f(state, depth, focus, darkness);
    gl.uniform2f(inspection, pointerX, pointerY);
    gl.uniform1f(entranceOffset, entrance);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    canvas.classList.add("is-rendered");
    if (Math.max(Math.abs(focus - goalFocus), Math.abs(darkness - goalDark), Math.abs(depth - goalDepth),
      Math.abs(entrance - goalEntrance),
      Math.abs(pointerX - aimX), Math.abs(pointerY - aimY)) > .003) schedule();
  }

  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); }).observe(section);
  new ResizeObserver(schedule).observe(canvas);
  new MutationObserver(schedule).observe(section, { attributeFilter: ["class", "data-analysis-state", "data-showcase", "data-optical-side"] });
  window.addEventListener("scroll", schedule, { passive: true });
  section.addEventListener("pointermove", event => {
    if (event.pointerType !== "mouse" || reduced.matches || section.dataset.analysisState) return;
    const box = canvas.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width;
    const y = (event.clientY - box.top) / box.height;
    const portrait = box.width / box.height < .7;
    const distance = Math.hypot((x - (portrait ? .50 : .69)) * 1.4, y - (portrait ? .30 : .47));
    const strength = Math.max(0, 1 - distance / .34);
    targetX = (x * 2 - 1) * strength;
    targetY = (1 - y * 2) * strength;
    schedule();
  }, { passive: true });
  section.addEventListener("pointerleave", () => {
    targetX = targetY = 0;
    schedule();
  });
  reduced.addEventListener("change", schedule);
})();
