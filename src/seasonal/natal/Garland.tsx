"use client";

import { useEffect, useRef } from "react";
import { GARLAND_STYLE, HOLIDAY } from "./config";

/*
 * A pine garland hung in swags across the top of the page, drawn by one WebGL2 fragment shader:
 * a fluffy needle rope, warm fairy lights that twinkle, a bauble at the bottom of each swag and a
 * red bow at each hanging point. It only starts while <html data-holiday="natal"> is set, stops
 * when the visitor opts out, sleeps when scrolled away or the tab is hidden, and draws one still
 * frame under prefers-reduced-motion. No WebGL2: nothing renders, the page is unchanged.
 *
 * Entrance (uIntro, seconds since the shader went live): the middle swag grows in from both
 * hanging points, the side drapes unroll from the header out to the edges and the wreath grows
 * round the avatar from its bow, the rope tapering at the growing end. Every ornament pops in
 * with a small overshoot as the front passes it. Under reduced motion it starts fully grown.
 */

const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uDpr;
uniform float uTime;
uniform float uIntro;
uniform float uScale;
uniform vec2 uP[9];
uniform vec3 uHang[3];
uniform vec2 uBows[3];
uniform vec3 uWreath;
uniform float uLights;
uniform vec3 uPine;
uniform vec3 uRed;
out vec4 outColor;

const vec3 GOLD = vec3(0.86, 0.66, 0.30);
const vec3 SILVER = vec3(0.86, 0.87, 0.90);
const vec3 WARM = vec3(1.0, 0.86, 0.58);
const vec3 BARK = vec3(0.36, 0.22, 0.13);

float aa;

float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash2(i), hash2(i + vec2(1, 0)), u.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), u.x), u.y);
}

vec4 over(vec4 top, vec4 base) { return vec4(top.rgb + base.rgb * (1.0 - top.a), top.a + base.a * (1.0 - top.a)); }
vec4 paint(vec3 c, float a) { return vec4(c * a, a); }
float fill(float d) { return smoothstep(aa, -aa, d); }

float reveal(float delay, float dur) {
  float x = clamp((uIntro - delay) / dur, 0.0, 1.0);
  return (1.0 - pow(1.0 - x, 3.0)) * 1.15;
}
float shown(float P, float s) { return smoothstep(s, s + 0.06, P); }
float pop(float P, float s) {
  float e = clamp((P - s) / 0.12, 0.0, 1.0) - 1.0;
  return e <= -1.0 ? 0.0 : 1.0 + 2.70158 * e * e * e + 1.70158 * e * e;
}
vec2 grow(vec2 p, vec2 at, float e) { return at + (p - at) / max(e, 0.001); }
float along(int k, float t) { return k == 1 ? 1.0 - abs(2.0 * t - 1.0) : t; }

vec2 bez(vec2 a, vec2 b, vec2 c, float t) { float s = 1.0 - t; return s * s * a + 2.0 * s * t * b + t * t * c; }
vec2 bezd(vec2 a, vec2 b, vec2 c, float t) { return 2.0 * (1.0 - t) * (b - a) + 2.0 * t * (c - b); }
vec2 down(vec2 tg) { vec2 n = vec2(-tg.y, tg.x); return n.y < 0.0 ? -n : n; }

float closest(vec2 p, vec2 a, vec2 b, vec2 c) {
  float bt = 0.0, bd = 1e9;
  for (int i = 0; i <= 24; i++) {
    float t = float(i) / 24.0;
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

vec4 needles(vec2 l, float r, float slant, float pitch, float seed, vec3 dark, vec3 tip, vec4 col) {
  float side = l.y < 0.0 ? 1.0 : -1.0;
  float ay = abs(l.y);
  float sw = sin(uTime * 1.15 + l.x * 0.045 + seed * 2.7) * 0.75 * uScale * clamp(ay / r, 0.0, 1.0);
  float u = (l.x + sw + ay * slant * side) / pitch + seed * 13.0;
  float cell = floor(u);
  float h = hash(cell * 1.37 + seed * 71.0 + (side > 0.0 ? 0.0 : 517.0));
  float len = r * (0.62 + 0.5 * h);
  float x = (fract(u) - 0.5) * pitch / sqrt(1.0 + slant * slant);
  float k = clamp(ay / len, 0.0, 1.0);
  float w = mix(0.75, 0.18, k) * uScale;
  float a = fill(abs(x) - w) * fill(ay - len);
  float lit = clamp(0.55 - l.y / (r * 2.2), 0.0, 1.0);
  vec3 c = mix(dark, tip, k * 0.75 + lit * 0.35 + (h - 0.5) * 0.25);
  float frost = side > 0.0 ? smoothstep(0.5, 1.0, k) * smoothstep(0.5, 0.78, noise(vec2(l.x * 0.11, seed * 5.0))) : 0.0;
  c = mix(c, vec3(0.9, 0.95, 0.97), frost * 0.8);
  return over(paint(c, a), col);
}

vec4 pinecone(vec2 p, vec2 at, vec2 dir, float seed, vec4 col) {
  float sw = sin(uTime * (0.85 + 0.3 * hash(seed)) + seed * 4.0) * 0.16;
  dir = vec2(dir.x * cos(sw) - dir.y * sin(sw), dir.x * sin(sw) + dir.y * cos(sw));
  vec2 q = p - at;
  vec2 ax = vec2(dir.y, -dir.x);
  vec2 l = vec2(dot(q, ax), dot(q, dir)) / uScale;
  float body = length(l / vec2(4.2, 6.6) - vec2(0.0, 0.55)) - 1.0;
  vec2 g = vec2(l.x * 0.9 + l.y * 0.55, -l.x * 0.9 + l.y * 0.55) / 2.2;
  vec2 f = fract(g) - 0.5;
  float scale = smoothstep(0.5, 0.15, max(abs(f.x), abs(f.y)));
  float shade = clamp(0.8 - l.x * 0.08 - l.y * 0.02, 0.5, 1.1);
  vec3 c = mix(BARK * 0.55, BARK * 1.35 + vec3(0.06, 0.04, 0.0), scale) * shade;
  return over(paint(c, fill(body * 4.6)), col);
}

vec4 berries(vec2 p, vec2 at, float seed, vec4 col) {
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    vec2 c = at + vec2(cos(fi * 2.1 + seed * 6.0), sin(fi * 2.1 + seed * 6.0)) * 2.1 * uScale;
    c += vec2(sin(uTime * 1.6 + seed * 3.0 + fi * 2.0), cos(uTime * 1.3 + seed + fi)) * 0.35 * uScale;
    float r = (1.9 + 0.3 * hash(seed + fi)) * uScale;
    vec2 n = (p - c) / r;
    float shade = clamp(0.95 - 0.45 * n.y + 0.2 * n.x, 0.5, 1.1);
    vec3 b = uRed * 0.9 * shade + vec3(0.9) * smoothstep(0.42, 0.0, length(n - vec2(-0.35, -0.38)));
    col = over(paint(b, fill(length(p - c) - r)), col);
  }
  return col;
}

vec4 bulb(vec2 p, vec2 at, vec2 dir, float id, vec4 col) {
  float tw = 0.5 + 0.5 * sin(uTime * (1.1 + hash(id) * 1.6) + hash(id + 7.0) * 6.28);
  tw = 0.4 + 0.6 * tw * tw;
  float m = mod(id, 4.0);
  vec3 c = m < 1.0 ? vec3(1.0, 0.36, 0.3) : m < 2.0 ? vec3(1.0, 0.62, 0.18) : vec3(1.0, 0.8, 0.34);
  vec2 q = p - at;
  vec2 l = vec2(dot(q, vec2(dir.y, -dir.x)), dot(q, dir)) / uScale;
  float d = length(l - vec2(0.0, 1.6));
  col = over(paint(c, exp(-d * d / 18.0) * 0.42 * tw), col);
  float glass = length(vec2(l.x, l.y - 1.7) / vec2(1.5, 2.4)) - 1.0;
  float socket = max(abs(l.x) - 1.0, abs(l.y + 0.5) - 0.9);
  col = over(paint(vec3(0.12, 0.22, 0.15), fill(socket * uScale)), col);
  vec3 g = mix(c * 0.8, c, tw);
  g = mix(g, vec3(1.0, 0.98, 0.9), smoothstep(0.7, 0.0, length(vec2(l.x + 0.4, l.y - 1.4) / vec2(0.8, 1.2))) * (0.4 + 0.6 * tw));
  return over(paint(g, fill(glass * 1.6 * uScale)), col);
}

vec4 bauble(vec2 p, vec2 top, float len, float r, float seed, vec4 col) {
  float sw = 0.07 * sin(uTime * (0.8 + 0.5 * seed) + seed * 6.0);
  vec2 dir = vec2(sin(sw), cos(sw));
  vec2 c = top + dir * (len + r + 1.4 * uScale);
  col = over(paint(vec3(0.0), 0.10 * smoothstep(r * 1.25, r * 0.4, length((p - c - vec2(2.0, 3.5) * uScale) * vec2(1.0, 1.15)))), col);
  vec2 rel = p - top;
  float along = dot(rel, dir);
  float side = abs(rel.x * dir.y - rel.y * dir.x);
  col = over(paint(GOLD * 0.7, fill(side - 0.35) * step(0.0, along) * step(along, len) * 0.9), col);

  vec3 base = seed < 0.4 ? uRed * 0.92 : seed < 0.72 ? GOLD : SILVER;
  vec2 n = (p - c) / r;
  float rr = dot(n, n);
  if (rr < 1.4) {
    float z = sqrt(max(0.0, 1.0 - rr));
    vec3 N = normalize(vec3(n.x, -n.y, z));
    vec3 L = normalize(vec3(-0.45, 0.6, 0.65));
    float dif = max(dot(N, L), 0.0);
    vec3 R = reflect(-L, N);
    float spec = pow(max(R.z, 0.0), 36.0);
    float fres = pow(1.0 - z, 2.5);
    float env = smoothstep(0.1, 0.5, N.y) * 0.35 + smoothstep(-0.2, -0.6, N.y) * 0.1;
    vec3 b = base * (0.28 + 0.85 * dif) + vec3(1.0) * (spec * 0.9 + env * 0.5) + base * fres * 0.35;
    if (seed > 0.72) b = mix(b, vec3(0.98), smoothstep(0.04, 0.0, abs(n.y + 0.08 + 0.12 * sin(n.x * 9.0))) * 0.5);
    if (seed >= 0.4 && seed <= 0.72) b *= 0.85 + 0.15 * step(0.12, abs(n.y - 0.05));
    col = over(paint(b, fill((sqrt(rr) - 1.0) * r)), col);
  }
  vec2 cap = top + dir * (len + 0.6 * uScale);
  vec2 cq = p - cap;
  vec2 cl = vec2(dot(cq, vec2(dir.y, -dir.x)), dot(cq, dir)) / uScale;
  float capd = max(abs(cl.x) - r / uScale * 0.36, abs(cl.y - 0.9) - 1.2);
  vec3 capc = GOLD * (0.7 + 0.5 * smoothstep(1.0, -1.0, cl.x)) * (0.85 + 0.15 * step(0.5, fract(cl.x * 0.6)));
  col = over(paint(capc, fill(capd * uScale)), col);
  return col;
}

vec4 bow(vec2 p, vec2 at, vec4 col) {
  vec2 q = (p - at) / (uScale * 1.35);
  float rot = sin(uTime * 0.8 + at.x * 0.05) * 0.07;
  q = vec2(q.x * cos(rot) + q.y * sin(rot), -q.x * sin(rot) + q.y * cos(rot));
  float sx = sign(q.x);
  vec2 lq = vec2(abs(q.x) - 4.4, q.y + 0.4);
  lq = vec2(lq.x * 0.96 + lq.y * 0.28, -lq.x * 0.28 + lq.y * 0.96);
  float outer = length(lq / vec2(4.6, 3.2)) - 1.0;
  float inner = length((lq - vec2(-0.6, 0.2)) / vec2(2.4, 1.3)) - 1.0;
  float tq = q.y - 2.0;
  float tx = abs(q.x) - 1.4 - tq * 0.42 + sin(uTime * 1.9 + at.x * 0.1 + sx * 1.3) * 0.09 * max(tq, 0.0);
  float tails = max(max(abs(tx) - 1.6 + tq * 0.05, -tq), tq - 9.0);
  float notch = (tq - 9.0) + (1.2 - abs(tx)) * 1.1;
  tails = max(tails, notch);
  float knot = length(q / vec2(1.0, 1.15)) - 2.2;
  float fold = clamp(1.0 - abs(q.x) / 9.0, 0.0, 1.0);
  vec3 red = uRed * 0.95;
  vec3 tailc = red * (0.62 + 0.3 * smoothstep(-1.5, 1.5, tx * -sx));
  col = over(paint(tailc, fill(tails * uScale)), col);
  vec3 loopc = red * (0.78 + 0.35 * smoothstep(0.0, -1.0, lq.y / 3.2) - 0.25 * fold);
  col = over(paint(loopc, fill(outer * 3.0 * uScale)), col);
  col = over(paint(red * 0.45, fill(inner * 2.0 * uScale) * fill(outer * 3.0 * uScale)), col);
  vec3 kc = red * (0.7 + 0.3 * smoothstep(1.0, -1.5, q.y));
  return over(paint(kc, fill(knot * uScale)), col);
}

vec4 c9(vec2 p, vec2 at, vec2 dir, float id, float size, vec4 col) {
  vec2 q = p - at;
  vec2 l = vec2(dot(q, vec2(dir.y, -dir.x)), dot(q, dir)) / size;
  if (dot(l, l) > 900.0) return col;
  float ph = hash(id) * 6.2832;
  float slow = 0.5 + 0.5 * sin(uTime * (0.35 + 0.5 * hash(id + 2.0)) + ph);
  float flick = noise(vec2(uTime * 6.0, id * 3.1));
  float on = mix(0.62, 1.0, smoothstep(0.15, 0.75, slow)) * (0.95 + 0.05 * flick);

  vec2 g = l - vec2(0.0, 8.2);
  float lo = clamp(-g.y / 5.2, 0.0, 1.0);
  float hi = clamp(g.y / 5.6, 0.0, 1.0);
  float w = 3.3 * (1.0 - 0.42 * lo * lo) * (1.0 - 0.5 * hi * hi);
  float glass = length(vec2(g.x / max(w, 0.4), g.y / (g.y < 0.0 ? 5.2 : 5.6))) - 1.0;

  float hd = length((l - vec2(0.0, 8.0)) / vec2(1.0, 1.15));
  col = over(paint(vec3(1.0, 0.9, 0.58), exp(-hd * hd / 130.0) * 0.16 * on), col);
  col = over(paint(vec3(1.0, 0.94, 0.72), exp(-hd * hd / 26.0) * 0.26 * on), col);

  float cy = l.y - 1.2;
  float socket = max(abs(l.x) - (1.85 - cy * 0.05), abs(cy) - 2.2);
  socket = min(socket, length(vec2(l.x, l.y + 1.0)) - 1.0);
  float cyl = 1.0 - abs(l.x) / 1.9;
  vec3 sc = vec3(0.2, 0.26, 0.22) * (0.55 + 0.9 * smoothstep(0.2, 1.0, cyl) * smoothstep(1.4, -0.6, l.x));
  sc *= 0.82 + 0.18 * step(0.45, fract(l.y * 1.1));
  sc += vec3(1.0, 0.9, 0.6) * 0.12 * on * smoothstep(1.0, 3.4, l.y);
  col = over(paint(sc, fill(socket * size)), col);

  if (glass < 0.15) {
    float rr = clamp(glass + 1.0, 0.0, 1.0);
    float core = exp(-dot(g - vec2(0.0, -0.6), g - vec2(0.0, -0.6)) / 3.2);
    vec3 amber = vec3(0.98, 0.84, 0.52);
    vec3 warm = vec3(1.0, 0.94, 0.74);
    vec3 hot = vec3(1.0, 0.99, 0.94);
    vec3 lit = mix(warm, amber, smoothstep(0.35, 1.0, rr));
    lit = mix(lit, hot, core * 0.85);
    vec3 off = mix(vec3(0.97, 0.93, 0.82), vec3(0.88, 0.78, 0.56), rr);
    vec3 body = mix(off, lit, on);
    body *= 1.0 - 0.13 * smoothstep(0.75, 1.0, rr) * (0.6 + 0.4 * step(0.0, g.x));
    float fil = smoothstep(0.32, 0.0, abs(g.x - 0.45 * sin(g.y * 4.0))) * step(abs(g.y + 0.6), 1.3);
    body = mix(body, vec3(1.0, 0.86, 0.5), fil * 0.45 * on);
    float spec = smoothstep(0.9, 0.0, length((g - vec2(-1.3, -1.1)) / vec2(0.55, 1.9)));
    float spec2 = smoothstep(0.6, 0.0, length((g - vec2(1.4, 2.4)) / vec2(0.35, 0.8)));
    body = mix(body, vec3(1.0), spec * 0.75 + spec2 * 0.3);
    col = over(paint(body, fill(glass * 2.8 * size) * 0.96), col);
  }
  return col;
}

float kink(float s, float seed) {
  return (noise(vec2(s * 0.018, seed)) - 0.5) * 9.0 * uScale + (noise(vec2(s * 0.07, seed + 3.0)) - 0.5) * 2.5 * uScale;
}

vec4 wire(float dy, float s, vec4 col) {
  float ph = s * 0.5;
  float o = 0.6 * uScale * sin(ph);
  float th = 0.42 * uScale;
  vec3 w = vec3(0.2, 0.25, 0.22);
  float back = fill(abs(dy + o) - th);
  float front = fill(abs(dy - o) - th);
  float hl1 = smoothstep(th, 0.0, abs(dy + o + th * 0.45));
  float hl2 = smoothstep(th, 0.0, abs(dy - o + th * 0.45));
  bool frontA = cos(ph) > 0.0;
  vec3 ca = w * 1.15 + vec3(0.16, 0.2, 0.17) * hl2;
  vec3 cb = w + vec3(0.12, 0.15, 0.13) * hl1;
  col = over(paint(frontA ? cb : ca, frontA ? back : front), col);
  return over(paint(frontA ? ca : cb, frontA ? front : back), col);
}

void main() {
  aa = 0.75 / uDpr;
  vec2 p = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr;
  vec4 col = vec4(0.0);
  vec3 deep = uPine * 0.42;
  vec3 mid = uPine * 0.85;
  vec3 tip = mix(uPine * 1.45, vec3(0.62, 0.8, 0.55), 0.25);

  for (int k = 0; k < 3; k++) {
    vec2 a = uP[k * 3], b = uP[k * 3 + 1], c = uP[k * 3 + 2];
    if (a == c) continue;
    b += vec2(1.6 * sin(uTime * 0.37 + float(k)), 2.6 * sin(uTime * 0.5 + float(k) * 2.1));
    vec2 lo = min(min(a, b), c) - 46.0, hi = max(max(a, b), c) + 46.0;
    if (any(lessThan(p, lo)) || any(greaterThan(p, hi))) continue;
    float len = 0.5 * (distance(a, b) + distance(b, c) + distance(a, c));

    float t = closest(p, a, b, c);
    vec2 pt = bez(a, b, c, t);
    vec2 tg = normalize(bezd(a, b, c, t));
    vec2 nm = down(tg);
    vec2 l = vec2(t * len, dot(p - pt, nm));
    if (uLights > 0.5) {
      float fk = float(k) * 5.3;
      col = wire(l.y - kink(l.x, fk), l.x, col);
      float sp = 42.0 * uScale;
      float N = max(2.0, floor(len / sp));
      float base = floor(t * N);
      for (int j = -2; j <= 2; j++) {
        float li = base + float(j);
        if (li < 0.0 || li >= N) continue;
        float id = li + float(k) * 7.0;
        float ti = (li + 0.5 + (hash(id + 11.0) - 0.5) * 0.7) / N;
        vec2 ni = down(normalize(bezd(a, b, c, ti)));
        vec2 at = bez(a, b, c, ti) + ni * kink(ti * len, fk);
        float tilt = (hash(id + 3.0) - 0.5) * 1.3 + 0.1 * sin(uTime * 0.7 + id);
        vec2 hang = normalize(mix(ni, vec2(0.0, 1.0), 0.45 + 0.35 * hash(id + 6.0)));
        vec2 dir = vec2(hang.x * cos(tilt) - hang.y * sin(tilt), hang.x * sin(tilt) + hang.y * cos(tilt));
        col = c9(p, at, dir, id, (0.95 + 0.3 * hash(id + 5.0)) * uScale, col);
      }
      continue;
    }
    float P = k == 1 ? reveal(0.0, 2.4) : reveal(0.3, 2.6);
    float vis = shown(P, along(k, t));
    float wob = noise(vec2(l.x * 0.06, float(k) * 9.0));
    float r = (9.5 + 3.0 * wob) * uScale * vis;

    if (vis > 0.01) {
      float sh = length(p - (pt + vec2(1.5, 5.5) * uScale));
      col = over(paint(vec3(0.05, 0.1, 0.07), 0.16 * smoothstep(r * 1.25, r * 0.35, sh)), col);

      col = over(paint(deep * 0.8, fill(abs(l.y + 0.5 * uScale) - r * 0.55)), col);
      col = needles(l, r * 1.02, 1.25, 1.55 * uScale, 0.0 + float(k), deep, mid, col);
      col = needles(l, r * 0.92, -0.85, 1.75 * uScale, 0.37 + float(k), deep * 1.2, mix(mid, tip, 0.5), col);
      col = needles(l + vec2(0.0, -0.8 * uScale), r * 0.74, 1.6, 2.05 * uScale, 0.71 + float(k), mid, tip, col);
    }

    float decoSpacing = 56.0 * uScale;
    float di = floor(l.x / decoSpacing);
    for (int j = -1; j <= 1; j++) {
      float ii = di + float(j);
      float id = ii + float(k) * 131.0;
      float h = hash(id + 0.5);
      float sd = (ii + 0.3 + 0.4 * hash(id + 9.0)) * decoSpacing;
      float td = sd / len;
      if (td < 0.06 || td > 0.94) continue;
      float e = pop(P, along(k, td));
      if (e <= 0.0) continue;
      vec2 dp = bez(a, b, c, td);
      vec2 dn = down(normalize(bezd(a, b, c, td)));
      vec2 pc = dp + dn * 2.0 * uScale, bc = dp + dn * (h < 0.46 ? -3.5 : 3.0) * uScale;
      if (h < 0.3) col = pinecone(grow(p, pc, e), pc, dn, id, col);
      else if (h < 0.62) col = berries(grow(p, bc, e), bc, id, col);
    }

    float spacing = 19.0 * uScale;
    float N = max(2.0, floor(len / spacing));
    float base = floor(t * N);
    for (int j = -2; j <= 2; j++) {
      float li = base + float(j);
      if (li < 0.0 || li >= N) continue;
      float ti = (li + 0.5) / N;
      float e = pop(P, along(k, ti));
      if (e <= 0.0) continue;
      vec2 ni = down(normalize(bezd(a, b, c, ti)));
      float id = li + float(k) * 97.0;
      float side = mod(li, 2.0) < 1.0 ? -1.0 : 1.0;
      vec2 lp = bez(a, b, c, ti) + ni * side * (4.0 + 2.5 * hash(id + 3.0)) * uScale;
      vec2 ld = normalize(ni * side * 0.8 + vec2(hash(id) - 0.5, 0.6));
      col = bulb(grow(p, lp, e), lp, ld, id, col);
    }

    vec3 hg = uHang[k];
    for (int j = 0; j < 3; j++) {
      float ht = j == 0 ? hg.x : j == 1 ? hg.y : hg.z;
      if (ht < 0.0) continue;
      float e = pop(P, along(k, ht));
      if (e <= 0.0) continue;
      float seed = hash(float(k * 3 + j) + 3.1);
      vec2 top = bez(a, b, c, ht) + vec2(0.0, 5.0 * uScale);
      float rad = (j == 1 ? 8.0 : 6.4 + seed * 1.2) * uScale;
      col = bauble(grow(p, top, e), top, (j == 1 ? 16.0 : 8.0 + 6.0 * seed) * uScale, rad, seed, col);
    }

    vec2 bw = uBows[k];
    vec2 b0 = bez(a, b, c, bw.x) + vec2(0.0, 2.0 * uScale), b1 = bez(a, b, c, bw.y) + vec2(0.0, 2.0 * uScale);
    float e0 = pop(P, along(k, bw.x)), e1 = pop(P, along(k, bw.y));
    if (bw.x >= 0.0 && e0 > 0.0) col = bow(grow(p, b0, e0), b0, col);
    if (bw.y >= 0.0 && e1 > 0.0) col = bow(grow(p, b1, e1), b1, col);
  }

  if (uWreath.z > 0.0) {
    vec2 wc = uWreath.xy;
    float R = uWreath.z;
    vec2 q = p - wc;
    float dist = length(q);
    if (uLights > 0.5 && dist < R + 30.0) {
      float ang = atan(-q.x, -q.y);
      float Ra = R + 1.4 * sin(2.0 * ang + 0.8) + 0.9 * sin(3.0 * ang - 1.3);
      col = wire(dist - Ra, ang * R, col);
      float angs[6] = float[6](-2.55, -1.62, -0.42, 0.55, 1.48, 2.42);
      for (int i = 0; i < 6; i++) {
        float a = angs[i];
        vec2 out_ = vec2(-sin(a), -cos(a));
        float Rb = R + 1.4 * sin(2.0 * a + 0.8) + 0.9 * sin(3.0 * a - 1.3);
        float id = float(i) + 40.0;
        float tilt = (hash(id + 3.0) - 0.5) * 1.1;
        vec2 hang = normalize(out_ * 0.6 + vec2(0.0, 0.7));
        vec2 dir = vec2(hang.x * cos(tilt) - hang.y * sin(tilt), hang.x * sin(tilt) + hang.y * cos(tilt));
        col = c9(p, wc + out_ * Rb, dir, id, 0.62 + 0.14 * hash(id + 5.0), col);
      }
    } else if (uLights < 0.5 && dist < R + 26.0) {
      float Pw = reveal(0.15, 2.2);
      float raw = atan(-q.x, -q.y);
      float wv = shown(Pw, 1.0 - abs(raw) / 3.1416);
      float r0 = R * 0.235;
      float r = r0 * wv;
      if (wv > 0.01) {
        col = over(paint(vec3(0.05, 0.1, 0.07), 0.15 * smoothstep(r * 1.4, r * 0.3, abs(length(q - vec2(1.0, 3.0)) - R))), col);
        float ang = raw + sin(uTime * 0.5) * 0.03;
        vec2 l = vec2(ang * R, dist - R);
        col = over(paint(deep * 0.8, fill(abs(l.y) - r * 0.5)), col);
        col = needles(l, r * 1.05, 1.25, 1.45, 3.0, deep, mid, col);
        col = needles(l, r * 0.95, -0.85, 1.65, 3.37, deep * 1.2, mix(mid, tip, 0.5), col);
        col = needles(l + vec2(0.0, 0.6), r * 0.75, 1.6, 1.9, 3.71, mid, tip, col);
      }
      for (int i = 0; i < 9; i++) {
        float a = (float(i) + 0.5) / 9.0 * 6.2832 - 3.1416;
        if (abs(abs(a) - 3.1416) < 0.5) continue;
        float e = pop(Pw, 1.0 - abs(a) / 3.1416);
        if (e <= 0.0) continue;
        float side = mod(float(i), 2.0) < 1.0 ? -1.0 : 1.0;
        vec2 dir = vec2(-sin(a), -cos(a));
        vec2 at = wc + dir * (R + side * r0 * 0.45);
        col = bulb(grow(p, at, e), at, dir * side, float(i) + 400.0, col);
      }
      float berryAng[3] = float[3](-0.9, 1.6, -2.2);
      float berrySeed[3] = float[3](11.0, 23.0, 37.0);
      for (int i = 0; i < 3; i++) {
        float a = berryAng[i];
        float e = pop(Pw, 1.0 - abs(a) / 3.1416);
        vec2 at = wc + vec2(-sin(a), -cos(a)) * R;
        if (e > 0.0) col = berries(grow(p, at, e), at, berrySeed[i], col);
      }
      vec2 cone = wc + vec2(-sin(0.5), -cos(0.5)) * R;
      float ec = pop(Pw, 1.0 - 0.5 / 3.1416);
      if (ec > 0.0) col = pinecone(grow(p, cone, ec), cone, vec2(-sin(0.5), -cos(0.5)), 5.0, col);
      vec2 knot = wc + vec2(0.0, R + 0.5);
      float eb = pop(Pw, 0.0);
      if (eb > 0.0) col = bow(grow(p, knot, eb), knot, col);
    }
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
 * the nav, and a drape from just right of the nav down to the right edge, plus a wreath around the
 * avatar. On a phone the header
 * has no gap, so the middle swag runs shallow above it and the drapes hug the edges.
 */
function layout(w: number) {
  const brand = rect(".site-brand");
  const nav = rect(".site-header nav");
  const av = rect(".site-avatar");
  const wreath = av ? [av.left + av.width / 2, av.top + window.scrollY + av.height / 2, av.width / 2 + 3] : [0, 0, 0];
  const bl = brand?.left ?? w * 0.15, br = brand?.right ?? w * 0.3;
  const nl = nav?.left ?? w * 0.7, nr = nav?.right ?? w * 0.85;
  const y0 = -8;
  const loose = GARLAND_STYLE === "lights";
  if (w < 640) {
    const xl = Math.max(10, bl - 8), xr = Math.min(w - 10, nr + 8);
    return {
      scale: 0.72,
      points: loose
        ? [xl * 0.5, y0, 0, 22, -6, 46, xl + 6, y0, w * 0.4, 38, xr - 6, y0, xr + (w - xr) * 0.5, y0, w, 36, w + 6, 78]
        : [xl * 0.5, y0, 0, 30, -6, 64, xl + 6, y0, w / 2, 36, xr - 6, y0, xr + (w - xr) * 0.5, y0, w, 30, w + 6, 70],
      hang: [-1, -1, -1, 0.3, 0.5, 0.7, -1, -1, -1],
      bows: [-1, -1, 0.04, 0.96, -1, -1],
      wreath,
    };
  }
  const xl = bl - 22, xr = nr + 14;
  const m0 = br + 14, m1 = nl - 18;
  const mid =
    m1 - m0 > 160
      ? [m0, y0, m0 + (m1 - m0) * (loose ? 0.36 : 0.5), Math.min(150, (m1 - m0) * (loose ? 0.4 : 0.42)), m1, y0]
      : [0, 0, 0, 0, 0, 0];
  return {
    scale: 1,
    points: loose
      ? [xl, y0, xl * 0.75, 92, -4, 98, ...mid, xr, y0, xr + (w - xr) * 0.22, 172, w + 4, 186]
      : [xl, y0, xl * 0.6, 128, -4, 138, ...mid, xr, y0, xr + (w - xr) * 0.4, 150, w + 4, 170],
    hang: [0.55, 0.8, -1, 0.28, 0.5, 0.72, 0.5, 0.78, -1],
    bows: [0.05, -1, 0.05, 0.95, 0.05, -1],
    wreath,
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
  canvas.dataset.live = "";
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, "aPos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const loc = (n: string) => gl.getUniformLocation(prog, n);
  const uRes = loc("uRes"), uDpr = loc("uDpr"), uTime = loc("uTime"), uScale = loc("uScale");
  const uIntro = loc("uIntro");
  const uP = loc("uP"), uHang = loc("uHang"), uBows = loc("uBows"), uWreath = loc("uWreath");
  gl.uniform1f(loc("uLights"), GARLAND_STYLE === "lights" ? 1 : 0);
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
    gl.uniform3fv(uWreath, g.wreath);
    const age = (performance.now() - t0) / 1000;
    gl.uniform1f(uTime, still.matches ? 1.3 : age);
    gl.uniform1f(uIntro, still.matches ? 99 : age);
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
    delete canvas.dataset.live;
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
