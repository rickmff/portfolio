"use client";

import { useEffect, useRef } from "react";

/**
 * A watercolour lake behind the hero. The painting is a real image; WebGL2 only moves it. A small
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

const SHOW = `#version 300 es
precision highp float;
in vec2 v;
out vec4 o;
uniform sampler2D state;
uniform sampler2D paint;
uniform vec2 texel;
uniform float live;
uniform vec2 cover;
void main() {
  float hx = texture(state, v + vec2(texel.x, 0.0)).r - texture(state, v - vec2(texel.x, 0.0)).r;
  float hy = texture(state, v + vec2(0.0, texel.y)).r - texture(state, v - vec2(0.0, texel.y)).r;
  vec2 g = vec2(hx, hy) * live * 6.0;
  vec2 uv = (vec2(v.x, 1.0 - v.y) - 0.5) * cover + 0.5;
  vec2 bent = uv + vec2(g.x, -g.y) * 0.012;
  vec3 c = texture(paint, clamp(bent, 0.001, 0.999)).rgb;
  vec3 base = texture(paint, uv).rgb;
  float glint = smoothstep(0.08, 0.3, dot(g, normalize(vec2(-0.5, 0.8))));
  float shade = smoothstep(0.1, 0.4, dot(g, normalize(vec2(0.5, -0.8))));
  c = mix(c, vec3(1.0), glint * 0.55);
  c *= 1.0 - shade * 0.08;
  float wetArea = smoothstep(0.99, 0.9, min(min(base.r, base.g), base.b));
  vec2 e = min(uv, 1.0 - uv);
  float fade = smoothstep(0.0, 0.05, min(e.x, e.y));
  o = vec4(mix(vec3(1.0), mix(base, c, wetArea), fade), 1.0);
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

export function HeroWater({ src }: { src: string }) {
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
    if (!sim || !show) return;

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
    let imgW = 1;
    let imgH = 1;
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
      const k = Math.max(canvas.width / imgW, (canvas.height * 0.75) / imgH);
      gl.uniform2f(u(show, "cover"), canvas.width / (imgW * k), canvas.height / (imgH * k));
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

    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      if (disposed) return;
      imgW = img.naturalWidth;
      imgH = img.naturalHeight;
      gl.bindTexture(gl.TEXTURE_2D, paint);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      resize();
      draw();
      canvas.classList.add("is-on");
      ro.observe(canvas);
      if (still) return;
      const r = canvas.getBoundingClientRect();
      drop(r.width * 0.32, r.height * 0.4, 1, 0.014);
      io.observe(canvas);
      host.addEventListener("pointermove", onMove, { passive: true });
      host.addEventListener("pointerdown", onDown, { passive: true });
      document.addEventListener("visibilitychange", wake);
      wake();
    };
    img.src = src;

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerdown", onDown);
      document.removeEventListener("visibilitychange", wake);
    };
  }, [src]);

  return <canvas ref={ref} className="hero-water" aria-hidden="true" />;
}
