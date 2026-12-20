"use client";

import { useEffect, useRef } from "react";
import { HOLIDAY } from "./config";

/*
 * A pine garland hung in swags across the top of the page, drawn by one WebGL2 fragment shader:
 * a fluffy needle rope, warm fairy lights that twinkle, a bauble at the bottom of each swag and a
 * red bow at each hanging point. It only starts while <html data-holiday="natal"> is set, stops
 * when the visitor opts out, sleeps when scrolled away or the tab is hidden, and draws one still
 * frame under prefers-reduced-motion. No WebGL2: nothing renders, the page is unchanged.
 */

const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uDpr;
uniform float uTime;
uniform float uScale;
uniform vec2 uP[9];
uniform vec3 uHang[3];
uniform vec2 uBows[3];
uniform vec3 uPine;
uniform vec3 uRed;
out vec4 outColor;

const vec3 GOLD = vec3(0.93, 0.74, 0.32);
const vec3 WARM = vec3(1.0, 0.82, 0.48);

float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash2(i), hash2(i + vec2(1, 0)), u.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) { return 0.55 * noise(p) + 0.3 * noise(p * 2.1) + 0.15 * noise(p * 4.3); }

vec4 over(vec4 top, vec4 base) { return vec4(top.rgb + base.rgb * (1.0 - top.a), top.a + base.a * (1.0 - top.a)); }
vec4 paint(vec3 c, float a) { return vec4(c * a, a); }

vec2 bez(vec2 a, vec2 b, vec2 c, float t) { float s = 1.0 - t; return s * s * a + 2.0 * s * t * b + t * t * c; }
vec2 bezd(vec2 a, vec2 b, vec2 c, float t) { return 2.0 * (1.0 - t) * (b - a) + 2.0 * t * (c - b); }

float closest(vec2 p, vec2 a, vec2 b, vec2 c) {
  float bt = 0.0, bd = 1e9;
  for (int i = 0; i <= 20; i++) {
    float t = float(i) / 20.0;
    vec2 q = bez(a, b, c, t) - p;
    float d = dot(q, q);
    if (d < bd) { bd = d; bt = t; }
  }
  vec2 d2 = 2.0 * (a - 2.0 * b + c);
  for (int i = 0; i < 4; i++) {
    vec2 q = bez(a, b, c, bt) - p;
    vec2 d1 = bezd(a, b, c, bt);
    bt = clamp(bt - dot(q, d1) / (dot(d1, d1) + dot(q, d2)), 0.0, 1.0);
  }
  return bt;
}

vec4 bauble(vec2 p, vec2 top, float len, float seed, vec4 col) {
  float sw = 0.06 * sin(uTime * (0.9 + 0.4 * seed) + seed * 6.0);
  vec2 dir = vec2(sin(sw), cos(sw));
  float r = 6.0 * uScale;
  vec2 c = top + dir * (len + r);
  vec2 rel = p - top;
  float along = dot(rel, dir);
  float side = abs(rel.x * dir.y - rel.y * dir.x);
  float str = smoothstep(0.7, 0.0, side) * step(0.0, along) * step(along, len);
  col = over(paint(GOLD * 0.75, str * 0.85), col);
  vec2 n = (p - c) / r;
  float shade = clamp(0.8 - 0.45 * n.y + 0.2 * n.x, 0.35, 1.1);
  float spec = smoothstep(0.45, 0.0, length(n - vec2(-0.35, -0.4)));
  vec3 base = seed < 0.5 ? uRed : GOLD;
  float aa = 1.0 / uDpr;
  col = over(paint(base * shade + vec3(spec * 0.8), smoothstep(r + aa, r - aa, length(p - c))), col);
  vec2 cap = top + dir * (len + 0.4);
  col = over(paint(GOLD * 0.9, smoothstep(0.6, -0.6, max(abs(p.x - cap.x) - 1.8 * uScale, abs(p.y - cap.y) - 1.1 * uScale))), col);
  return col;
}

vec4 bow(vec2 p, vec2 at, vec4 col) {
  vec2 q = (p - at) / uScale;
  vec2 ql = vec2(abs(q.x) - 4.6, q.y + 0.6);
  float loops = length(ql * vec2(0.72, 1.12)) - 3.4;
  float tails = max(abs(abs(q.x) - 2.0 - q.y * 0.38) - 1.3, abs(q.y - 6.5) - 4.6);
  float knot = length(q) - 2.1;
  float d = min(min(loops, knot), tails) * uScale;
  vec3 c = uRed * (0.82 + 0.3 * clamp(-q.y * 0.12, -0.5, 0.5)) - vec3(step(knot, 0.0) * 0.12);
  float aa = 1.0 / uDpr;
  return over(paint(c, smoothstep(aa, -aa, d)), col);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr;
  float aa = 1.0 / uDpr;
  vec4 col = vec4(0.0);

  for (int k = 0; k < 3; k++) {
    vec2 a = uP[k * 3], b = uP[k * 3 + 1], c = uP[k * 3 + 2];
    if (a == c) continue;
    float sway = 2.0 * sin(uTime * 0.55 + float(k) * 2.1);
    b.y += sway;
    vec2 lo = min(min(a, b), c) - 40.0, hi = max(max(a, b), c) + 40.0;
    if (any(lessThan(p, lo)) || any(greaterThan(p, hi))) continue;
    float len = 0.5 * (distance(a, b) + distance(b, c) + distance(a, c));

    float t = closest(p, a, b, c);
    vec2 pt = bez(a, b, c, t);
    vec2 tg = normalize(bezd(a, b, c, t));
    vec2 nm = vec2(-tg.y, tg.x);
    if (nm.y < 0.0) nm = -nm;
    float sd = dot(p - pt, nm);
    float s = t * len;

    float r = (7.5 + 3.2 * fbm(vec2(s * 0.28, sd * 0.28))) * uScale;
    float rope = smoothstep(r + aa, r - aa, length(p - pt));
    float needles = fbm(vec2(s * 0.85 + sd * 0.7, sd * 1.3) / uScale);
    float lit = clamp(0.5 - sd / (r * 2.0), 0.0, 1.0);
    vec3 green = mix(uPine * 0.5, uPine * 1.4, needles * 0.7 + lit * 0.5);
    col = over(paint(green, rope * 0.97), col);

    float spacing = 26.0 * uScale;
    float N = max(2.0, floor(len / spacing));
    float base = floor(t * N);
    for (int j = -1; j <= 1; j++) {
      float li = base + float(j);
      if (li < 0.0 || li >= N) continue;
      float ti = (li + 0.5) / N;
      vec2 tgi = normalize(bezd(a, b, c, ti));
      vec2 ni = vec2(-tgi.y, tgi.x);
      if (ni.y < 0.0) ni = -ni;
      float id = li + float(k) * 97.0;
      vec2 lp = bez(a, b, c, ti) + ni * (mod(li, 2.0) < 1.0 ? -3.0 : 3.5) * uScale;
      float tw = 0.5 + 0.5 * sin(uTime * (1.3 + hash(id) * 1.8) + hash(id + 7.0) * 6.28);
      float ld = length(p - lp) / uScale;
      vec3 bulb = mod(li, 3.0) < 1.0 ? mix(WARM, uRed, 0.4) : WARM;
      col = over(paint(bulb, smoothstep(2.2 + aa, 2.2 - aa, ld) * (0.5 + 0.5 * tw)), col);
      col += paint(bulb, exp(-ld * ld / 14.0) * 0.5 * tw) * (1.0 - col.a * 0.4);
    }

    vec3 h = uHang[k];
    for (int j = 0; j < 3; j++) {
      float ht = j == 0 ? h.x : j == 1 ? h.y : h.z;
      if (ht < 0.0) continue;
      vec2 top = bez(a, b, c, ht) + vec2(0.0, 4.0 * uScale);
      col = bauble(p, top, (j == 1 ? 14.0 : 8.0) * uScale, hash(float(k * 3 + j) + 3.1), col);
    }

    vec2 bw = uBows[k];
    if (bw.x >= 0.0) col = bow(p, bez(a, b, c, bw.x), col);
    if (bw.y >= 0.0) col = bow(p, bez(a, b, c, bw.y), col);
  }

  outColor = col;
}`;

function toRgb(css: string): [number, number, number] {
  const c = document.createElement("canvas");
  c.width = c.height = 1;
  const g = c.getContext("2d", { willReadFrequently: true });
  if (!g) return [0.2, 0.4, 0.3];
  g.fillStyle = css;
  g.fillRect(0, 0, 1, 1);
  const d = g.getImageData(0, 0, 1, 1).data;
  return [d[0] / 255, d[1] / 255, d[2] / 255];
}

function rect(sel: string) {
  return document.querySelector(sel)?.getBoundingClientRect() ?? null;
}

/**
 * Three quadratic swags, placed around the header so they never cross the name or the nav:
 * a drape from just left of the name down to the left edge, one swag dipping between the name and
 * the nav, and a drape from just right of the nav down to the right edge. On a phone the header
 * has no gap, so the middle swag runs shallow above it and the drapes hug the edges.
 */
function layout(w: number) {
  const brand = rect(".site-brand");
  const nav = rect(".site-header nav");
  const bl = brand?.left ?? w * 0.15, br = brand?.right ?? w * 0.3;
  const nl = nav?.left ?? w * 0.7, nr = nav?.right ?? w * 0.85;
  const y0 = -8;
  if (w < 640) {
    const xl = Math.max(10, bl - 8), xr = Math.min(w - 10, nr + 8);
    return {
      scale: 0.72,
      points: [xl * 0.5, y0, 0, 30, -6, 64, xl + 6, y0, w / 2, 36, xr - 6, y0, xr + (w - xr) * 0.5, y0, w, 30, w + 6, 70],
      hang: [-1, -1, -1, 0.3, 0.5, 0.7, -1, -1, -1],
      bows: [-1, -1, 0.04, 0.96, -1, -1],
    };
  }
  const xl = bl - 22, xr = nr + 14;
  const m0 = br + 14, m1 = nl - 18;
  const mid = m1 - m0 > 160 ? [m0, y0, (m0 + m1) / 2, Math.min(150, (m1 - m0) * 0.42), m1, y0] : [0, 0, 0, 0, 0, 0];
  return {
    scale: 1,
    points: [xl, y0, xl * 0.6, 128, -4, 138, ...mid, xr, y0, xr + (w - xr) * 0.4, 150, w + 4, 170],
    hang: [0.55, 0.8, -1, 0.28, 0.5, 0.72, 0.5, 0.78, -1],
    bows: [0.05, -1, 0.05, 0.95, 0.05, -1],
  };
}

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    if (process.env.NODE_ENV !== "production") console.warn("[seasonal:natal]", gl.getShaderInfoLog(s));
    return null;
  }
  return s;
}

function start(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: false, alpha: true });
  if (!gl) return () => {};
  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
  const prog = gl.createProgram();
  if (!vs || !fs || !prog) return () => {};
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return () => {};
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, "aPos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const loc = (n: string) => gl.getUniformLocation(prog, n);
  const uRes = loc("uRes"), uDpr = loc("uDpr"), uTime = loc("uTime"), uScale = loc("uScale");
  const uP = loc("uP"), uHang = loc("uHang"), uBows = loc("uBows");
  const css = getComputedStyle(canvas);
  gl.uniform3fv(loc("uPine"), toRgb(css.getPropertyValue("--nt-pine").trim() || "#2f6f4f"));
  gl.uniform3fv(loc("uRed"), toRgb(css.getPropertyValue("--accent").trim() || "#e5484d"));

  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let raf = 0;
  let visible = true;
  const t0 = performance.now();

  const draw = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const bw = Math.round(w * dpr), bh = Math.round(h * dpr);
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    gl.viewport(0, 0, bw, bh);
    const g = layout(w);
    gl.uniform2f(uRes, w, h);
    gl.uniform1f(uDpr, dpr);
    gl.uniform1f(uScale, g.scale);
    gl.uniform2fv(uP, g.points);
    gl.uniform3fv(uHang, g.hang);
    gl.uniform2fv(uBows, g.bows);
    gl.uniform1f(uTime, still.matches ? 1.3 : (performance.now() - t0) / 1000);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const loop = () => {
    draw();
    raf = visible && !document.hidden && !still.matches ? requestAnimationFrame(loop) : 0;
  };
  const wake = () => {
    if (!raf) loop();
  };

  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    wake();
  });
  io.observe(canvas);
  const ro = new ResizeObserver(wake);
  ro.observe(canvas);
  document.addEventListener("visibilitychange", wake);
  still.addEventListener("change", wake);
  loop();

  return () => {
    cancelAnimationFrame(raf);
    io.disconnect();
    ro.disconnect();
    document.removeEventListener("visibilitychange", wake);
    still.removeEventListener("change", wake);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  };
}

export function NatalGarland() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const root = document.documentElement;
    if (!canvas) return;
    let stop: (() => void) | null = null;
    const sync = () => {
      const on = root.getAttribute("data-holiday") === HOLIDAY;
      if (on && !stop) stop = start(canvas);
      if (!on && stop) {
        stop();
        stop = null;
      }
    };
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(root, { attributes: true, attributeFilter: ["data-holiday"] });
    return () => {
      mo.disconnect();
      stop?.();
    };
  }, []);

  return <canvas ref={ref} className="nt-garland" aria-hidden="true" />;
}
