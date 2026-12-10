"use client";

import { useEffect, useRef } from "react";

/**
 * A watercolour pond behind the hero. The painting is a real image; WebGL2 only moves it. A small
 * height-field wave simulation runs in two float textures (ping-pong), and the final pass bends the
 * painting along the waves' slope, like a reflection on water, with a faint paper-white glint on
 * the crests. Rings come from the cursor, a click or tap, and the odd raindrop. Reduced motion, or
 * no float render targets: the painting stays still. No WebGL2: the page stays white.
 */

const SIM_W = 320;
const DROPS = 8;
const STEP = 1 / 60;

const VERT = `#version 300 es
in vec2 a;
out vec2 v;
void main() { v = a * 0.5 + 0.5; gl_Position = vec4(a, 0.0, 1.0); }`;

const SIM = `#version 300 es
precision highp float;
in vec2 v;
out vec4 o;
uniform sampler2D state;
uniform vec2 texel;
uniform float aspect;
uniform vec4 drops[${DROPS}];
void main() {
  vec2 s = texture(state, v).rg;
  float sum = texture(state, v + vec2(texel.x, 0.0)).r + texture(state, v - vec2(texel.x, 0.0)).r
            + texture(state, v + vec2(0.0, texel.y)).r + texture(state, v - vec2(0.0, texel.y)).r;
  float h = (sum * 0.5 - s.g) * 0.985;
  for (int i = 0; i < ${DROPS}; i++) {
    vec4 d = drops[i];
    if (d.w == 0.0) continue;
    vec2 p = (v - d.xy) * vec2(aspect, 1.0);
    h -= d.w * exp(-dot(p, p) / (d.z * d.z));
  }
  o = vec4(h, s.r, 0.0, 1.0);
}`;

const PAINT = `#version 300 es
precision highp float;
in vec2 v;
out vec4 o;
uniform vec2 res;
uniform float s;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float t = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { t += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= 0.5; }
  return t;
}
vec2 warp(vec2 p, float k) { return p + k * s * (vec2(fbm(p / (190.0 * s)), fbm(p / (190.0 * s) + 5.2)) - 0.5); }

float wet(float d, float w) { return smoothstep(-0.8 * s, 0.8 * s, d) * (1.0 + 0.6 * exp(-max(d, 0.0) / (w * s))); }

float pad(vec2 p, vec2 c, float r, float notch, out float rim) {
  vec2 q = p - c;
  q.y *= 1.25;
  float jag = (fbm(q / (14.0 * s) + c) - 0.5) * 0.08 * r;
  float d = r - length(q) + jag;
  float a = atan(q.y, q.x) - notch;
  a = abs(mod(a + 3.14159, 6.28318) - 3.14159);
  float cut = (0.2 - a) * length(q);
  d = min(d, -cut);
  rim = exp(-max(d, 0.0) / (3.0 * s)) * step(0.0, d);
  return smoothstep(-0.8 * s, 0.8 * s, d);
}

void main() {
  vec2 p = vec2(v.x, 1.0 - v.y) * res;
  vec2 wp = warp(p, 70.0);

  float top = 34.0 * s + (fbm(vec2(p.x / (260.0 * s), 1.0)) - 0.5) * 70.0 * s + (noise(vec2(p.x / (14.0 * s), 3.0)) - 0.5) * 1.6 * s;
  float bottom = res.y * 0.84 + (fbm(vec2(p.x / (300.0 * s), 9.0)) - 0.5) * 120.0 * s + (noise(vec2(p.x / (14.0 * s), 4.0)) - 0.5) * 1.6 * s;
  float d = min(p.y - top, bottom - p.y);
  float pond = wet(d, 5.0);
  float inside = step(0.0, d);

  float depth = smoothstep(res.y * 0.35, res.y * 0.85, p.y) * 0.5 + smoothstep(res.y * 0.4, 0.0, p.y) * 0.25;
  float cer = 0.2 + 0.3 * fbm(wp / (420.0 * s)) + depth * 0.18;

  vec2 sky = (p - res * vec2(0.5, 0.44)) / (res * vec2(0.46, 0.4));
  float lift = exp(-dot(sky, sky) * 1.6) * 0.72;
  lift *= 0.75 + 0.5 * fbm(wp / (160.0 * s) + 2.0);
  cer *= 1.0 - lift;

  float ind = 0.0;
  for (int i = 0; i < 2; i++) {
    float fi = float(i);
    vec2 sp = warp(p, 40.0) / (vec2(560.0, 30.0 + fi * 8.0) * s) + vec2(fi * 3.7, fi * 1.3);
    float n = fbm(sp);
    float th = 0.64 - depth * 0.1 + lift * 0.3;
    float sd = (n - th) * 70.0 * s;
    ind += wet(sd, 3.5) * (0.09 + 0.05 * fi) * (1.0 - lift);
  }
  ind += depth * 0.12;

  float b = fbm(wp / (85.0 * s) + 11.0);
  float bloomD = (b - 0.66) * 60.0 * s;
  float bloom = smoothstep(-0.8 * s, 0.8 * s, bloomD);
  float bloomRim = exp(-abs(bloomD) / (2.5 * s)) * 0.35;
  cer = cer * (1.0 - bloom * 0.45) + bloomRim * 0.4;

  vec2 rc[2] = vec2[2](res * vec2(0.3, 0.3), res * vec2(0.7, 0.66));
  float rr[2] = float[2](150.0, 120.0);
  for (int i = 0; i < 2; i++) {
    float r = length(p - rc[i]);
    float env = smoothstep(0.0, 22.0 * s, r) * smoothstep(rr[i] * s, rr[i] * s * 0.55, r);
    float w = sin(r / (8.0 * s) - 1.2) + (fbm(p / (16.0 * s)) - 0.5) * 0.9;
    cer *= 1.0 - smoothstep(0.55, 0.8, w) * env * 0.85;
    ind += smoothstep(0.6, 0.85, -w) * env * 0.22;
  }

  float grain = noise(p / (1.7 * s)) * 0.55 + noise(p / (4.5 * s)) * 0.45;
  ind *= 0.55 + 0.9 * grain;
  cer *= 0.88 + 0.24 * grain;

  float grn = 0.0, och = 0.0, shadow = 0.0;
  float m = min(res.x, res.y * 1.4);
  float tall = step(res.x, res.y);
  vec3 pads[3] = vec3[3](
    vec3(res.x * 0.1, res.y * mix(0.24, 0.2, tall), m * 0.075),
    vec3(res.x * mix(0.9, 0.86, tall), res.y * mix(0.62, 0.8, tall), m * 0.06),
    vec3(res.x * 0.83, res.y * mix(0.2, 0.14, tall), m * 0.035));
  float notch[3] = float[3](0.7, 2.4, -1.9);
  for (int i = 0; i < 3; i++) {
    vec3 pd = pads[i];
    float rim;
    float sh = pad(p - vec2(-4.0, 7.0) * s, pd.xy, pd.z, notch[i], rim);
    shadow = max(shadow, sh);
    float k = pad(p, pd.xy, pd.z, notch[i], rim);
    float var = fbm(p / (40.0 * s) + float(i) * 3.1);
    grn += k * (0.55 + 0.45 * var) + rim * 0.55;
    och += k * smoothstep(0.45, 0.8, var) * 0.6;
    vec2 q = p - pd.xy;
    float vein = exp(-abs(dot(q, vec2(sin(notch[i] + 1.57), -cos(notch[i] + 1.57)))) / (1.0 * s)) * k * step(0.0, -dot(q, vec2(cos(notch[i]), sin(notch[i]))));
    grn += vein * 0.25;
  }
  ind *= 1.0 - min(grn, 1.0);
  ind += shadow * 0.22 * (1.0 - min(grn, 1.0));
  cer *= 1.0 - min(grn, 1.0) * 0.8;

  vec3 A_cer = vec3(0.62, 0.3, 0.2);
  vec3 A_ind = vec3(1.2, 0.82, 0.55);
  vec3 A_grn = vec3(0.75, 0.45, 1.15);
  vec3 A_och = vec3(0.12, 0.35, 0.9);
  float paperOn = max(pond, min(grn, 1.0));
  vec3 D = (cer * A_cer + ind * A_ind) * pond + grn * A_grn * 0.9 + och * A_och * 0.5;
  vec3 c = exp(-D * paperOn);
  float tooth = fbm(p / (2.6 * s) + 30.0);
  c *= 1.0 - (tooth - 0.5) * 0.06 * paperOn;
  o = vec4(c, 1.0);
}`;

const SHOW = `#version 300 es
precision highp float;
in vec2 v;
out vec4 o;
uniform sampler2D state;
uniform sampler2D paint;
uniform vec2 texel;
uniform float live;
void main() {
  float hx = texture(state, v + vec2(texel.x, 0.0)).r - texture(state, v - vec2(texel.x, 0.0)).r;
  float hy = texture(state, v + vec2(0.0, texel.y)).r - texture(state, v - vec2(0.0, texel.y)).r;
  vec2 g = vec2(hx, hy) * live * 6.0;
  vec2 bent = v + g * 0.012;
  vec3 c = texture(paint, clamp(bent, 0.001, 0.999)).rgb;
  vec3 base = texture(paint, v).rgb;
  float glint = smoothstep(0.08, 0.3, dot(g, normalize(vec2(-0.5, 0.8))));
  float shade = smoothstep(0.1, 0.4, dot(g, normalize(vec2(0.5, -0.8))));
  c = mix(c, vec3(1.0), glint * 0.55);
  c *= 1.0 - shade * 0.08;
  float wetArea = smoothstep(0.995, 0.9, min(min(base.r, base.g), base.b));
  o = vec4(mix(base, c, wetArea), 1.0);
}`;

function program(gl: WebGL2RenderingContext, frag: string) {
  const make = (type: number, src: string) => {
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    return sh;
  };
  const p = gl.createProgram()!;
  gl.attachShader(p, make(gl.VERTEX_SHADER, VERT));
  gl.attachShader(p, make(gl.FRAGMENT_SHADER, frag));
  gl.bindAttribLocation(p, 0, "a");
  gl.linkProgram(p);
  return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
}

export function HeroWater() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.closest<HTMLElement>(".hero");
    if (!canvas || !host) return;
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "low-power" });
    if (!gl) return;
    const floats = !!gl.getExtension("EXT_color_buffer_float") || !!gl.getExtension("EXT_color_buffer_half_float");
    const sim = program(gl, SIM);
    const show = program(gl, SHOW);
    const painter = program(gl, PAINT);
    if (!sim || !show || !painter) return;

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const u = (p: WebGLProgram, n: string) => gl.getUniformLocation(p, n);
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches || !floats;
    let disposed = false;
    let simW = SIM_W;
    let simH = 1;
    let targets: { tex: WebGLTexture; fb: WebGLFramebuffer }[] = [];
    let cur = 0;
    let scale = 1;
    const paint = gl.createTexture();
    const pending: number[] = [];

    const makeTargets = () => {
      targets.forEach((t) => {
        gl.deleteTexture(t.tex);
        gl.deleteFramebuffer(t.fb);
      });
      targets = [0, 1].map(() => {
        const tex = gl.createTexture()!;
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, simW, simH, 0, gl.RGBA, gl.HALF_FLOAT, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        const fb = gl.createFramebuffer()!;
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        gl.clearColor(0, 0, 0, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
        return { tex, fb };
      });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    };

    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      const r = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(r.width * dpr));
      canvas.height = Math.max(1, Math.round(r.height * dpr));
      scale = dpr * Math.min(1, Math.max(0.6, r.width / 1100));
      repaint();
      const w = Math.min(SIM_W, Math.round(r.width / 3));
      const h = Math.max(1, Math.round((w * r.height) / Math.max(r.width, 1)));
      if (!still && (w !== simW || h !== simH || !targets.length)) {
        simW = w;
        simH = h;
        makeTargets();
      }
    };

    const step = () => {
      const a = targets[cur];
      const b = targets[1 - cur];
      gl.useProgram(sim);
      gl.bindFramebuffer(gl.FRAMEBUFFER, b.fb);
      gl.viewport(0, 0, simW, simH);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, a.tex);
      gl.uniform1i(u(sim, "state"), 0);
      gl.uniform2f(u(sim, "texel"), 1 / simW, 1 / simH);
      gl.uniform1f(u(sim, "aspect"), simW / simH);
      const d = new Float32Array(DROPS * 4);
      d.set(pending.splice(0, DROPS * 4));
      gl.uniform4fv(u(sim, "drops"), d);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      cur = 1 - cur;
    };

    const draw = () => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(show);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, still ? paint : targets[cur].tex);
      gl.uniform1i(u(show, "state"), 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, paint);
      gl.uniform1i(u(show, "paint"), 1);
      gl.uniform2f(u(show, "texel"), 1 / simW, 1 / simH);
      gl.uniform1f(u(show, "live"), still ? 0 : 1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const drop = (x: number, y: number, amp: number, radius: number) => {
      const r = canvas.getBoundingClientRect();
      pending.push(x / r.width, 1 - y / r.height, radius, amp);
    };

    let raf = 0;
    let visible = true;
    let last = 0;
    let acc = 0;
    let rain = 0;
    let lastMove = { x: -1e4, y: -1e4 };

    const loop = (t: number) => {
      raf = 0;
      if (disposed || !visible || document.hidden) return;
      acc = Math.min(acc + (last ? (t - last) / 1000 : STEP), STEP * 4);
      last = t;
      if (t > rain) {
        const r = canvas.getBoundingClientRect();
        if (rain) drop(r.width * (0.15 + Math.random() * 0.7), r.height * (0.2 + Math.random() * 0.55), 0.6, 0.008);
        rain = t + 2500 + Math.random() * 3500;
      }
      while (acc >= STEP) {
        step();
        acc -= STEP;
      }
      draw();
      raf = requestAnimationFrame(loop);
    };
    const wake = () => {
      last = 0;
      if (!raf && visible && !document.hidden && !disposed) raf = requestAnimationFrame(loop);
    };

    const local = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const p = local(e);
      const dist = Math.hypot(p.x - lastMove.x, p.y - lastMove.y);
      if (dist < 6) return;
      lastMove = p;
      drop(p.x, p.y, Math.min(0.35, 0.08 + dist * 0.004), 0.007);
    };
    const onDown = (e: PointerEvent) => {
      const p = local(e);
      drop(p.x, p.y, 1.2, 0.014);
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      wake();
    });
    const ro = new ResizeObserver(() => {
      resize();
      draw();
    });

    const paintFb = gl.createFramebuffer();
    const repaint = () => {
      gl.bindTexture(gl.TEXTURE_2D, paint);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, canvas.width, canvas.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, paintFb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, paint, 0);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(painter);
      gl.uniform2f(u(painter, "res"), canvas.width, canvas.height);
      gl.uniform1f(u(painter, "s"), scale);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    resize();
    draw();
    canvas.classList.add("is-on");
    ro.observe(canvas);
    if (!still) {
      const r = canvas.getBoundingClientRect();
      drop(r.width * 0.32, r.height * 0.4, 1, 0.014);
      io.observe(canvas);
      host.addEventListener("pointermove", onMove, { passive: true });
      host.addEventListener("pointerdown", onDown, { passive: true });
      document.addEventListener("visibilitychange", wake);
      wake();
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerdown", onDown);
      document.removeEventListener("visibilitychange", wake);
    };
  }, []);

  return <canvas ref={ref} className="hero-water" aria-hidden="true" />;
}
