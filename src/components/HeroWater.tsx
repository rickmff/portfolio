"use client";

import { useEffect, useRef } from "react";

/**
 * A watercolour pond behind the hero. Ripples are analytic rings (no simulation), so each frame is
 * one cheap fragment pass: a pale wash with ragged, pooled edges and paper grain, and every ring
 * painted in a few hand-wobbled tones — reserved paper white on the crest, deeper pigment in the
 * trough. Rings come from the cursor, a tap, and the odd raindrop. Reduced motion gets one still frame.
 */

const MAX = 20;
const LIFE = 7;

const VERT = `#version 300 es
in vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 res;
uniform float t;
uniform float scale;
uniform vec4 rip[${MAX}];

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; }
  return v;
}

float height(vec2 p) {
  float h = 0.0;
  for (int i = 0; i < ${MAX}; i++) {
    vec4 r = rip[i];
    if (r.w <= 0.0) continue;
    float age = t - r.z;
    if (age < 0.0 || age > ${LIFE}.0) continue;
    float d = length(p - r.xy);
    float front = age * 70.0 * scale;
    float x = d - front;
    float sig = x < 0.0 ? (70.0 + age * 26.0) * scale : 14.0 * scale;
    float env = exp(-x * x / (2.0 * sig * sig));
    float fade = exp(-age * 0.55) * smoothstep(0.0, 0.35, age);
    h += r.w * fade * env * sin(x / (7.0 * scale)) / sqrt(1.0 + d / (60.0 * scale));
  }
  return h;
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y);
  float s = scale;

  vec2 q = px - res * vec2(0.5, 0.47);
  vec2 rad = vec2(min(res.x * (res.x < 760.0 * s ? 0.5 : 0.4), max(res.y * 0.62, res.x * 0.34)), res.y * 0.36);
  float rag = fbm(px / (140.0 * s)) * 0.32 + fbm(px / (34.0 * s)) * 0.08;
  float d = length(q / rad) + rag - 0.2;
  float wash = smoothstep(1.0, 0.86, d);
  float pool = smoothstep(0.78, 0.97, d) * wash;
  float bloom = fbm(px / (260.0 * s) + 3.0);

  float e = 1.5 * s;
  float h = height(px);
  vec2 g = vec2(height(px + vec2(e, 0.0)) - h, height(px + vec2(0.0, e)) - h) / e;
  float slope = dot(g, normalize(vec2(-0.6, -0.8))) * 16.0 * s;
  float wob = (fbm(px / (9.0 * s)) - 0.5) * 0.22;
  float crest = smoothstep(0.16, 0.26, slope + wob);
  float trough = smoothstep(0.2, 0.32, -slope + wob);
  float soft = smoothstep(0.05, 0.25, -h * 1.6 + wob);

  vec3 paper = vec3(1.0);
  vec3 light = vec3(0.84, 0.92, 0.93);
  vec3 mid = vec3(0.66, 0.81, 0.85);
  vec3 deep = vec3(0.43, 0.63, 0.71);

  vec3 water = mix(light, mid, smoothstep(0.35, 0.8, bloom) * 0.55);
  water = mix(water, deep, pool * 0.5);
  float grain = fbm(px / (2.2 * s)) - 0.5;
  water -= grain * 0.05;

  float pig = wash * (0.55 + 0.25 * bloom);
  vec3 c = mix(paper, water, pig);
  float ring = max(wash, 0.2) * smoothstep(1.25, 0.95, d);
  c = mix(c, mid, soft * ring * 0.25);
  c = mix(c, mix(mid, deep, 0.45), trough * ring * 0.6);
  c = mix(c, paper, crest * ring * 0.95);

  o = vec4(c, 1.0);
}`;

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const sh = gl.createShader(type)!;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
}

export function HeroWater() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.closest<HTMLElement>(".hero");
    if (!canvas || !host) return;
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "low-power" });
    if (!gl) return;
    const vs = compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return;
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uRes = gl.getUniformLocation(prog, "res");
    const uT = gl.getUniformLocation(prog, "t");
    const uScale = gl.getUniformLocation(prog, "scale");
    const uRip = gl.getUniformLocation(prog, "rip");

    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rips = new Float32Array(MAX * 4);
    let next = 0;
    let dpr = 1;
    let w = 0;
    let h = 0;
    const t0 = performance.now();
    const now = () => (performance.now() - t0) / 1000;

    const drop = (x: number, y: number, amp: number, at = now()) => {
      rips.set([x * dpr, y * dpr, at, amp], next * 4);
      next = (next + 1) % MAX;
    };

    const resize = () => {
      dpr = Math.min(devicePixelRatio || 1, 1.25);
      const r = canvas.getBoundingClientRect();
      w = r.width;
      h = r.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const draw = () => {
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uT, now());
      gl.uniform1f(uScale, dpr * Math.min(1, Math.max(0.6, w / 1100)));
      gl.uniform4fv(uRip, rips);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    resize();
    const seed = (at: number) => {
      drop(w * 0.3, h * 0.36, 1, at - 2.2);
      drop(w * 0.72, h * 0.6, 0.8, at - 1.1);
      drop(w * 0.58, h * 0.28, 0.6, at - 3.4);
    };
    seed(now());
    draw();
    canvas.classList.add("is-on");

    if (still) {
      const ro = new ResizeObserver(() => {
        resize();
        draw();
      });
      ro.observe(canvas);
      return () => ro.disconnect();
    }

    let raf = 0;
    let visible = true;
    let lastMove = { x: -1e4, y: -1e4, at: 0 };
    let rain = now() + 2;

    const loop = () => {
      raf = 0;
      if (!visible || document.hidden) return;
      const t = now();
      if (t > rain) {
        drop(w * (0.15 + Math.random() * 0.7), h * (0.2 + Math.random() * 0.55), 0.45 + Math.random() * 0.4);
        rain = t + 2.5 + Math.random() * 3;
      }
      draw();
      raf = requestAnimationFrame(loop);
    };
    const wake = () => {
      if (!raf && visible && !document.hidden) raf = requestAnimationFrame(loop);
    };

    const local = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const p = local(e);
      const t = now();
      if (Math.hypot(p.x - lastMove.x, p.y - lastMove.y) < 70 || t - lastMove.at < 0.18) return;
      lastMove = { ...p, at: t };
      drop(p.x, p.y, 0.55);
    };
    const onDown = (e: PointerEvent) => {
      const p = local(e);
      drop(p.x, p.y, 0.9);
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      wake();
    });
    io.observe(canvas);
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    host.addEventListener("pointermove", onMove, { passive: true });
    host.addEventListener("pointerdown", onDown, { passive: true });
    document.addEventListener("visibilitychange", wake);
    wake();

    return () => {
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
